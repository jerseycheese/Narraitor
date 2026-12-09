/**
 * Saves worlds and characters through the real persistence stack and reads
 * them back into fresh stores: zustand persist, createIndexedDBStorage,
 * ResilientStorageMiddleware and IndexedDBAdapter, over fake-indexeddb. Nothing
 * between the store and the database is mocked, so a serialization or storage
 * mismatch at that seam fails here instead of losing a player's data.
 */

import { deserialize, serialize } from 'node:v8';
import { waitFor } from '@testing-library/react';

// jsdom has no structuredClone, which fake-indexeddb needs to store a record.
// The storage stack needs jsdom's window, so borrow Node's serializer instead.
globalThis.structuredClone ??= <T>(value: T): T => deserialize(serialize(value));

// Loaded after the polyfill: the auto entry installs the global indexedDB.
require('fake-indexeddb/auto');

jest.unmock('@/state/worldStore');

import { IndexedDBAdapter } from '@/lib/storage/indexedDBAdapter';
import { createTestWorldData } from '../worldStore.testHelpers';
import { createTestCharacterData } from '../characterStore.testHelpers';

type WorldStoreModule = typeof import('@/state/worldStore');
type CharacterStoreModule = typeof import('@/state/characterStore');

/** A page load: new module instances, so new stores and a new storage stack. */
async function loadFreshStores() {
  jest.resetModules();
  const { useWorldStore } = (await import('@/state/worldStore')) as WorldStoreModule;
  const { useCharacterStore } = (await import('@/state/characterStore')) as CharacterStoreModule;
  return { useWorldStore, useCharacterStore };
}

/**
 * Wait until the database itself holds a record containing `id`. Writing a
 * multi-megabyte record can take seconds on a loaded machine, so the budget is
 * well past waitFor's one-second default.
 */
async function waitForSaved(key: string, id: string) {
  const reader = await IndexedDBAdapter.create();
  await waitFor(
    async () => {
      expect(await reader.getItem(key)).toContain(id);
    },
    { timeout: 15_000, interval: 100 }
  );
}

describe('store persistence through a real IndexedDB', () => {
  it('restores worlds and characters, with a multi-megabyte portrait, into fresh stores', async () => {
    const first = await loadFreshStores();

    const worldId = first.useWorldStore.getState().createWorld(createTestWorldData());
    // Real portraits are base64 data URLs that run to megabytes.
    const portraitUrl = `data:image/png;base64,${'A'.repeat(4 * 1024 * 1024)}`;
    const characterId = first.useCharacterStore.getState().createCharacter(
      createTestCharacterData({
        worldId,
        portrait: { type: 'ai-generated', url: portraitUrl, prompt: 'A weathered ranger' },
      })
    );

    const savedWorld = first.useWorldStore.getState().worlds[worldId];
    const savedCharacter = first.useCharacterStore.getState().characters[characterId];
    expect(savedWorld).toBeDefined();
    expect(savedCharacter).toBeDefined();

    await waitForSaved('narraitor-world-store', worldId);
    await waitForSaved('narraitor-character-store', characterId);

    // Fresh persisted stores hydrate themselves on creation, as on a page load.
    const second = await loadFreshStores();
    await waitFor(
      () => {
        expect(second.useWorldStore.getState().worlds[worldId]).toBeDefined();
        expect(second.useCharacterStore.getState().characters[characterId]).toBeDefined();
      },
      { timeout: 15_000, interval: 100 }
    );

    expect(second.useWorldStore.getState().worlds[worldId]).toEqual(savedWorld);
    const restored = second.useCharacterStore.getState().characters[characterId];
    expect(restored).toEqual(savedCharacter);
    expect(restored.portrait?.url).toHaveLength(portraitUrl.length);
  }, 45_000);
});
