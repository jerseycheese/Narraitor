/**
 * The first visit, against fake-indexeddb rather than a mock: whether a
 * transaction is allowed while the database is still being created is the
 * behaviour under test.
 */

// The auto entry installs the global indexedDB.
import 'fake-indexeddb/auto';
import { IndexedDBAdapter } from '../indexedDBAdapter';

describe('IndexedDBAdapter - first open', () => {
  it('lets a read that arrives while the database is being created wait for it', async () => {
    const adapter = new IndexedDBAdapter({ refuseStaleWrites: true });
    const open = indexedDB.open.bind(indexedDB);
    let readDuringUpgrade: Promise<string | null> | undefined;

    jest.spyOn(indexedDB, 'open').mockImplementationOnce((name, version) => {
      const request = open(name, version);
      // The adapter attaches its handlers right after open() returns.
      queueMicrotask(() => {
        const upgrade = request.onupgradeneeded!;
        request.onupgradeneeded = (event) => {
          upgrade.call(request, event);
          readDuringUpgrade = adapter.getItem('narraitor-world-store');
          readDuringUpgrade.catch(() => {});
        };
      });
      return request;
    });

    await adapter.initialize();

    await expect(readDuringUpgrade).resolves.toBeNull();
    expect(adapter.isInitialized).toBe(true);
  });
});
