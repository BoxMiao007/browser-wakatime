export interface ParsedExclusionRule {
  error?: string;
  normalized: string;
}

const INVALID_RULE_MESSAGE = '请输入有效的域名、主机名或 IP 地址；仅支持 * 通配符。';
const WILDCARD_TOKEN = 'wakatimewildcard';

/**
 * 排除列表只接受主机规则。URL 的路径粒度属于包含列表，不能在这里静默扩大排除范围。
 */
export const parseExclusionRule = (rule: string): ParsedExclusionRule => {
  const input = rule.trim();
  if (!input) return { normalized: '' };

  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(input) || /[/\\?#@]/.test(input)) {
    return {
      error: '请只填写域名或主机名，不要包含协议、路径、查询参数或锚点。',
      normalized: input,
    };
  }

  if (!input.replace(/[*._-]/g, '')) {
    return { error: '通配规则必须至少包含一个字母或数字。', normalized: input };
  }

  try {
    // URL 负责 punycode、端口和 IPv6 解析；裸 IPv6 需要先补上方括号。
    const isBareIpv6 = !input.startsWith('[') && input.split(':').length > 2;
    const hasWildcard = input.includes('*');
    // Chrome 的 URL 不接受主机名中的 *，先换成合法占位符，解析后再还原。
    const hostForParsing = isBareIpv6
      ? `[${input}]`
      : hasWildcard
        ? input.replace(/\*/g, WILDCARD_TOKEN)
        : input;
    const parsedHostname = new URL(`http://${hostForParsing}`).hostname
      .toLowerCase()
      .replace(/\.$/, '')
      .replace(/^www\./, '');
    const hostname = hasWildcard
      ? parsedHostname.replace(new RegExp(WILDCARD_TOKEN, 'g'), '*')
      : parsedHostname;

    if (!hostname || hostname === '.') {
      return { error: INVALID_RULE_MESSAGE, normalized: input };
    }

    if (hasWildcard && !hostname.includes('*')) {
      return { error: INVALID_RULE_MESSAGE, normalized: input };
    }

    if (hostname.startsWith('[') && hostname.endsWith(']')) {
      return { normalized: hostname };
    }

    const labels = hostname.split('.');
    const hasValidLabels = labels.every(
      (label) =>
        label.length > 0 &&
        label.length <= 63 &&
        /^[a-z0-9*_-]+$/i.test(label) &&
        !label.startsWith('-') &&
        !label.endsWith('-'),
    );

    if (hostname.length > 253 || !hasValidLabels || !/[a-z0-9]/i.test(hostname)) {
      return {
        error: /[a-z0-9]/i.test(hostname)
          ? INVALID_RULE_MESSAGE
          : '通配规则必须至少包含一个字母或数字。',
        normalized: input,
      };
    }

    return { normalized: hostname };
  } catch {
    return { error: INVALID_RULE_MESSAGE, normalized: input };
  }
};

/**
 * 调用方需先校验并阻止无效项保存；这里只输出可安全匹配的归一规则。
 */
export const normalizeExclusionRules = (rules: string[]): string[] => {
  const normalized = rules
    .map(parseExclusionRule)
    .filter((result) => !result.error && result.normalized)
    .map((result) => result.normalized);
  return Array.from(new Set(normalized));
};

const ruleTokens = (pattern: string): string[] => ['*', ...pattern.split(''), '*'];

const epsilonClosure = (tokens: string[], states: Set<number>): Set<number> => {
  const closure = new Set(states);
  Array.from(states).forEach((state) => {
    let next = state;
    while (tokens[next] === '*') {
      next += 1;
      closure.add(next);
    }
  });
  return closure;
};

const advanceTokens = (tokens: string[], states: Set<number>, char: string): Set<number> => {
  const next = new Set<number>();
  Array.from(states).forEach((state) => {
    if (tokens[state] === '*') next.add(state);
    else if (tokens[state] === char) next.add(state + 1);
  });
  return epsilonClosure(tokens, next);
};

const stateKey = (states: Set<number>): string =>
  Array.from(states)
    .sort((a, b) => a - b)
    .join(',');

/**
 * 判断 broad 是否覆盖 narrow 的全部匹配范围。两条规则都按当前“URL 子串 + *”语义处理，
 * 用有限状态搜索找反例；状态数超限时按“不覆盖”处理，宁可少提示也不误报。
 */
