import browser, { Browser } from 'webextension-polyfill';
import config from '../config/config';
import { Settings } from '../utils/settings';
import WakaTimeCore from './WakaTimeCore';

jest.mock<typeof import('webextension-polyfill')>('webextension-polyfill', () => {
  return {
    runtime: {
      getManifest: () => {
        return { version: 'test-version' };
      },
    },
    tabs: {
      sendMessage: jest.fn(),
    },
  } as unknown as Browser;
});

// eslint-disable-next-line jest/unbound-method -- 只是取 mock 函数，不依赖 this
const sendMessage = browser.tabs.sendMessage as jest.Mock;

const settings: Settings = {
  allowList: [],
  apiKey: '',
  apiUrl: config.apiUrl,
  denyList: [],
  extensionStatus: 'allGood',
  hostname: '',
  loggingEnabled: true,
  loggingStyle: 'deny',
  loggingType: 'domain',
  socialMediaSites: [],
  theme: 'dark',
  trackSocialMedia: true,
};

const tab = { id: 1 } as browser.Tabs.Tab;

describe('exclusion rules', () => {
  it('excludes every page of a domain once it is listed', () => {
    const denySettings = { ...settings, denyList: ['https://example.com/one'] };
    expect(WakaTimeCore.canSendHeartbeat('https://example.com/one', denySettings)).toBe(false);
    expect(WakaTimeCore.canSendHeartbeat('https://example.com/two', denySettings)).toBe(false);
    expect(WakaTimeCore.canSendHeartbeat('https://other.com/one', denySettings)).toBe(true);
  });

  it('accepts bare domains and wildcards as rules', () => {
    const bare = { ...settings, denyList: ['example.com'] };
    expect(WakaTimeCore.canSendHeartbeat('https://example.com/a/b?c=1', bare)).toBe(false);

    const wildcard = { ...settings, denyList: ['*.example.com'] };
    expect(WakaTimeCore.canSendHeartbeat('https://sub.example.com/x', wildcard)).toBe(false);
  });

  it('does not throw or exclude everything for legacy invalid or blank rules', () => {
    const invalid = { ...settings, denyList: ['[', ''] };
    expect(() => WakaTimeCore.canSendHeartbeat('https://example.com/a', invalid)).not.toThrow();
    expect(WakaTimeCore.canSendHeartbeat('https://example.com/a', invalid)).toBe(true);
  });
});

describe('buildHeartbeat', () => {
  it('falls back to browsing category and language when the page has no parser', async () => {
    sendMessage.mockResolvedValue({ heartbeat: undefined });
    const heartbeat = await WakaTimeCore.buildHeartbeat(
      'https://example.com/a',
      settings,
      tab,
      false,
    );
    expect(heartbeat).toMatchObject({
      category: 'browsing',
      language: 'Browsing',
      project: 'Browser',
    });
  });

  it('keeps the category and language reported by the site parser', async () => {
    sendMessage.mockResolvedValue({
      heartbeat: { category: 'meeting', language: '<<LAST_LANGUAGE>>' },
    });
    const heartbeat = await WakaTimeCore.buildHeartbeat(
      'https://example.com/b',
      settings,
      tab,
      false,
    );
    expect(heartbeat).toMatchObject({ category: 'meeting', language: '<<LAST_LANGUAGE>>' });
  });

  it('ignores the project reported by the site parser', async () => {
    sendMessage.mockResolvedValue({
      heartbeat: { category: 'coding', language: 'YAML', project: 'boxmiao-scoop' },
    });
    const heartbeat = await WakaTimeCore.buildHeartbeat(
      'https://github.com/BoxMiao007/boxmiao-scoop/actions/workflows/excavator.yml',
      settings,
      tab,
      false,
    );
    expect(heartbeat).toMatchObject({
      category: 'coding',
      language: 'YAML',
      project: 'Browser',
    });
  });

  it('treats a page without a content script as having no parser', async () => {
    sendMessage.mockRejectedValue(new Error('Could not establish connection.'));
    const heartbeat = await WakaTimeCore.buildHeartbeat(
      'https://example.com/c',
      settings,
      tab,
      false,
    );
    expect(heartbeat).toMatchObject({ category: 'browsing', language: 'Browsing' });
  });
});
