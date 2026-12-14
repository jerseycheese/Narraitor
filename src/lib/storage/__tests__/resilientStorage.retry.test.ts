import { ResilientStorageMiddleware, StorageStatus } from '../resilientStorage';
import { IndexedDBAdapter } from '../indexedDBAdapter';
import Logger from '@/lib/utils/logger';

// Mock IndexedDBAdapter
jest.mock('../indexedDBAdapter');

const mockIndexedDBAdapter = IndexedDBAdapter as jest.MockedClass<typeof IndexedDBAdapter>;

describe('ResilientStorageMiddleware transient write failures', () => {
  let mockAdapter: jest.Mocked<IndexedDBAdapter>;
  let mockNotificationCallback: jest.Mock;
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    mockAdapter = {
      initialize: jest.fn(),
      getItem: jest.fn(),
      setItem: jest.fn(),
      removeItem: jest.fn(),
      isInitialized: true, // Mock as initialized by default
      dbName: 'test-db',
      version: 1,
      storeName: 'test-store',
      db: null
    } as unknown as jest.Mocked<IndexedDBAdapter>;

    mockIndexedDBAdapter.mockImplementation(() => mockAdapter);
    mockNotificationCallback = jest.fn();
  });

  afterEach(() => {
    errorSpy.mockRestore();
    jest.restoreAllMocks();
  });

  it('persists the failed write and later saves after one transient abort', async () => {
    const persisted = new Map<string, string>();
    mockAdapter.setItem
      .mockRejectedValueOnce(new DOMException('Transaction aborted', 'AbortError'))
      .mockImplementation(async (key, value) => {
        persisted.set(key, value);
      });
    mockAdapter.getItem.mockImplementation(async (key) => persisted.get(key) ?? null);

    const storage = new ResilientStorageMiddleware({
      onStatusChange: mockNotificationCallback,
    });
    await storage.setItem('chapter', 'first');
    await storage.setItem('inventory', 'later');

    const reloaded = new ResilientStorageMiddleware();
    expect(await reloaded.getItem('chapter')).toBe('first');
    expect(await reloaded.getItem('inventory')).toBe('later');
    expect(mockNotificationCallback).not.toHaveBeenCalled();
  });

  it('does not let a retry overwrite a newer save or undo a queued removal', async () => {
    const order: string[] = [];
    mockAdapter.setItem
      .mockRejectedValueOnce(new DOMException('Transaction aborted', 'AbortError'))
      .mockImplementation(async (_key, value) => { order.push(value); });
    mockAdapter.removeItem.mockImplementation(async () => { order.push('removed'); });

    const storage = new ResilientStorageMiddleware();
    await Promise.all([
      storage.setItem('chapter', 'old'),
      storage.setItem('chapter', 'new'),
      storage.removeItem('chapter'),
    ]);

    expect(order).toEqual(['old', 'new', 'removed']);
  });

  it('falls back after a second abort without retrying later writes indefinitely', async () => {
    mockAdapter.setItem.mockRejectedValue(new DOMException('Transaction aborted', 'AbortError'));
    const storage = new ResilientStorageMiddleware({
      onStatusChange: mockNotificationCallback,
    });

    await storage.setItem('chapter', 'first');
    await storage.setItem('chapter', 'new');

    expect(mockAdapter.setItem).toHaveBeenCalledTimes(2);
    expect(mockNotificationCallback).toHaveBeenCalledTimes(1);
    expect(mockNotificationCallback).toHaveBeenCalledWith(StorageStatus.UNAVAILABLE, expect.anything());
    expect(await storage.getItem('chapter')).toBe('new');
  });

  it('stops saving if the retry learns that another tab saved first', async () => {
    mockAdapter.setItem
      .mockRejectedValueOnce(new DOMException('Transaction aborted', 'AbortError'))
      .mockRejectedValueOnce(new DOMException('Newer save', 'StaleWriteError'));
    const storage = new ResilientStorageMiddleware({
      onStatusChange: mockNotificationCallback,
    });

    await Promise.all([storage.setItem('chapter', 'first'), storage.setItem('chapter', 'next')]);

    expect(mockAdapter.setItem).toHaveBeenCalledTimes(2);
    expect(mockNotificationCallback).toHaveBeenCalledTimes(1);
    expect(mockNotificationCallback).toHaveBeenCalledWith(StorageStatus.STALE, expect.anything());
  });
});
