/* eslint-disable jest/unbound-method -- These methods are Jest mocks. */
import { type Browser } from 'webextension-polyfill';

const mockGet = jest.fn();
const mockSet = jest.fn();

jest.mock<typeof import('webextension-polyfill')>(
  'webextension-polyfill',
  () =>
    ({
      action: { setIcon: jest.fn(), setTitle: jest.fn() },
      runtime: { getManifest: () => ({ version: 'test-version' }) },
      storage: { sync: { get: mockGet, set: mockSet } },
    }) as unknown as Browser,
);

const load = async () => import('./changeExtensionStatus');

describe('changeExtensionStatus', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    mockGet.mockReset().mockResolvedValue({ extensionStatus: '' });
    mockSet.mockReset().mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('writes to sync storage only when the status changes', async () => {
    const { changeExtensionStatus } = await load();

    await changeExtensionStatus('allGood');
    await changeExtensionStatus('allGood');
    expect(mockSet).toHaveBeenCalledTimes(1);

    await changeExtensionStatus('ignored');
    await changeExtensionStatus('ignored');
    expect(mockSet).toHaveBeenCalledTimes(2);
  });

  it('reuses the stored status instead of writing it again', async () => {
    mockGet.mockResolvedValue({ extensionStatus: 'allGood' });
    const { changeExtensionStatus } = await load();

    await changeExtensionStatus('allGood');
    expect(mockSet).not.toHaveBeenCalled();
  });

  it('does not throw when the storage write quota is exhausted', async () => {
    mockSet.mockRejectedValue(new Error('MAX_WRITE_OPERATIONS_PER_MINUTE quota exceeded'));
    const { changeExtensionStatus } = await load();

    await expect(changeExtensionStatus('notSignedIn')).resolves.toBeUndefined();
  });
});
