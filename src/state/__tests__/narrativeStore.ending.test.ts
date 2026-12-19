// src/state/__tests__/narrativeStore.ending.test.ts

import { useNarrativeStore } from '../narrativeStore';
import { useWorldThreadStore } from '../worldThreadStore';
import { useJournalStore } from '../journalStore';
import { isFeatureEnabled } from '@/lib/featureFlags';
import type {
  StoryEnding,
  EndingGenerationResult
} from '../../types/narrative.types';
import type { JournalEntry } from '../../types/journal.types';
import type { StoreCharacter } from '../characterStore.types';
import { cleanupSessionData } from '@/lib/utils/sessionCleanup';
import { getTimestamp } from '@/lib/utils/timestamp';
import { createMockWorld } from '@/lib/test-utils/testDataFactory';

jest.mock('@/lib/featureFlags', () => ({
  isFeatureEnabled: jest.fn(() => true),
}));

// Mock fetch for API-based ending generation and restore after suite
// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const global: any;
let originalFetch: unknown;
beforeAll(() => {
  originalFetch = global.fetch;
  global.fetch = jest.fn();
});
afterEach(() => {
  (global.fetch as jest.Mock).mockReset();
});
afterAll(() => {
  global.fetch = originalFetch;
});

// Test helpers
const createMockEnding = (overrides?: Partial<StoryEnding>): StoryEnding => ({
  id: 'ending-123',
  sessionId: 'session-123',
  characterId: 'char-456',
  worldId: 'world-789',
  type: 'story-complete',
  tone: 'triumphant',
  epilogue: 'The end...',
  characterLegacy: 'A hero...',
  worldImpact: 'Peace...',
  timestamp: new Date(),
  createdAt: getTimestamp(),
  updatedAt: getTimestamp(),
  ...overrides
});

const createMockGenerationResult = (overrides?: Partial<EndingGenerationResult>): EndingGenerationResult => ({
  epilogue: 'The hero saved the day...',
  characterLegacy: 'Remembered as a champion...',
  worldImpact: 'Peace was restored...',
  tone: 'triumphant',
  achievements: ['Hero', 'Savior'],
  playTime: 3600,
  ...overrides
});

const mockSuccessfulEndingGeneration = (result: EndingGenerationResult) => {
  (global.fetch as jest.Mock).mockResolvedValue({
    ok: true,
    json: async () => ({ success: true, data: result })
  });
};

const defaultEndingContext = {
  sessionId: 'session-123',
  characterId: 'char-456',
  worldId: 'world-789'
};

const createMockJournalEntry = (overrides?: Partial<JournalEntry>): JournalEntry => ({
  id: 'entry-1',
  sessionId: 'session-123',
  worldId: 'world-789',
  characterId: 'char-456',
  type: 'character_event',
  title: 'Action Log',
  content: 'Chose to kick wildly, using the woven container to create a sudden splash and distraction.',
  significance: 'minor',
  isRead: false,
  relatedEntities: [],
  metadata: {
    tags: ['action'],
    automaticEntry: true,
  },
  createdAt: getTimestamp(),
  updatedAt: getTimestamp(),
  ...overrides,
});

const createMockCharacter = (overrides?: Partial<StoreCharacter>): StoreCharacter => ({
  id: 'char-456',
  name: 'Mara Voss',
  description: 'A test character',
  worldId: 'world-789',
  level: 1,
  attributes: [],
  skills: [],
  derivedStats: [],
  background: {
    history: '',
    personality: '',
    goals: [],
    fears: [],
    relationships: [],
  },
  isPlayer: true,
  status: { conditions: [] },
  inventory: {
    characterId: 'char-456',
    items: [],
    capacity: 20,
    categories: [],
    itemOrder: [],
  },
  createdAt: getTimestamp(),
  updatedAt: getTimestamp(),
  ...overrides,
});