const patternCovers = (broad: string, narrow: string): boolean => {
  const broadTokens = ruleTokens(broad);
  const narrowTokens = ruleTokens(narrow);
  const alphabet = Array.from(
    new Set([...broadTokens, ...narrowTokens].filter((token) => token !== '*')),
  );
  alphabet.push('\u0000');

  const start = {
    broad: epsilonClosure(broadTokens, new Set([0])),
    narrow: epsilonClosure(narrowTokens, new Set([0])),
  };
  const queue = [start];
  const visited = new Set([`${stateKey(start.broad)}|${stateKey(start.narrow)}`]);
  let checked = 0;

  while (queue.length > 0 && checked < 5000) {
    const current = queue.shift() as { broad: Set<number>; narrow: Set<number> };
    checked += 1;

    if (current.narrow.has(narrowTokens.length) && !current.broad.has(broadTokens.length)) {
      return false;
    }

    for (const char of alphabet) {
      const nextNarrow = advanceTokens(narrowTokens, current.narrow, char);
      if (nextNarrow.size === 0) continue;
      const nextBroad = advanceTokens(broadTokens, current.broad, char);
      const key = `${stateKey(nextBroad)}|${stateKey(nextNarrow)}`;
      if (visited.has(key)) continue;
      visited.add(key);
      queue.push({ broad: nextBroad, narrow: nextNarrow });
    }
  }

  return queue.length === 0;
};

/**
 * 为排除列表逐行生成非阻断提示。提示只针对较窄的规则，避免把更宽的规则也标成重复。
 */
export const getExclusionRuleWarnings = (rules: string[]): Array<string | undefined> => {
  const parsed = rules.map(parseExclusionRule);
  const warnings = new Array<string | undefined>(rules.length);
  const coverageCache = new Map<string, boolean>();

  const covers = (broadIndex: number, narrowIndex: number): boolean => {
    const broad = parsed[broadIndex].normalized;
    const narrow = parsed[narrowIndex].normalized;
    const key = `${broad}\u0000${narrow}`;
    const cached = coverageCache.get(key);
    if (cached !== undefined) return cached;
    const result = patternCovers(broad, narrow);
    coverageCache.set(key, result);
    return result;
  };

  for (let i = 0; i < rules.length; i += 1) {
    if (parsed[i].error !== undefined || !parsed[i].normalized) continue;
    for (let j = i + 1; j < rules.length; j += 1) {
      if (parsed[j].error !== undefined || !parsed[j].normalized) continue;

      if (parsed[i].normalized === parsed[j].normalized) {
        if (!warnings[j]) {
          warnings[j] = `与第 ${i + 1} 条规则完全相同，保存时会自动合并。`;
        }
        continue;
      }

      const iCoversJ = covers(i, j);
      const jCoversI = covers(j, i);
      if (iCoversJ && jCoversI) {
        if (!warnings[j]) {
          warnings[j] = `与第 ${i + 1} 条规则覆盖范围相同，可删除。`;
        }
      } else if (jCoversI) {
        if (!warnings[i]) {
          warnings[i] = `已被第 ${j + 1} 条规则「${parsed[j].normalized}」覆盖，可删除。`;
        }
      } else if (iCoversJ && !warnings[j]) {
        warnings[j] = `已被第 ${i + 1} 条规则「${parsed[i].normalized}」覆盖，可删除。`;
      }
    }
  }

  return warnings;
};

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const literalRuleRegExp = (value: string, allowWildcards: boolean): RegExp => {
  const escaped = escapeRegExp(value);
  return new RegExp(allowWildcards ? escaped.replace(/\\\*/g, '.*') : escaped, 'i');
};

/**
 * 合法规则沿用既有的 URL 子串与 * 通配语义；历史坏规则按字面量兜底，不能再抛出正则异常。
 */
export const matchesExclusionRule = (pattern: string, url: string): boolean => {
  const parsed = parseExclusionRule(pattern);
  if (!parsed.error) {
    if (!parsed.normalized) return false;
    const rule = literalRuleRegExp(parsed.normalized, true);
    let normalizedUrl = url;
    try {
      normalizedUrl = new URL(url).href;
    } catch {
      // 非绝对 URL 保持原样，仍按字面量匹配。
    }
    return rule.test(url) || (normalizedUrl !== url && rule.test(normalizedUrl));
  }

  const raw = pattern.trim();
  if (!raw) return false;

  const legacyDomain = raw
    .replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
    .replace(/^www\./i, '')
    .split('/')[0];

  return (
    literalRuleRegExp(raw, false).test(url) ||
    (!!legacyDomain && literalRuleRegExp(legacyDomain, false).test(url))
  );
};
