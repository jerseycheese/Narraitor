/**
 * Export/Import helpers for full game state backup.
 * Stateless functions that read from and write to the Zustand stores.
 */

import { useWorldStore, WorldStore } from '../../state/worldStore';
import { useCharacterStore, CharacterStore } from '../../state/characterStore';
import { useSessionStore } from '../../state/sessionStore';
import { useJournalStore } from '../../state/journalStore';
import { useNarrativeStore } from '../../state/narrativeStore';
import { useInventoryStore } from '../../state/inventoryStore';
import { useLoreStore } from '../../state/loreStore';
import { useGoalStore } from '../../state/goalStore';
import { useWorldThreadStore } from '../../state/worldThreadStore';
import { useNPCStore } from '../../state/npcStore';
import { useSceneStore } from '../../state/sceneStore';
import {
  isRecord,
  repairWorldAttribute,
  repairWorldSettings,
  repairWorldSkill,
  validateWorld,
} from '@/lib/utils/typeGuards';
import { playerDecisionTracker } from '@/lib/ai/playerDecisionTracker';
import {
  getStorageStatus,
  settleStorageWrites,
} from '../../state/persistence';
import { StorageStatus } from './resilientStorage';
import { getTimestamp } from '../utils';
import type { PlayerDecision } from '@/types/personalization.types';

const CURRENT_VERSION = '1.0.0';
const COMPATIBLE_VERSIONS = ['1.0.0'];
const STALE_TAB_ERROR =
  'Nothing was imported because another tab has newer changes. Reload this page, then import again.';

const UNSAVED_IMPORT_ERROR =
  'This browser could not finish saving the backup, so some or all of it may not be on disk. This page still shows your earlier data, but reloading may show a mix. Free up some space, reload this page, then import the backup again.';

// The collections each store reads back. A wrong shape here can replace good
// data without throwing, so it has to be refused before any write.
const SECTION_COLLECTIONS: Record<string, { maps?: string[]; lists?: string[] }> = {
  worldState: { maps: ['worlds', 'entities', 'worldStates'] },
  characterState: { maps: ['characters', 'entities'] },
  sessionState: {
    maps: ['savedSessions', 'sessionLifecycle'],
    lists: ['playerChoices'],
  },
  journalState: { maps: ['entries', 'sessionEntries'] },
  narrativeState: {
    maps: [
      'segments',
      'sessionSegments',
      'decisions',
      'sessionDecisions',
      'endedSessions',
    ],
  },
  inventoryState: { maps: ['items', 'entities', 'characterInventories'] },
  loreState: {
    maps: ['facts', 'entities', 'factHistory', 'loreUsage'],
    lists: ['mergeAuditLog', 'loreUsageEvents'],
  },
  goalState: {
    maps: ['goals', 'entities', 'sessionGoals'],
    lists: ['activeGoalIds'],
  },
  worldThreadState: { maps: ['threads', 'entities', 'sessionThreads'] },
  npcState: { maps: ['npcs', 'entities', 'worldNpcs'] },
  sceneState: { maps: ['scenes'] },
};

interface GameStateExport {
  version: string;
  exportedAt: string;
  worldState: unknown;
  characterState: unknown;
  sessionState: unknown;
  journalState?: unknown;
  narrativeState?: unknown;
  inventoryState?: unknown;
  loreState?: unknown;
  goalState?: unknown;
  worldThreadState?: unknown;
  npcState?: unknown;
  /** Where each session's scene stands: location, who is present, beats done. */
  sceneState?: unknown;
  /** The choice history the narrator reads, kept outside the stores. */
  playerDecisions?: PlayerDecision[];
}

interface ExportResult {
  success: boolean;
  data?: GameStateExport;
  error?: string;
}

export interface ImportResult {
  success: boolean;
  message?: string;
  error?: string;
}

export async function exportGameState(): Promise<ExportResult> {
  try {
    // inventoryStore carries transient Set/Map fields (generatingImageFor,
    // imageGenerationErrors) that JSON.stringify turns into {} and that the
    // store later rebuilds via new Set()/new Map() — exporting them would throw
    // on re-import. Export only the durable fields (its persist partialize set).
    const inventory = useInventoryStore.getState();

    const gameState: GameStateExport = {
      version: CURRENT_VERSION,
      exportedAt: getTimestamp(),
      worldState: useWorldStore.getState(),
      characterState: useCharacterStore.getState(),
      sessionState: useSessionStore.getState(),
      journalState: useJournalStore.getState(),
      narrativeState: useNarrativeStore.getState(),
      inventoryState: {
        items: inventory.items,
        entities: inventory.entities,
        characterInventories: inventory.characterInventories,
      },
      loreState: useLoreStore.getState(),
      goalState: useGoalStore.getState(),
      worldThreadState: useWorldThreadStore.getState(),
      npcState: useNPCStore.getState(),
      sceneState: { scenes: useSceneStore.getState().scenes },
      playerDecisions: playerDecisionTracker.getAllDecisions(),
    };

    return { success: true, data: gameState };
  } catch {
    return { success: false, error: 'Failed to export game state' };
  }
}

