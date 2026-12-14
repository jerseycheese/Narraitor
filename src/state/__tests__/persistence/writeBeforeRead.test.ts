/**
 * A store write that lands while the store is still reading its saved record
 * must not replace that record. Real adapter, fake IndexedDB.
 */

// The auto entry installs the global indexedDB.
import 'fake-indexeddb/auto';
import { createIndexedDBStorage } from '../../persistence';

describe('persistence - write before the first read finishes', () => {
  it('keeps the saved record and accepts writes afterwards', async () => {
    const saved = { state: { worlds: { harbor: 'Probe Harbor' } } };
    const empty = { state: { worlds: {} } };
    await createIndexedDBStorage().setItem('narraitor-world-store', saved);

    const storage = createIndexedDBStorage();
    const read = storage.getItem('narraitor-world-store');
    await storage.setItem('narraitor-world-store', empty);

    await expect(read).resolves.toEqual(saved);
    await expect(storage.getItem('narraitor-world-store')).resolves.toEqual(
      saved
    );

    await storage.setItem('narraitor-world-store', empty);
    await expect(storage.getItem('narraitor-world-store')).resolves.toEqual(
      empty
    );
  });
});
