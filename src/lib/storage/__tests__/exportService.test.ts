/**
 * Full-state backup coverage.
 *
 * Guards against the regression where export/import silently dropped player
 * domains. For a no-backend app the export file is the only backup, so every
 * player-content store has to survive the round trip.
 */
import { exportGameState, importFromFile } from '../exportService';
import { useInventoryStore } from '../../../state/inventoryStore';
import { useLoreStore } from '../../../state/loreStore';
import { useGoalStore } from '../../../state/goalStore';
import { useNPCStore } from '../../../state/npcStore';
import { useSceneStore } from '../../../state/sceneStore';
import { useWorldStore } from '../../../state/worldStore';
import { useJournalStore } from '../../../state/journalStore';
import { useNarrativeStore } from '../../../state/narrativeStore';
import {
  getResilientStorage,
  _setStorageStatusForTesting,
} from '../../../state/persistence';
import { playerDecisionTracker } from '../../ai/playerDecisionTracker';
import { StorageStatus } from '../resilientStorage';

/* eslint-disable @typescript-eslint/no-explicit-any */

// worldStore is globally mocked in jest.setup with no setState; the import path
// calls setState, so use the real store here (it degrades to memory in jsdom).
jest.unmock('@/state/worldStore');

let healthyWrites: jest.SpyInstance;

// jsdom has no IndexedDB, so real saves fall back to memory and report the
// storage as unavailable. Pretend saves reach disk unless a test says otherwise.
beforeEach(async () => {
  _setStorageStatusForTesting(null);
  const storage = await getResilientStorage();
  healthyWrites = jest.spyOn(storage, 'setItem').mockResolvedValue(undefined);
  _setStorageStatusForTesting(null);
  useInventoryStore.setState({ items: {}, entities: {} } as any);
  useLoreStore.setState({ entities: {} } as any);
  useGoalStore.setState({ entities: {} } as any);
  useNPCStore.setState({ entities: {} } as any);
});

afterEach(() => {
  healthyWrites.mockRestore();
  _setStorageStatusForTesting(null);
});

