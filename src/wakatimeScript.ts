import { getSite } from './utils/sites';

const oneMinute = 60000;
const fiveMinutes = 300000;

/**
 * Debounces the execution of a function.
 *
 * @param {() => void} func - The function to debounce.
 * @param {number} [timeout] - The timeout for the debounce in milliseconds.
 * @param {number} [maxWaitTime] - The max time to debounce before forcing execution in milliseconds.
 * @returns {() => void} The debounced function.
 */
function debounce(func: () => void, timeout = oneMinute, maxWaitTime = fiveMinutes) {
  let timer: NodeJS.Timeout | undefined, lastExecutionTime: number | undefined;
  return (...args: unknown[]) => {
    clearTimeout(timer);
    if (lastExecutionTime && lastExecutionTime + maxWaitTime < Date.now()) {
      lastExecutionTime = Date.now();
      func(...(args as []));
    }
    timer = setTimeout(() => {
      lastExecutionTime = Date.now();
      func(...(args as []));
    }, timeout);
  };
}

const sendHeartbeat = debounce(async () => {
  try {
    await chrome.runtime.sendMessage({ task: 'handleActivity' });
  } catch {
    // 扩展被重载/更新后，旧页面里残留的内容脚本已失效，忽略即可
  }
});

const sendHeartbeatMeeting = async (): Promise<boolean> => {
  try {
    await chrome.runtime.sendMessage({ isPassiveActivity: true, task: 'handleActivity' });
    return true;
  } catch {
    return false;
  }
};

chrome.runtime.onMessage.addListener(
  (request: { task: string; url: string }, sender, sendResponse) => {
    if (request.task === 'getHeartbeatFromPage') {
      const site = getSite(request.url);
      if (!site) {
        sendResponse({ heartbeat: undefined });
        return;
      }

      sendResponse({ heartbeat: site.parser(request.url) });
    }
  },
);

document.body.addEventListener('click', sendHeartbeat, true);

document.body.addEventListener('keypress', sendHeartbeat, true);

const checkIfInAMeeting = () => {
  const site = getSite(window.location.href);
  if (!site?.trackWithoutMouseMoving) {
    return;
  }

  // 扩展失效后不再重排定时器，避免旧页面里空转
  void sendHeartbeatMeeting().then((sent) => {
    if (sent) {
      setTimeout(checkIfInAMeeting, oneMinute);
    }
  });
};

checkIfInAMeeting();
