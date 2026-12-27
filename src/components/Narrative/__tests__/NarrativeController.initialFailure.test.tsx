/**
 * A failed first scene must leave the story empty and surface an error. A
 * stored stock opening is read as the real first scene on the next visit, so
 * generation would never run again.
 */

import React from 'react';
import { act, render } from '@testing-library/react';

import { NarrativeController } from '../NarrativeController';
import { useNarrativeStore } from '@/state/narrativeStore';
import { useCharacterStore } from '@/state/characterStore';
import { useWorldStore } from '@/state/worldStore';
import { useNPCStore } from '@/state/npcStore';
import {
  createMockCharacterStore,
  createMockNPCStore,
  createMockWorldStore,
  mockZustandStore,
} from '@/lib/test-utils';
import { ToastProvider } from '@/components/ui/toast/toaster';

jest.mock('@/lib/ai/defaultGeminiClient', () => ({
  createDefaultGeminiClient: jest.fn(() => ({ generateContent: jest.fn() })),
}));

jest.mock('@/lib/ai/narrativeGenerator', () => ({
  NarrativeGenerator: jest.fn().mockImplementation(() => ({
    generateInitialScene: jest.fn(),
    generateSegment: jest.fn(),
    generatePlayerChoices: jest.fn(),
  })),
}));

jest.mock('@/lib/narrative/turnResolver', () => ({
  resolveTurn: jest.fn(),
  resolveInitialTurn: jest.fn(),
  readSnapshot: jest.fn(),
}));

jest.mock('@/state/characterStore', () => ({ useCharacterStore: jest.fn() }));
jest.mock('@/state/worldStore', () => ({ useWorldStore: jest.fn() }));
jest.mock('@/state/npcStore', () => ({ useNPCStore: jest.fn() }));

jest.mock('../NarrativeHistory', () => ({
  NarrativeHistory: ({ error }: { error?: string }) => (
    <div data-testid="narrative-history">{error}</div>
  ),
}));

describe('NarrativeController - failed first scene', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useNarrativeStore.getState().reset();
    useNarrativeStore.setState({ _hasHydrated: true });

    const { resolveInitialTurn } = jest.requireMock(
      '@/lib/narrative/turnResolver'
    );
    (resolveInitialTurn as jest.Mock).mockRejectedValue(
      new Error('network request failed')
    );

    mockZustandStore(
      useCharacterStore as jest.MockedFunction<typeof useCharacterStore>,
      createMockCharacterStore()
    );
    mockZustandStore(
      useWorldStore as jest.MockedFunction<typeof useWorldStore>,
      createMockWorldStore()
    );
    mockZustandStore(
      useNPCStore as jest.MockedFunction<typeof useNPCStore>,
      createMockNPCStore()
    );
  });

  afterEach(() => {
    useNarrativeStore.getState().reset();
  });

  it('stores no stock opening and records a retryable error', async () => {
    await act(async () => {
      render(
        <ToastProvider>
          <NarrativeController
            worldId="test-world"
            sessionId="test-session"
            triggerGeneration={true}
            generateChoices={false}
          />
        </ToastProvider>
      );
    });

    const state = useNarrativeStore.getState();
    expect(state.getSessionSegments('test-session')).toHaveLength(0);
    expect(state.generationError).toEqual(
      expect.objectContaining({ retryable: true })
    );
  });
});
