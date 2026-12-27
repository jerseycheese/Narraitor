/**
 * A failed opening leaves the session with zero segments, so it never reaches
 * the choices column. The loading shell must show the error and Retry itself.
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import ActiveGameSession from '../ActiveGameSession';
import { useNarrativeStore } from '@/state/narrativeStore';
import { useSessionStore } from '@/state/sessionStore';
import { useCharacterStore } from '@/state/characterStore';
import { useInventoryStore } from '@/state/inventoryStore';
import { useJournalStore } from '@/state/journalStore';
import { useWorldStore } from '@/state/worldStore';
import { useTutorial } from '@/components/TutorialProvider';
import { useAutoSave } from '@/hooks/useAutoSave';
import { ToastProvider } from '@/components/ui/toast/toaster';
import { getNarrativeError } from '@/lib/narrative/narrativeErrors';

jest.mock('@/components/Narrative/NarrativeController', () => ({
  NarrativeController: () => null,
}));

jest.mock('@/state/narrativeStore');
jest.mock('@/state/sessionStore');
jest.mock('@/state/characterStore');
jest.mock('@/state/inventoryStore');
jest.mock('@/state/journalStore');
jest.mock('@/state/worldStore');
jest.mock('@/state/npcStore', () => ({
  useNPCStore: Object.assign(
    jest.fn((selector) => {
      const state = { worldNpcs: {}, npcs: {} };
      return selector ? selector(state) : state;
    }),
    {
      getState: () => ({ getSessionNPCs: () => [], worldNpcs: {}, npcs: {} }),
    }
  ),
}));
jest.mock('@/hooks/useAutoSave');
jest.mock('@/components/TutorialProvider');
jest.mock('@/lib/featureFlags', () => ({
  isFeatureEnabled: jest.fn(() => false),
}));
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({ push: jest.fn() })),
}));
jest.mock('../hooks/useStoryCheckpointManager', () => ({
  useStoryCheckpointManager: jest.fn(() => ({ status: 'idle', error: null })),
}));

describe('ActiveGameSession - failed opening', () => {
  const sessionId = 'session-1';
  const characterId = 'char-1';

  beforeEach(() => {
    jest.clearAllMocks();

    const narrativeState = {
      _hasHydrated: true,
      segments: {},
      sessionSegments: { [sessionId]: [] as string[] },
      sessionDecisions: { [sessionId]: [] as string[] },
      decisions: {},
      endedSessions: {},
      currentEnding: null,
      isGeneratingEnding: false,
      isSessionEnded: () => false,
      generateEnding: jest.fn(),
      getSessionSegments: () => [],
      getSessionDecisions: () => [],
      addSegment: jest.fn(),
      generationError: getNarrativeError(new Error('429 Too Many Requests')),
    };

    (useNarrativeStore as unknown as jest.Mock).mockImplementation((selector) =>
      selector ? selector(narrativeState) : narrativeState
    );
    (useNarrativeStore as unknown as { getState: jest.Mock }).getState = jest.fn(
      () => narrativeState
    );
    (useNarrativeStore as unknown as { subscribe: jest.Mock }).subscribe = jest.fn(
      () => () => {}
    );

    (useSessionStore as unknown as jest.Mock).mockImplementation((selector) =>
      selector({ characterId, shouldShowTutorialPhase: () => false })
    );
    (useCharacterStore as unknown as jest.Mock).mockImplementation((selector) =>
      selector({
        characters: {
          [characterId]: { id: characterId, name: 'Hero', worldId: 'world-1', skills: [] },
        },
      })
    );
    (useInventoryStore as unknown as jest.Mock).mockImplementation((selector) =>
      selector({ getCharacterItems: () => [], characterInventories: {}, itemsObject: {} })
    );
    (useJournalStore as unknown as jest.Mock).mockImplementation((selector) => {
      const state = { getSessionEntries: () => [], addEntry: jest.fn() };
      return selector ? selector(state) : state;
    });
    (useWorldStore as unknown as jest.Mock).mockImplementation((selector) =>
      selector({ worlds: {}, worldStates: {} })
    );
    (useTutorial as jest.Mock).mockReturnValue({ startTour: jest.fn(), isTourActive: false });
    (useAutoSave as jest.Mock).mockReturnValue({
      triggerSave: jest.fn(),
      status: 'idle',
      lastSaveTime: null,
      errorMessage: null,
      totalSaves: 0,
      retry: jest.fn(),
    });
  });

  it('shows the error alert and Retry when the opening failed', () => {
    render(
      <ToastProvider>
        <ActiveGameSession
          worldId="world-1"
          sessionId={sessionId}
          onChoiceSelected={jest.fn()}
        />
      </ToastProvider>
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue the story' })).toBeInTheDocument();
  });
});
