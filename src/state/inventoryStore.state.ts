import { UserFriendlyError } from '@/lib/utils/errorUtils';
import { InventoryItem } from '@/types/inventory.types';
import { EntityID } from '../types/common.types';
import type { PendingItemUse } from './inventoryStore.types';

// Initial state
export const getInitialState = () => ({
  items: {} as Record<EntityID, InventoryItem>,
  entities: {} as Record<EntityID, InventoryItem>,
  characterInventories: {} as Record<EntityID, EntityID[]>,
  pendingItemUses: [] as PendingItemUse[],
  currentEntityId: null as EntityID | null,
  error: null as UserFriendlyError | null,
  loading: false,
  generatingImageFor: new Set<EntityID>(),
  imageGenerationErrors: new Map<EntityID, string>(),
});
