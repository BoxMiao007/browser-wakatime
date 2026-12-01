import browser from 'webextension-polyfill';
import config, { ExtensionStatus } from '../config/config';
import { IS_FIREFOX } from './operatingSystem';

type ColorIconTypes = 'gray' | 'red' | 'white' | '';

// storage.sync 有每分钟写入次数上限（MAX_WRITE_OPERATIONS_PER_MINUTE），而每条心跳都会刷新状态。
// 缓存已知的存储值，只在状态真正变化时才写一次，避免写配额被打满。
let storedStatus: ExtensionStatus | undefined;

const isStatusStored = async (status: ExtensionStatus): Promise<boolean> => {
  if (storedStatus === undefined) {
    const items = await browser.storage.sync.get({ extensionStatus: '' });
    storedStatus = items.extensionStatus as ExtensionStatus;
  }
  return storedStatus === status;
};

/**
 * Sets status of the extension.
 */
export async function changeExtensionStatus(status: ExtensionStatus): Promise<void> {
  switch (status) {
    case 'allGood':
      await changeExtensionIcon(config.colors.allGood);
      await changeExtensionTooltip(config.tooltips.allGood);
      break;
    case 'trackingDisabled':
      await changeExtensionIcon(config.colors.trackingDisabled);
      await changeExtensionTooltip(config.tooltips.trackingDisabled);
      break;
    case 'notSignedIn':
      await changeExtensionIcon(config.colors.notSignedIn);
      await changeExtensionTooltip(config.tooltips.notSignedIn);
      break;
    case 'ignored':
      await changeExtensionIcon(config.colors.trackingDisabled);
      await changeExtensionTooltip(config.tooltips.ignored);
      break;
    default:
      break;
  }

  if (await isStatusStored(status)) return;
  storedStatus = status;
  try {
    await browser.storage.sync.set({ extensionStatus: status });
  } catch (err: unknown) {
    // 写配额超限不影响图标与心跳流程；状态只是提示用，下次变化时再写
    console.warn(err);
  }
}

/**
 * Changes the extension icon color.
 */
export async function changeExtensionIcon(color?: ColorIconTypes): Promise<void> {
  let path;
  if (color) {
    path = `./graphics/wakatime-logo-38-${color}.png`;
  } else {
    const { theme } = await browser.storage.sync.get({
      theme: config.theme,
    });
    path =
      theme === config.theme
        ? './graphics/wakatime-logo-38.png'
        : './graphics/wakatime-logo-38-white.png';
  }

  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (IS_FIREFOX && browser.browserAction) {
    await browser.browserAction.setIcon({ path }); // Support for FF with manifest V2
  } else if ((browser.action as browser.Action.Static | undefined) !== undefined) {
    await browser.action.setIcon({ path }); // Support for Chrome with manifest V3
  }
}

/**
 * It changes the extension title
 *
 */
export default async function changeExtensionTooltip(text: string): Promise<void> {
  if (text === '') {
    text = config.name;
  } else {
    text = `${config.name} - ${text}`;
  }

  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (IS_FIREFOX && browser.browserAction) {
    await browser.browserAction.setTitle({ title: text }); // Support for FF with manifest V2
  } else if ((browser.action as browser.Action.Static | undefined) !== undefined) {
    await browser.action.setTitle({ title: text }); // Support for Chrome with manifest V3
  }
}