describe('exportService full-state coverage', () => {
  it('captures inventory, lore, goal, and npc stores on export', async () => {
    useInventoryStore.setState({ items: { i1: { id: 'i1' } } } as any);
    useGoalStore.setState({ entities: { g1: { id: 'g1' } } } as any);
    useNPCStore.setState({ entities: { n1: { id: 'n1' } } } as any);
    useLoreStore.setState({ entities: { l1: { id: 'l1' } } } as any);

    const result = await exportGameState();
    const data = result.data as any;

    expect(result.success).toBe(true);
    expect(data.inventoryState.items.i1).toEqual({ id: 'i1' });
    expect(data.goalState.entities.g1).toEqual({ id: 'g1' });
    expect(data.npcState.entities.n1).toEqual({ id: 'n1' });
    expect(data.loreState.entities.l1).toEqual({ id: 'l1' });
  });

  it('restores inventory, lore, goal, and npc stores on import', async () => {
    const payload = {
      version: '1.0.0',
      exportedAt: '2026-01-01T00:00:00.000Z',
      worldState: {},
      characterState: {},
      sessionState: {},
      inventoryState: { items: { i9: { id: 'i9' } } },
      loreState: { entities: { l9: { id: 'l9' } } },
      goalState: { entities: { g9: { id: 'g9' } } },
      npcState: { entities: { n9: { id: 'n9' } } },
    };
    // importFromFile only calls file.text(); jsdom's File has no text(), so stub it.
    const fakeFile = { text: async () => JSON.stringify(payload) } as unknown as File;

    const res = await importFromFile(fakeFile);

    expect(res.success).toBe(true);
    expect((useInventoryStore.getState().items as any).i9).toEqual({ id: 'i9' });
    expect((useLoreStore.getState().entities as any).l9).toEqual({ id: 'l9' });
    expect((useGoalStore.getState().entities as any).g9).toEqual({ id: 'g9' });
    expect((useNPCStore.getState().entities as any).n9).toEqual({ id: 'n9' });
  });

  it("keeps each session's scene through an export and import", async () => {
    const scene = {
      location: 'Harbor',
      presentNpcIds: ['n1'],
      completedBeats: [{ id: 'b1', text: 'Met the guard', turnIndex: 2 }],
    };
    useSceneStore.setState({ scenes: { s1: scene } });

    const exported = await exportGameState();
    useSceneStore.setState({ scenes: {} });
    const fakeFile = {
      text: async () => JSON.stringify(exported.data),
    } as unknown as File;
    const res = await importFromFile(fakeFile);

    expect(res.success).toBe(true);
    expect(useSceneStore.getState().scenes).toEqual({ s1: scene });
  });

  it('survives a JSON round-trip without clobbering inventory Set/Map fields', async () => {
    useInventoryStore.setState({ items: { i7: { id: 'i7' } } } as any);

    // Mirror the real flow: exportGameState -> JSON.stringify (downloadGameState)
    // -> JSON.parse (importFromFile). A whole-store dump would serialize the
    // transient Set/Map as {} and the store would later choke on new Set({}).
    const exported = await exportGameState();
    const json = JSON.stringify(exported.data);
    const fakeFile = { text: async () => json } as unknown as File;

    const res = await importFromFile(fakeFile);

    expect(res.success).toBe(true);
    expect((useInventoryStore.getState().items as any).i7).toEqual({ id: 'i7' });
    // Transient fields must remain usable Set/Map, not plain objects from JSON.
    expect(useInventoryStore.getState().generatingImageFor).toBeInstanceOf(Set);
    expect(useInventoryStore.getState().imageGenerationErrors).toBeInstanceOf(Map);
  });

  it.each([
    ['a null map', { segments: null }],
    ['a null entry', { segments: { s1: null } }],
    ['a list where a map belongs', { segments: [] }],
    ['text where the section belongs', 'broken'],
  ])('refuses a backup with %s and leaves current data alone', async (_label, narrativeState) => {
    useInventoryStore.setState({ items: { keep: { id: 'keep' } } } as any);
    const payload = {
      version: '1.0.0',
      exportedAt: '2026-01-01T00:00:00.000Z',
      worldState: {},
      characterState: {},
      sessionState: {},
      narrativeState,
      inventoryState: { items: { i9: { id: 'i9' } } },
    };
    const fakeFile = { text: async () => JSON.stringify(payload) } as unknown as File;

    const res = await importFromFile(fakeFile);

    expect(res).toEqual({ success: false, error: 'Invalid game state format' });
    expect(Object.keys(useInventoryStore.getState().items)).toEqual(['keep']);
  });

  it('rolls every store back, on screen and on disk, when a write throws', async () => {
    // This test reads the saved copy back, so it needs the real writes.
    healthyWrites.mockRestore();
    useJournalStore.setState({ entries: { keep: { id: 'keep' } } } as any);
    useNarrativeStore.setState({ segments: {} });
    const payload = {
      version: '1.0.0',
      exportedAt: '2026-01-01T00:00:00.000Z',
      worldState: {},
      characterState: {},
      sessionState: {},
      journalState: { entries: { i9: { id: 'i9' } } },
      // Passes the shape check, then throws while the narrative store saves it.
      narrativeState: {
        segments: { s1: { metadata: { debugInfo: { recentDecisions: 'x' } } } },
      },
    };
    const fakeFile = { text: async () => JSON.stringify(payload) } as unknown as File;

    const res = await importFromFile(fakeFile);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(res).toEqual({ success: false, error: 'Failed to import game state' });
    expect(Object.keys(useJournalStore.getState().entries)).toEqual(['keep']);
    expect(useNarrativeStore.getState().segments).toEqual({});
    const storage = await getResilientStorage();
    const saved = JSON.parse((await storage.getItem('narraitor-journal-store'))!);
    expect(Object.keys(saved.state.entries)).toEqual(['keep']);
  });

  it('restores a backup whose world was saved with a cleared or zero setting', async () => {
    const world = {
      id: 'w1',
      name: 'W',
      description: 'd',
      genre: 'fantasy',
      attributes: [],
      skills: [],
      settings: { maxAttributes: 5, maxSkills: 5, attributePointPool: 0, skillPointPool: null },
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const payload = {
      version: '1.0.0',
      exportedAt: '2026-01-01T00:00:00.000Z',
      worldState: { worlds: { w1: world }, entities: { w1: world } },
      characterState: {},
      sessionState: {},
    };
    const fakeFile = { text: async () => JSON.stringify(payload) } as unknown as File;

    const res = await importFromFile(fakeFile);

    expect(res.success).toBe(true);
    const repaired = { maxAttributes: 5, maxSkills: 5, attributePointPool: 20, skillPointPool: 20 };
    expect(useWorldStore.getState().worlds.w1.settings).toEqual(repaired);
    expect(useWorldStore.getState().entities.w1.settings).toEqual(repaired);
  });

  it('restores a backup whose world holds off-format attributes and skills', async () => {
    const ids = { id: 'x', worldId: 'w2', name: 'N' };
    const world = {
      id: 'w2',
      name: 'W',
      description: 'd',
      genre: 'fantasy',
      attributes: [
        { ...ids, minValue: '1', maxValue: '10', baseValue: 55 },
        { ...ids, minValue: '0', maxValue: 'Infinity', baseValue: '' },
      ],
      skills: [{ ...ids, difficulty: 'Hard', minValue: 1, maxValue: 10, baseValue: 5 }],
      settings: { maxAttributes: 5, maxSkills: 5, attributePointPool: 20, skillPointPool: 20 },
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const payload = {
      version: '1.0.0',
      exportedAt: '2026-01-01T00:00:00.000Z',
      worldState: { worlds: { w2: world } },
      characterState: {},
      sessionState: {},
    };
    const fakeFile = { text: async () => JSON.stringify(payload) } as unknown as File;

    const res = await importFromFile(fakeFile);

    expect(res.success).toBe(true);
    const restored = useWorldStore.getState().worlds.w2;
    expect(restored.attributes[0]).toEqual(
      expect.objectContaining({ description: '', minValue: 1, maxValue: 10, baseValue: 10 })
    );
    expect(restored.attributes[1]).toEqual(
      expect.objectContaining({ minValue: 0, maxValue: 10, baseValue: 5 })
    );
    expect(restored.skills[0]).toEqual(
      expect.objectContaining({ description: '', difficulty: 'hard' })
    );
  });

  it('keeps the choice history through an export and import', async () => {
    playerDecisionTracker.recordDecision('Door?', 'Knock', 'neutral', 's1', 'w1');
    const json = JSON.stringify((await exportGameState()).data);
    playerDecisionTracker.clearDecisions();
    localStorage.clear();

    const res = await importFromFile({ text: async () => json } as unknown as File);

    expect(res.success).toBe(true);
    expect(playerDecisionTracker.getAllDecisions()).toEqual([
      expect.objectContaining({ choiceText: 'Knock' }),
    ]);
    expect(localStorage.getItem('narraitor_player_decisions')).toContain('Knock');
  });

  it('does not report success when saving falls back to memory mid-import', async () => {
    useInventoryStore.setState({ items: { keep: { id: 'keep' } } } as any);
    _setStorageStatusForTesting(null);
    const storage = await getResilientStorage();
    const write = jest
      .spyOn(storage, 'setItem')
      .mockImplementation(async () => _setStorageStatusForTesting(StorageStatus.UNAVAILABLE));
    const payload = {
      version: '1.0.0',
      exportedAt: '2026-01-01T00:00:00.000Z',
      worldState: {},
      characterState: {},
      sessionState: {},
      inventoryState: { items: { i9: { id: 'i9' } } },
    };

    const res = await importFromFile({
      text: async () => JSON.stringify(payload),
    } as unknown as File);

    expect(res.success).toBe(false);
    expect(res.error).toMatch(/some or all of it may not be on disk/);
    expect(Object.keys(useInventoryStore.getState().items)).toEqual(['keep']);
    write.mockRestore();
    _setStorageStatusForTesting(null);
  });

  it.each([StorageStatus.UNAVAILABLE, StorageStatus.UNREADABLE])(
    'does not report success when storage was already in memory before the import (%s)',
    async (status) => {
      useInventoryStore.setState({ items: { keep: { id: 'keep' } } } as any);
      _setStorageStatusForTesting(status);
      playerDecisionTracker.clearDecisions();
      const payload = {
        version: '1.0.0',
        exportedAt: '2026-01-01T00:00:00.000Z',
        worldState: {},
        characterState: {},
        sessionState: {},
        inventoryState: { items: { i9: { id: 'i9' } } },
        playerDecisions: [{ id: 'd1' }],
      };

      const res = await importFromFile({
        text: async () => JSON.stringify(payload),
      } as unknown as File);

      expect(res.success).toBe(false);
      expect(res.error).toMatch(/some or all of it may not be on disk/);
      expect(Object.keys(useInventoryStore.getState().items)).toEqual(['keep']);
      expect(playerDecisionTracker.getAllDecisions()).toEqual([]);
      _setStorageStatusForTesting(null);
    }
  );

  it.each(['already stopped saving', 'finds out while importing'])(
    'reports that nothing was imported when the tab %s',
    async (when) => {
      useInventoryStore.setState({ items: { keep: { id: 'keep' } } } as any);
      playerDecisionTracker.clearDecisions();
      const storage = await getResilientStorage();
      const goStale = () => _setStorageStatusForTesting(StorageStatus.STALE);
      const write = jest.spyOn(storage, 'setItem').mockImplementation(async () => goStale());
      if (when === 'already stopped saving') goStale();
      const payload = {
        version: '1.0.0',
        exportedAt: '2026-01-01T00:00:00.000Z',
        worldState: {},
        characterState: {},
        sessionState: {},
        inventoryState: { items: { i9: { id: 'i9' } } },
        playerDecisions: [{ id: 'd1' }],
      };

      const res = await importFromFile({
        text: async () => JSON.stringify(payload),
      } as unknown as File);

      expect(res.success).toBe(false);
      expect(res.error).toMatch(/another tab has newer changes/);
      expect(Object.keys(useInventoryStore.getState().items)).toEqual(['keep']);
      expect(playerDecisionTracker.getAllDecisions()).toEqual([]);
      write.mockRestore();
      _setStorageStatusForTesting(null);
    }
  );
});