export async function downloadGameState(): Promise<void> {
  const exportResult = await exportGameState();

  if (!exportResult.success || !exportResult.data) {
    throw new Error(exportResult.error || 'Export failed');
  }

  const json = JSON.stringify(exportResult.data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const filename = `narraitor-save-${getTimestamp().split('T')[0]}.json`;

  const element = document.createElement('a');
  element.setAttribute('href', url);
  element.setAttribute('download', filename);
  element.style.display = 'none';

  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);

  URL.revokeObjectURL(url);
}

/**
 * A backup can carry a world saved with a cleared or zero limit, or an
 * off-format attribute or skill. Repair those so that one field doesn't fail
 * validation and refuse the whole file.
 */
function repairImportedWorlds(gameState: unknown): void {
  if (!isRecord(gameState) || !isRecord(gameState.worldState)) return;

  const { worlds, entities } = gameState.worldState;
  for (const records of [worlds, entities]) {
    if (!isRecord(records)) continue;
    for (const world of Object.values(records)) {
      if (!isRecord(world)) continue;
      if (isRecord(world.settings)) {
        world.settings = repairWorldSettings(world.settings);
      }
      if (Array.isArray(world.attributes)) {
        world.attributes = world.attributes.map((attribute) =>
          isRecord(attribute) ? repairWorldAttribute(attribute) : attribute
        );
      }
      if (Array.isArray(world.skills)) {
        world.skills = world.skills.map((skill) =>
          isRecord(skill) ? repairWorldSkill(skill) : skill
        );
      }
    }
  }
}

/** Returns a function that puts the store back as it is now, saved copy included. */
function snapshotStore<T>(store: {
  getState: () => T;
  setState: (state: T, replace: true) => void;
}): () => void {
  const state = store.getState();
  return () => store.setState(state, true);
}

async function importGameState(gameState: unknown): Promise<ImportResult> {
  let restoreStores: Array<() => void> = [];
  try {
    repairImportedWorlds(gameState);
    const validationResult = validateGameState(gameState);

    if (!validationResult.valid) {
      return { success: false, error: validationResult.error };
    }

    const validatedGameState = gameState as GameStateExport;

    // A tab that has stopped saving would only change what it shows.
    const statusBeforeImport = getStorageStatus();
    if (statusBeforeImport === StorageStatus.STALE) {
      return { success: false, error: STALE_TAB_ERROR };
    }

    restoreStores = [
      snapshotStore(useWorldStore),
      snapshotStore(useCharacterStore),
      snapshotStore(useSessionStore),
      snapshotStore(useJournalStore),
      snapshotStore(useNarrativeStore),
      snapshotStore(useInventoryStore),
      snapshotStore(useLoreStore),
      snapshotStore(useGoalStore),
      snapshotStore(useWorldThreadStore),
      snapshotStore(useNPCStore),
      snapshotStore(useSceneStore),
    ];

    if (validatedGameState.worldState) {
      const incomingState = validatedGameState.worldState as Partial<WorldStore> &
        Record<string, unknown>;
      const normalizedWorldState: Partial<WorldStore> = { ...incomingState };

      if (!normalizedWorldState.entities && normalizedWorldState.worlds) {
        normalizedWorldState.entities = { ...normalizedWorldState.worlds };
      }

      if (normalizedWorldState.currentWorldId && !normalizedWorldState.currentEntityId) {
        normalizedWorldState.currentEntityId = normalizedWorldState.currentWorldId;
      }

      if (normalizedWorldState.currentEntityId && !normalizedWorldState.currentWorldId) {
        normalizedWorldState.currentWorldId = normalizedWorldState.currentEntityId;
      }

      useWorldStore.setState(normalizedWorldState);
    }

    if (validatedGameState.characterState) {
      const incomingCharacterState = validatedGameState.characterState as Partial<CharacterStore> &
        Record<string, unknown>;
      const normalizedCharacterState: Partial<CharacterStore> = { ...incomingCharacterState };

      if (!normalizedCharacterState.entities && normalizedCharacterState.characters) {
        normalizedCharacterState.entities = { ...normalizedCharacterState.characters };
      }

      if (
        typeof normalizedCharacterState.currentCharacterId === 'string' &&
        !normalizedCharacterState.currentEntityId
      ) {
        normalizedCharacterState.currentEntityId = normalizedCharacterState.currentCharacterId;
      }

      if (
        typeof normalizedCharacterState.currentEntityId === 'string' &&
        !normalizedCharacterState.currentCharacterId
      ) {
        normalizedCharacterState.currentCharacterId = normalizedCharacterState.currentEntityId;
      }

      useCharacterStore.setState(normalizedCharacterState);
    }

    if (validatedGameState.sessionState) {
      useSessionStore.setState(validatedGameState.sessionState);
    }

    if (validatedGameState.journalState) {
      useJournalStore.setState(validatedGameState.journalState);
    }

    if (validatedGameState.narrativeState) {
      useNarrativeStore.setState(validatedGameState.narrativeState);
    }

    if (validatedGameState.inventoryState) {
      // An item in use belongs to the inventory being replaced.
      useInventoryStore.setState({
        ...validatedGameState.inventoryState,
        pendingItemUses: [],
      });
    }

    if (validatedGameState.loreState) {
      useLoreStore.setState(validatedGameState.loreState);
    }

    if (validatedGameState.goalState) {
      useGoalStore.setState(validatedGameState.goalState);
    }

    if (validatedGameState.worldThreadState) {
      useWorldThreadStore.setState(validatedGameState.worldThreadState);
    }

    if (validatedGameState.npcState) {
      useNPCStore.setState(validatedGameState.npcState);
    }

    if (validatedGameState.sceneState) {
      useSceneStore.setState(validatedGameState.sceneState);
    }

    // The tab may only learn another one saved first when these writes run.
    const settledStatus = await settleStorageWrites();
    if (settledStatus === StorageStatus.STALE) {
      restoreStores.forEach((restore) => restore());
      return { success: false, error: STALE_TAB_ERROR };
    }

    // A write that fails falls back to memory without throwing, so the stores
    // saved before it are on disk and the rest are not. Storage that was already
    // in memory before the import (unavailable, or unreadable after a failed
    // read) saves nothing at all. Any status but healthy means that. The stores
    // go back so this tab shows the earlier data. Disk can't be put back from
    // here: the failed write dropped the storage adapter, so later writes only
    // reach memory.
    if (settledStatus !== null) {
      restoreStores.forEach((restore) => restore());
      return { success: false, error: UNSAVED_IMPORT_ERROR };
    }

    // Saved last, because localStorage has no stale-tab check of its own.
    // Older backups leave it out.
    const { playerDecisions } = validatedGameState;
    if (
      playerDecisions &&
      !playerDecisionTracker.replaceDecisions(playerDecisions)
    ) {
      return {
        success: false,
        error: "Imported everything except your choice history, which this browser couldn't save.",
      };
    }

    return { success: true, message: 'Game state imported successfully' };
  } catch {
    restoreStores.forEach((restore) => restore());
    return { success: false, error: 'Failed to import game state' };
  }
}

