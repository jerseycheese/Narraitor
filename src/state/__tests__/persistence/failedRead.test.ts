/**
 * A failed read at page load must not look like "nothing saved": the store
 * would start empty and save that over the player's data. Real stores, storage
 * stack and adapter over fake-indexeddb; only the one read is broken.
 */

import { deserialize, serialize } from 'node:v8';
import { waitFor } from '@testing-library/react';

// jsdom has no structuredClone, which fake-indexeddb needs to store a record.
globalThis.structuredClone ??= <T>(value: T): T => deserialize(serialize(value));

// Loaded after the polyfill: the auto entry installs the global indexedDB.
require('fake-indexeddb/auto');

jest.unmock('@/state/worldStore');

import { IndexedDBAdapter } from '@/lib/storage/indexedDBAdapter';
import Logger from '@/lib/utils/logger';
import { createTestWorldData } from '../worldStore.testHelpers';

type WorldStoreModule = typeof import('@/state/worldStore');
type PersistenceModule = typeof import('@/state/persistence');
type ProviderStorageModule = typeof import('@/lib/storage/providerStorage');

const WORLD_KEY = 'narraitor-world-store';
const PROVIDER_KEY = 'narraitor-provider-store';

/** A page load: new module instances, so a new store and storage stack. */
async function loadPage() {
  jest.resetModules();
  const { useWorldStore } = (await import('@/state/worldStore')) as WorldStoreModule;
  const persistence = (await import('@/state/persistence')) as PersistenceModule;
  await waitFor(() => expect(useWorldStore.persist.hasHydrated()).toBe(true));
  await persistence.settleStorageWrites();
  return { useWorldStore, ...persistence };
}

async function readDisk(key: string) {
  const adapter = await IndexedDBAdapter.create();
  return adapter.getItem(key);
}

/** Fails one read the way the browser reports it: through onerror. */
function failNextRead(key: string) {
  const get = IDBObjectStore.prototype.get;
  const spy = jest
    .spyOn(IDBObjectStore.prototype, 'get')
    .mockImplementation(function (this: IDBObjectStore, query) {
      if (query !== key) return get.call(this, query);
      spy.mockRestore();
      const request = {
        error: new DOMException('Injected failure', 'UnknownError'),
      } as IDBRequest;
      setTimeout(() => request.onerror?.({ target: request } as unknown as Event), 0);
      return request;
    });
}

async function saveWorld() {
  const page = await loadPage();
  const worldId = page.useWorldStore.getState().createWorld(createTestWorldData());
  await page.settleStorageWrites();
  return worldId;
}

describe('persistence - failed read at page load', () => {
  beforeEach(async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
    const adapter = await IndexedDBAdapter.create();
    await adapter.removeItem(WORLD_KEY);
    await adapter.removeItem('narraitor-write-fingerprints');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('keeps saved worlds on disk, warns, and shows them on the next load', async () => {
    const worldId = await saveWorld();
    const saved = await readDisk(WORLD_KEY);
    expect(saved).toContain(worldId);

    failNextRead(WORLD_KEY);
    const failed = await loadPage();
    expect(failed.useWorldStore.getState().worlds).toEqual({});
    expect(await readDisk(WORLD_KEY)).toBe(saved);
    expect(failed.getStorageStatus()).toBe('unreadable');

    // Playing on in the same visit must not reach the saved record either.
    failed.useWorldStore.getState().createWorld(createTestWorldData());
    await failed.settleStorageWrites();
    expect(await readDisk(WORLD_KEY)).toBe(saved);

    const reloaded = await loadPage();
    expect(Object.keys(reloaded.useWorldStore.getState().worlds)).toEqual([worldId]);
    expect(reloaded.getStorageStatus()).toBeNull();
  });

  it('starts a first visit empty, without a warning, and saves', async () => {
    const page = await loadPage();
    expect(page.useWorldStore.getState().worlds).toEqual({});

    const worldId = page.useWorldStore.getState().createWorld(createTestWorldData());
    await page.settleStorageWrites();
    expect(page.getStorageStatus()).toBeNull();
    expect(await readDisk(WORLD_KEY)).toContain(worldId);
  });

  it('keeps the saved AI provider when a new one is added after a failed read', async () => {
    jest.resetModules();
    const { createProviderStorage } = (await import(
      '@/lib/storage/providerStorage'
    )) as ProviderStorageModule;
    const storage = createProviderStorage<{ key: string }>();
    await storage.setItem(PROVIDER_KEY, { state: { key: 'saved' } });

    failNextRead(PROVIDER_KEY);
    await expect(storage.getItem(PROVIDER_KEY)).resolves.toBeNull();
    await storage.setItem(PROVIDER_KEY, { state: { key: 'new' } });

    expect(await readDisk(PROVIDER_KEY)).toContain('saved');
  });
});
