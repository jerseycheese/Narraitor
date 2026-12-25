import type { PersistOptions } from 'zustand/middleware';
import { createIndexedDBStorage, createPreserveMigrate } from './persistence';
import { withItemUsesUndone } from './inventoryStore.helpers';
import { getInitialState } from './inventoryStore.state';
import type { InventoryStore } from './inventoryStore.types';

type PersistedInventoryState = Pick<
  InventoryStore,
  'items' | 'entities' | 'characterInventories'
>;

/**
 * Persist configuration for the inventory store. Moved out of
 * inventoryStore.ts verbatim — storage name, version, and (de)serialization
 * behavior must stay byte-identical to existing player data.
 */
export const inventoryPersistOptions: PersistOptions<
  InventoryStore,
  PersistedInventoryState
> = {
  name: 'narraitor-inventory-store',
  storage: createIndexedDBStorage(),
  version: 3,
  // A reload drops the turn that was using an item, so until that turn's
  // passage is stored the saved copy has to still hold the item.
  partialize: (state) => withItemUsesUndone(state, state.pendingItemUses),
  migrate: createPreserveMigrate<PersistedInventoryState>(getInitialState),
};
