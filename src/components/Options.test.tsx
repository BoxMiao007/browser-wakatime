import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import React from 'react';
import { Browser } from 'webextension-polyfill';
import config from '../config/config';
import { getSettings, saveSettings, Settings } from '../utils/settings';
import { logUserIn } from '../utils/user';
import Options from './Options';

jest.mock<typeof import('webextension-polyfill')>('webextension-polyfill', () => {
  return {
    runtime: {
      getManifest: () => ({ version: 'test-version' }),
    },
  } as Browser;
});
jest.mock<typeof import('../utils/settings')>('../utils/settings', () => ({
  getApiUrl: jest.fn(),
  getSettings: jest.fn(),
  getWebsiteUrl: jest.fn(),
  ignoreSite: jest.fn(),
  saveSettings: jest.fn(),
}));
jest.mock<typeof import('../utils/user')>('../utils/user', () => ({
  fetchUserData: jest.fn(),
  logUserIn: jest.fn(),
}));
jest.mock<typeof import('../utils/operatingSystem')>('../utils/operatingSystem', () => ({
  IS_CHROME: false,
  IS_EDGE: false,
  IS_FIREFOX: false,
  getOperatingSystem: jest.fn(),
}));

const mockedGetSettings = getSettings as jest.MockedFunction<typeof getSettings>;
const mockedSaveSettings = saveSettings as jest.MockedFunction<typeof saveSettings>;

const settings: Settings = {
  allowList: [],
  apiKey: '00000000-0000-0000-0000-000000000000',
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

describe('Options exclusion validation', () => {
  beforeEach(() => {
    mockedSaveSettings.mockResolvedValue();
    mockedGetSettings.mockResolvedValue(settings);
  });

  it('blocks saving while the exclusion list has an invalid rule', async () => {
    mockedGetSettings.mockResolvedValue({ ...settings, denyList: ['https://example.com/a'] });
    const user = userEvent.setup();
    render(<Options />);

    const invalidInput = await screen.findByDisplayValue('https://example.com/a');
    expect(invalidInput).toHaveValue('https://example.com/a');
    await user.click(screen.getByRole('button', { name: '保存' }));

    expect(screen.getByText(/不要包含协议/)).toHaveTextContent('不要包含协议');
    expect(mockedSaveSettings).not.toHaveBeenCalled();
  });

  it('normalizes and deduplicates valid rules before saving', async () => {
    mockedGetSettings.mockResolvedValue({
      ...settings,
      denyList: [' WWW.Example.COM ', 'example.com', 'localhost:3000'],
    });
    const user = userEvent.setup();
    render(<Options />);

    const inputs = await screen.findAllByPlaceholderText('example.com');
    expect(inputs[0]).toHaveValue(' WWW.Example.COM ');
    await user.click(screen.getByRole('button', { name: '保存' }));

    await waitFor(() => {
      expect(mockedSaveSettings).toHaveBeenCalledWith(
        expect.objectContaining({ denyList: ['example.com', 'localhost'] }),
      );
    });
    expect(logUserIn).toHaveBeenCalledWith(settings.apiKey);
  });

  it('warns about covered rules but still allows saving them', async () => {
    mockedGetSettings.mockResolvedValue({
      ...settings,
      denyList: ['192.168.*', '192.168.1.222:3000'],
    });
    const user = userEvent.setup();
    render(<Options />);

    expect(await screen.findByText(/已被第 1 条规则「192\.168\.\*」覆盖/)).toHaveClass(
      'text-warning',
    );
    await user.click(screen.getByRole('button', { name: '保存' }));

    await waitFor(() => {
      expect(mockedSaveSettings).toHaveBeenCalledWith(
        expect.objectContaining({ denyList: ['192.168.*', '192.168.1.222'] }),
      );
    });
  });

  it('no longer offers the custom project name setting', async () => {
    render(<Options />);

    await waitFor(() => {
      expect(screen.queryByText('自定义项目名')).not.toBeInTheDocument();
    });
  });
});
