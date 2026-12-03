import {
  matchesExclusionRule,
  normalizeExclusionRules,
  parseExclusionRule,
} from './exclusionRules';

describe('parseExclusionRule', () => {
  it('normalizes equivalent host spellings', () => {
    expect(parseExclusionRule(' WWW.Example.COM.:8080 ')).toEqual({
      normalized: 'example.com',
    });
    expect(parseExclusionRule('localhost:3000').normalized).toBe('localhost');
    expect(parseExclusionRule('[::1]:3000').normalized).toBe('[::1]');
    expect(parseExclusionRule('::1').normalized).toBe('[::1]');
  });

  it('normalizes internationalized domains and wildcards', () => {
    expect(parseExclusionRule('例子。测试').normalized).toBe('xn--fsqu00a.xn--0zwm56d');
    expect(parseExclusionRule('*.Example.COM').normalized).toBe('*.example.com');
    expect(parseExclusionRule('*google*').normalized).toBe('*google*');
  });

  it('treats blank rows as valid but empty', () => {
    expect(parseExclusionRule('   ')).toEqual({ normalized: '' });
  });

  it.each([
    'https://example.com/a',
    'example.com/a',
    'example.com?query=1',
    'http://user@example.com',
    '*',
    '***',
    'foo(bar',
    '-example.com',
    'example..com',
    'not a domain',
  ])('rejects invalid rule %p', (rule) => {
    expect(parseExclusionRule(rule).error).toBeTruthy();
  });

  it('explains that complete URLs are not accepted', () => {
    expect(parseExclusionRule('https://example.com/a').error).toContain('不要包含协议');
  });

  it('explains that a bare wildcard is not enough', () => {
    expect(parseExclusionRule('*').error).toContain('至少包含一个字母或数字');
  });
});

describe('normalizeExclusionRules', () => {
  it('trims, deduplicates and preserves first-seen order', () => {
    expect(
      normalizeExclusionRules([' Example.com ', 'example.com', '', 'www.example.com', 'test.cn']),
    ).toEqual(['example.com', 'test.cn']);
  });
});

describe('matchesExclusionRule', () => {
  it('keeps domain-level and wildcard matching', () => {
    expect(matchesExclusionRule('example.com', 'https://example.com/a/b')).toBe(true);
    expect(matchesExclusionRule('*.example.com', 'https://sub.example.com/a')).toBe(true);
    expect(matchesExclusionRule('*google*', 'https://www.google.com/search')).toBe(true);
  });

  it('keeps legacy full URLs as domain-level rules', () => {
    expect(matchesExclusionRule('https://example.com/one', 'https://example.com/two')).toBe(true);
    expect(matchesExclusionRule('https://example.com/one', 'https://other.com/one')).toBe(false);
  });

  it('never throws for legacy invalid regular expressions', () => {
    expect(() => matchesExclusionRule('[', 'https://example.com/a')).not.toThrow();
    expect(matchesExclusionRule('foo(bar', 'https://example.com/a')).toBe(false);
  });

  it('does not let blank or bare wildcard rules exclude everything', () => {
    expect(matchesExclusionRule('', 'https://example.com/a')).toBe(false);
    expect(matchesExclusionRule('*', 'https://example.com/a')).toBe(false);
  });

  it('matches internationalized domains after normalization', () => {
    expect(matchesExclusionRule('例子.测试', 'https://例子.测试/a')).toBe(true);
  });
});