export async function importFromFile(file: File): Promise<ImportResult> {
  try {
    const text = await file.text();
    const gameState = JSON.parse(text);
    return await importGameState(gameState);
  } catch {
    return { success: false, error: 'Invalid JSON file' };
  }
}

function validateGameState(gameState: unknown): { valid: boolean; error?: string } {
  if (!gameState || typeof gameState !== 'object') {
    return { valid: false, error: 'Invalid game state format' };
  }

  const state = gameState as Record<string, unknown>;

  if (!state.version) {
    return { valid: false, error: 'Invalid game state format' };
  }

  if (!COMPATIBLE_VERSIONS.includes(state.version as string)) {
    return { valid: false, error: 'Incompatible save file version' };
  }

  if (!state.exportedAt) {
    return { valid: false, error: 'Invalid game state format' };
  }

  const requiredFields = ['worldState', 'characterState', 'sessionState'];
  for (const field of requiredFields) {
    if (!state[field]) {
      return { valid: false, error: 'Invalid game state format' };
    }
  }

  for (const [name, { maps = [], lists = [] }] of Object.entries(
    SECTION_COLLECTIONS
  )) {
    const section = state[name];
    // Older backups leave out later sections and fields.
    if (section === undefined || section === null) continue;

    const isValidSection =
      isRecord(section) &&
      maps.every((field) => {
        const map = section[field];
        return (
          map === undefined ||
          (isRecord(map) && Object.values(map).every((entry) => entry !== null))
        );
      }) &&
      lists.every(
        (field) =>
          section[field] === undefined || Array.isArray(section[field])
      );

    if (!isValidSection) {
      return { valid: false, error: 'Invalid game state format' };
    }
  }

  const { playerDecisions } = state;
  if (
    playerDecisions !== undefined &&
    !(Array.isArray(playerDecisions) && playerDecisions.every(isRecord))
  ) {
    return { valid: false, error: 'Invalid game state format' };
  }

  if (state.worldState && typeof state.worldState === 'object') {
    const worldState = state.worldState as Record<string, unknown>;
    if (worldState.worlds && typeof worldState.worlds === 'object') {
      for (const [worldId, worldData] of Object.entries(worldState.worlds)) {
        const validation = validateWorld(worldData);
        if (!validation.valid) {
          return {
            valid: false,
            error: `Invalid world data for ${worldId}: ${validation.errors[0]}`,
          };
        }
      }
    }
  }

  return { valid: true };
}