describe('narrativeStore - Ending functionality', () => {
  beforeEach(() => {
    // Reset store state
    useNarrativeStore.setState({
      segments: {},
      sessionSegments: {},
      decisions: {},
      sessionDecisions: {},
      endedSessions: {}, // Add session locking state
      currentEnding: null,
      isGeneratingEnding: false,
      endingError: null,
      loading: false,
      error: null
    });
    useJournalStore.setState({
      entries: {},
      sessionEntries: {},
      error: null,
      loading: false,
    });
    jest.clearAllMocks();
  });

  describe('generateEnding', () => {
    it('omits large world, character, and journal art without mutating the source objects', async () => {
      mockSuccessfulEndingGeneration(createMockGenerationResult());
      const imageData = `data:image/png;base64,${'A'.repeat(1_500_000)}`;
      const world = createMockWorld({
        name: 'Fantasy World',
        image: { url: imageData, type: 'ai-generated' },
      });
      const character = createMockCharacter({
        portrait: { url: imageData, type: 'ai-generated' },
      });
      const journalEntry = createMockJournalEntry({
        id: 'journal-1',
        title: 'Defeated the Beast',
        content: 'Mara stood victorious over the fallen beast.',
        type: 'discovery',
        significance: 'major',
        metadata: {
          tags: ['victory'],
          automaticEntry: true,
          image: {
            url: imageData,
            type: 'ai-generated',
          },
        },
      });
      useJournalStore.setState({
        entries: {
          [journalEntry.id]: journalEntry,
        },
      });

      await useNarrativeStore.getState().generateEnding('player-choice', {
        ...defaultEndingContext,
        worldId: world.id,
        world,
        character,
      });

      const [, requestInit] = (global.fetch as jest.Mock).mock.calls[0];
      const body = JSON.parse(requestInit.body);
      expect(body).toMatchObject({
        sessionId: 'session-123',
        characterId: 'char-456',
        worldId: world.id,
        endingType: 'player-choice',
        world: { name: 'Fantasy World', description: world.description },
        character: { name: 'Mara Voss', description: 'A test character' },
        narrativeSegments: [],
        journalEntries: [
          expect.objectContaining({
            id: 'journal-1',
            title: 'Defeated the Beast',
            content: 'Mara stood victorious over the fallen beast.',
          }),
        ],
      });
      expect('image' in body.world).toBe(false);
      expect('portrait' in body.character).toBe(false);
      expect(body.journalEntries[0].metadata?.image).toBeUndefined();
      expect(JSON.stringify(body)).not.toContain(imageData);
      expect(world.image?.url).toBe(imageData);
      expect(character.portrait?.url).toBe(imageData);
      expect(useJournalStore.getState().entries[journalEntry.id].metadata?.image?.url).toBe(imageData);
    });

    it('should generate and store a story ending', async () => {
      const mockGenerationResult = createMockGenerationResult();
      mockSuccessfulEndingGeneration(mockGenerationResult);

      await useNarrativeStore.getState().generateEnding('player-choice', defaultEndingContext);

      const { currentEnding } = useNarrativeStore.getState();
      expect(currentEnding).toMatchObject({
        ...defaultEndingContext,
        id: expect.any(String),
        type: 'player-choice',
        tone: 'triumphant',
        epilogue: 'The hero saved the day...',
        characterLegacy: 'Remembered as a champion...',
        worldImpact: 'Peace was restored...',
        achievements: ['Hero', 'Savior'],
        playTime: 3600,
        timestamp: expect.any(Date)
      });
    });

    it('should set loading state during generation', async () => {
      let resolveJson: (value: unknown) => void;
      const jsonPromise = new Promise((resolve) => { resolveJson = resolve; });
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => jsonPromise as unknown as Promise<EndingGenerationResult>
      });

      const generatePromise = useNarrativeStore.getState().generateEnding('story-complete', defaultEndingContext);

      expect(useNarrativeStore.getState().isGeneratingEnding).toBe(true);
      expect(useNarrativeStore.getState().endingSessionId).toBe(defaultEndingContext.sessionId);
      expect(useNarrativeStore.getState().endingError).toBeNull();

      resolveJson!({ success: true, data: createMockGenerationResult({
        epilogue: 'Story complete...',
        characterLegacy: 'A legend...',
        worldImpact: 'Changed forever...',
        achievements: [],
        playTime: 1800
      })});

      await generatePromise;
      expect(useNarrativeStore.getState().isGeneratingEnding).toBe(false);
    });

    it('should handle generation errors with local fallback', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 500,
        text: async () => 'Unable to load ending'
      });

      await useNarrativeStore.getState().generateEnding('session-limit', defaultEndingContext);

      const { currentEnding, endingError, isGeneratingEnding } = useNarrativeStore.getState();
      expect(currentEnding).not.toBeNull();
      expect(currentEnding?.type).toBe('session-limit');
      expect(endingError).toBeNull();
      expect(isGeneratingEnding).toBe(false);
    });

    it('should build a grammatical fallback legacy when journal action entries exist (#2176)', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 500,
        text: async () => 'Unable to load ending'
      });

      const entry = createMockJournalEntry({
        sessionId: defaultEndingContext.sessionId,
        content: 'Chose to kick wildly, using the woven container to create a sudden splash and distraction.',
      });
      useJournalStore.setState({
        entries: { [entry.id]: entry },
        sessionEntries: { [defaultEndingContext.sessionId]: [entry.id] },
      });

      await useNarrativeStore.getState().generateEnding('session-limit', {
        ...defaultEndingContext,
        character: createMockCharacter({ name: 'Mara Voss' }),
      });

      const { currentEnding } = useNarrativeStore.getState();
      expect(currentEnding).not.toBeNull();
      expect(currentEnding?.characterLegacy).toBe(
        "Mara Voss's story is marked by this: Chose to kick wildly, using the woven container to create a sudden splash and distraction."
      );
    });

    it('should use default fallback legacy when no journal entries exist (#2176)', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 500,
        text: async () => 'Unable to load ending'
      });

      await useNarrativeStore.getState().generateEnding('session-limit', {
        ...defaultEndingContext,
        character: createMockCharacter({ name: 'Mara Voss' }),
      });

      const { currentEnding } = useNarrativeStore.getState();
      expect(currentEnding).not.toBeNull();
      expect(currentEnding?.characterLegacy).toBe(
        'Mara Voss leaves a mark on everyone they crossed paths with.'
      );
    });

    it('should use custom prompt when provided', async () => {
      mockSuccessfulEndingGeneration(createMockGenerationResult({ tone: 'mysterious' }));

      await useNarrativeStore.getState().generateEnding('character-retirement', {
        ...defaultEndingContext,
        customPrompt: 'The character retires to a peaceful cottage'
      });

      expect(global.fetch).toHaveBeenCalledWith('/api/narrative/ending', expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('character-retirement')
      }));
    });

    it('should use desired tone when provided', async () => {
      mockSuccessfulEndingGeneration(createMockGenerationResult());

      await useNarrativeStore.getState().generateEnding('player-choice', {
        ...defaultEndingContext,
        desiredTone: 'triumphant'
      });

      expect(global.fetch).toHaveBeenCalledWith('/api/narrative/ending', expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('triumphant')
      }));
    });
  });

  describe('an ending that finishes after its story was deleted', () => {
    it.each([true, false])('is dropped (request succeeds: %s)', async (ok) => {
      let finish = () => {};
      (global.fetch as jest.Mock).mockReturnValue(
        new Promise((resolve) => {
          finish = () =>
            resolve({
              ok,
              json: async () => ({ data: createMockGenerationResult() }),
              text: async () => 'failed',
            });
        })
      );

      const pending = useNarrativeStore
        .getState()
        .generateEnding('story-complete', defaultEndingContext);
      await cleanupSessionData(defaultEndingContext.sessionId);
      finish();
      await pending;

      const state = useNarrativeStore.getState();
      expect(state.currentEnding).toBeNull();
      expect(state.isGeneratingEnding).toBe(false);
      expect(state.isSessionEnded(defaultEndingContext.sessionId)).toBe(false);
    });
  });

  describe('clearEnding', () => {
    it('should clear the current ending', () => {
      useNarrativeStore.setState({ currentEnding: createMockEnding(), endingError: 'Some error' });

      useNarrativeStore.getState().clearEnding();

      const { currentEnding, endingError } = useNarrativeStore.getState();
      expect(currentEnding).toBeNull();
      expect(endingError).toBeNull();
    });
  });

  describe('saveEndingToHistory', () => {
    it('should save ending to segments for persistence', async () => {
      useNarrativeStore.setState({ currentEnding: createMockEnding() });
      useNarrativeStore.getState().saveEndingToHistory();

      const endingSegment = Object.values(useNarrativeStore.getState().segments).find(
        seg => seg.type === 'ending' && seg.metadata.endingId === 'ending-123'
      );

      expect(endingSegment).toBeDefined();
      expect(endingSegment?.content).toContain('The end...');
      expect(endingSegment?.metadata.tone).toBe('triumphant');
    });
  });

  describe('hasActiveEnding', () => {
    it('should return true when ending exists', () => {
      useNarrativeStore.setState({ currentEnding: createMockEnding() });
      expect(useNarrativeStore.getState().hasActiveEnding()).toBe(true);
    });

    it('should return false when no ending exists', () => {
      expect(useNarrativeStore.getState().hasActiveEnding()).toBe(false);
    });
  });

  describe('getEndingForSession', () => {
    it('should retrieve ending for a specific session', () => {
      const mockEnding = createMockEnding();
      useNarrativeStore.setState({
        segments: {
          'seg-ending': {
            id: 'seg-ending',
            type: 'ending',
            content: 'Ending content',
            sessionId: 'session-123',
            metadata: { tags: ['ending'], endingId: 'ending-123', endingData: mockEnding },
            timestamp: new Date(),
            createdAt: getTimestamp(),
            updatedAt: getTimestamp()
          }
        }
      });

      const ending = useNarrativeStore.getState().getEndingForSession('session-123');
      expect(ending).toMatchObject({ id: 'ending-123', sessionId: 'session-123', type: 'story-complete' });
    });

    it('should return null if no ending exists for session', () => {
      expect(useNarrativeStore.getState().getEndingForSession('non-existent-session')).toBeNull();
    });
  });

  describe('Session Locking', () => {
    it('should mark session as ended when ending is generated', async () => {
      mockSuccessfulEndingGeneration(createMockGenerationResult());
      const sessionId = 'session-123';

      expect(useNarrativeStore.getState().isSessionEnded(sessionId)).toBe(false);
      await useNarrativeStore.getState().generateEnding('player-choice', defaultEndingContext);
      expect(useNarrativeStore.getState().isSessionEnded(sessionId)).toBe(true);
    });

    it('should prevent adding segments to ended sessions', async () => {
      const store = useNarrativeStore.getState();
      const sessionId = 'session-123';
      
      // Mark session as ended
      store.markSessionEnded(sessionId);
      
      // Should throw error when trying to add segment to ended session
      expect(() => {
        store.addSegment(sessionId, {
          type: 'scene',
          content: 'New content',
          timestamp: new Date(),
          updatedAt: getTimestamp(),
          metadata: {
            tags: []
          }
        });
      }).toThrow('Cannot add segments to an ended session');
    });

    it('should track multiple ended sessions independently', () => {
      const store = useNarrativeStore.getState();
      
      store.markSessionEnded('session-1');
      store.markSessionEnded('session-2');
      
      expect(store.isSessionEnded('session-1')).toBe(true);
      expect(store.isSessionEnded('session-2')).toBe(true);
      expect(store.isSessionEnded('session-3')).toBe(false);
    });
  });

  describe('worldClock integration in generateEnding', () => {
    beforeEach(() => {
      useWorldThreadStore.setState({
        threads: {},
        entities: {},
        sessionThreads: {},
        seedAttempts: {},
      });
    });

    it('should include worldClock in POST body when WORLD_CLOCK feature flag is enabled', async () => {
      (isFeatureEnabled as jest.Mock).mockImplementation((flag) => flag === 'WORLD_CLOCK');
      useWorldThreadStore.setState({
        threads: {
          'thread-1': {
            id: 'thread-1',
            sessionId: 'session-123',
            worldId: 'world-789',
            kind: 'actor',
            summary: 'Companion dragged off into woods',
            openedAtTurn: 7,
            lastAdvancedAtTurn: 7,
            status: 'open',
            notes: [],
            createdAt: getTimestamp(),
            updatedAt: getTimestamp(),
          },
        },
        sessionThreads: {
          'session-123': ['thread-1'],
        },
      });

      mockSuccessfulEndingGeneration(createMockGenerationResult());

      await useNarrativeStore.getState().generateEnding('player-choice', defaultEndingContext);

      expect(global.fetch).toHaveBeenCalledTimes(1);
      const postBody = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
      expect(postBody.worldClock).toBeDefined();
      expect(postBody.worldClock.threads).toHaveLength(1);
      expect(postBody.worldClock.threads[0].summary).toBe('Companion dragged off into woods');
    });

    it('should omit worldClock in POST body when WORLD_CLOCK feature flag is disabled', async () => {
      (isFeatureEnabled as jest.Mock).mockReturnValue(false);
      mockSuccessfulEndingGeneration(createMockGenerationResult());

      await useNarrativeStore.getState().generateEnding('player-choice', defaultEndingContext);

      expect(global.fetch).toHaveBeenCalledTimes(1);
      const postBody = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
      expect(postBody.worldClock).toBeUndefined();
    });
  });
});
