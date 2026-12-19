import React from 'react';
import { render, screen, fireEvent, waitFor, within, act } from '@testing-library/react';
import { axe } from 'jest-axe';
import ActiveGameSession from '../ActiveGameSession';
import { useNarrativeStore } from '@/state/narrativeStore';
import { useSessionStore } from '@/state/sessionStore';
import { useCharacterStore } from '@/state/characterStore';
import { useInventoryStore } from '@/state/inventoryStore';
import { useJournalStore } from '@/state/journalStore';
import { useTutorial } from '@/components/TutorialProvider';
import { useRouter } from 'next/navigation';
import { useAutoSave } from '@/hooks/useAutoSave';
import { isFeatureEnabled } from '@/lib/featureFlags';
import { useWorldStore } from '@/state/worldStore';
import { createMockWorld } from '@/lib/test-utils';

// Mock dependencies
jest.mock('@/state/narrativeStore');
jest.mock('@/state/sessionStore');
jest.mock('@/state/characterStore');
jest.mock('@/state/inventoryStore');
jest.mock('@/state/journalStore');
jest.mock('@/state/worldStore');
// StorySummaryDrawerContent mounts the checkpoint manager; this test only
// exercises the drawer header, so a default idle/no-error shape is enough.
jest.mock('../hooks/useStoryCheckpointManager', () => ({
  useStoryCheckpointManager: jest.fn(() => ({ status: 'idle', error: null })),
}));
jest.mock('@/hooks/useAutoSave');
jest.mock('@/components/TutorialProvider');
jest.mock('@/lib/featureFlags');
jest.mock('@/lib/theme/ThemeProvider', () => ({
  useTheme: () => ({ colorScheme: 'light', resolvedColorScheme: 'light', setColorScheme: jest.fn() }),
}));
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

// Mock child components to isolate layout testing
jest.mock('../ActiveGameSessionNarrativeColumn', () => ({
  __esModule: true,
  default: jest.fn(() => <div data-testid="narrative-column" />),
}));

jest.mock('../ActiveGameSessionChoicesColumn', () => ({
  __esModule: true,
  default: jest.fn(({ inputActions, endStoryAction }: { inputActions?: React.ReactNode; endStoryAction?: React.ReactNode }) => (
    <div data-testid="choices-column">
      {inputActions}
      {endStoryAction}
    </div>
  )),
}));

jest.mock('../ActiveGameSessionControls', () => ({
  __esModule: true,
  default: () => <div data-testid="active-session-controls" />,
}));

jest.mock('../GameSessionSkeleton', () => ({
  GameSessionSkeleton: () => <div data-testid="game-session-skeleton" />,
}));

jest.mock('@/components/Narrative/NarrativeController', () => ({
  NarrativeController: jest.fn(() => <div data-testid="narrative-controller" />),
}));

jest.mock('../ManuscriptDecisionBlock', () => ({
  ManuscriptDecisionBlock: jest.fn(({ children }) => <div data-testid="manuscript-decision-block">{children}</div>),
}));

jest.mock('../EndingScreen', () => ({
  EndingScreen: () => <div data-testid="ending-screen">Ending Screen</div>,
}));

describe('ActiveGameSession Manuscript Layout', () => {
  const mockWorldId = 'world-1';
  const mockSessionId = 'session-1';
  const mockCharacterId = 'char-1';

  beforeEach(() => {
    jest.clearAllMocks();

    // Setup store mocks
    const mockNarrativeState = {
      segments: {
        'seg-1': { id: 'seg-1', content: 'Story starts...', characterIds: [] },
      },
      sessionSegments: { [mockSessionId]: ['seg-1'] },
      sessionDecisions: {},
      decisions: {},
      currentEnding: null,
      isGeneratingEnding: false,
      isSessionEnded: () => false,
      generateEnding: jest.fn(),
      getSessionSegments: (sid: string) => {
        const segments = mockNarrativeState.segments as Record<string, unknown>;
        const ids = (mockNarrativeState.sessionSegments as Record<string, string[]>)[sid] ?? [];
        return ids.map((id) => segments[id]).filter(Boolean);
      },
      getSessionDecisions: () => [],
    };
    (useNarrativeStore as unknown as jest.Mock).mockImplementation((selector) =>
      selector ? selector(mockNarrativeState) : mockNarrativeState
    );
    (useNarrativeStore as unknown as { getState: jest.Mock }).getState = jest.fn(() => mockNarrativeState);
    (useNarrativeStore as unknown as { subscribe: jest.Mock }).subscribe = jest.fn(() => jest.fn());

    (useSessionStore as unknown as jest.Mock).mockImplementation((selector) =>
      selector({ id: mockSessionId, characterId: mockCharacterId, shouldShowTutorialPhase: () => false })
    );

    (useCharacterStore as unknown as jest.Mock).mockImplementation((selector) =>
      selector({ characters: { [mockCharacterId]: { id: mockCharacterId, name: 'Hero', worldId: mockWorldId, skills: [] } } })
    );

    (useInventoryStore as unknown as jest.Mock).mockImplementation((selector) =>
      selector({
        getCharacterItems: () => [],
        characterInventories: {},
        itemsObject: {},
      })
    );

    (useJournalStore as unknown as jest.Mock).mockImplementation((selector) => {
      const state = {
        getSessionEntries: () => [],
        addEntry: jest.fn(),
      };
      return selector ? selector(state) : state;
    });

    (useWorldStore as unknown as jest.Mock).mockImplementation((selector) =>
      selector({ worlds: {}, worldStates: {} })
    );

    (useTutorial as jest.Mock).mockReturnValue({
      startTour: jest.fn(),
      isTourActive: false,
    });

    (useRouter as jest.Mock).mockReturnValue({
      push: jest.fn(),
    });

    (useAutoSave as jest.Mock).mockReturnValue({
      isSaving: false,
      lastSaved: null,
      saveError: null,
    });

    (isFeatureEnabled as jest.Mock).mockReturnValue(false);
  });

  it('has no accessibility violations on the play surface', async () => {
    const { container } = render(
      <ActiveGameSession
        worldId={mockWorldId}
        sessionId={mockSessionId}
        onChoiceSelected={jest.fn()}
      />
    );

    await screen.findByTestId('manuscript-session-shell');

    expect((await axe(container)).violations).toEqual([]);
  });

  it('renders a manuscript shell instead of legacy columns', async () => {
    render(
      <ActiveGameSession
        worldId={mockWorldId}
        sessionId={mockSessionId}
        onChoiceSelected={jest.fn()}
      />
    );

    // Use findByTestId to wait for async initialization
    expect(await screen.findByTestId('manuscript-session-shell')).toBeInTheDocument();
    expect(screen.queryByTestId('game-session-active')).not.toBeInTheDocument(); // legacy container
  });

  it('renders a bottom action rail', async () => {
    render(
      <ActiveGameSession
        worldId={mockWorldId}
        sessionId={mockSessionId}
        onChoiceSelected={jest.fn()}
      />
    );

    expect(await screen.findByTestId('manuscript-decision-block')).toBeInTheDocument();
  });

  it('renders a floating HUD with character toggle button', async () => {
    // When progressive disclosure is OFF, we should see the character toggle
    (isFeatureEnabled as jest.Mock).mockReturnValue(false);

    render(
      <ActiveGameSession
        worldId={mockWorldId}
        sessionId={mockSessionId}
        onChoiceSelected={jest.fn()}
      />
    );

    // DS3's pill shows the character's actual name, not a generic "Character" label.
    const hudToggle = await screen.findByRole('button', { name: /hero/i });
    expect(hudToggle).toHaveAttribute('aria-expanded');

    // Character button should be functional
    expect(hudToggle).toBeEnabled();
  });

  describe('test-seeded characters on window', () => {
    const planted = {
      'char-planted': { id: 'char-planted', name: 'Planted', worldId: mockWorldId, skills: [] },
    };

    afterEach(() => {
      delete window.__TEST_CHARACTERS__;
      delete window.__PLAYWRIGHT__;
    });

    it('ignores them outside a Playwright run', async () => {
      window.__TEST_CHARACTERS__ = planted as unknown as typeof window.__TEST_CHARACTERS__;

      render(
        <ActiveGameSession worldId={mockWorldId} sessionId={mockSessionId} onChoiceSelected={jest.fn()} />
      );

      expect(await screen.findByRole('button', { name: /hero/i })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /planted/i })).not.toBeInTheDocument();
    });

    it('uses them under Playwright', async () => {
      window.__PLAYWRIGHT__ = true;
      window.__TEST_CHARACTERS__ = planted as unknown as typeof window.__TEST_CHARACTERS__;

      render(
        <ActiveGameSession worldId={mockWorldId} sessionId={mockSessionId} onChoiceSelected={jest.fn()} />
      );

      expect(await screen.findByRole('button', { name: /planted/i })).toBeInTheDocument();
    });
  });

  it('renders session control buttons in the action rail when progressive disclosure is ON', async () => {
    (isFeatureEnabled as jest.Mock).mockImplementation((flag) => flag === 'PROGRESSIVE_DISCLOSURE');
    render(
      <ActiveGameSession
        worldId={mockWorldId}
        sessionId={mockSessionId}
        onChoiceSelected={jest.fn()}
      />
    );

    expect(await screen.findByTestId('manuscript-decision-block')).toBeInTheDocument();
    const choicesColumn = await screen.findByTestId('choices-column');

    // The mocked ChoicesColumn receives endStoryAction which renders "End Story"
    // (scoped: the HUD also has its own always-visible "End Story" icon button)
    expect(within(choicesColumn).getByRole('button', { name: /end story/i })).toBeInTheDocument();
  });

  it('does not have narrativeMaxHeight constraint in manuscript mode', async () => {
    // We'll verify this by checking that ActiveGameSessionNarrativeColumn
    // doesn't receive the narrativeMaxHeight prop anymore
    const ActiveGameSessionNarrativeColumn = require('../ActiveGameSessionNarrativeColumn').default;

    render(
      <ActiveGameSession
        worldId={mockWorldId}
        sessionId={mockSessionId}
        onChoiceSelected={jest.fn()}
      />
    );

    // Wait for initialization
    await screen.findByTestId('manuscript-session-shell');

    // Check last call to the mock
    const lastCall = (ActiveGameSessionNarrativeColumn as jest.Mock).mock.calls.slice(-1)[0][0];
    expect(lastCall.narrativeMaxHeight).toBeUndefined();
  });

  it('closes character summary when Escape key is pressed', async () => {
    // When PROGRESSIVE_DISCLOSURE is OFF, Character button exists
    (isFeatureEnabled as jest.Mock).mockReturnValue(false);

    render(
      <ActiveGameSession
        worldId={mockWorldId}
        sessionId={mockSessionId}
        onChoiceSelected={jest.fn()}
      />
    );

    const hudToggle = await screen.findByRole('button', { name: /hero/i });

    // Open it first
    fireEvent.click(hudToggle);
    expect(hudToggle).toHaveAttribute('aria-expanded', 'true');

    // Press Escape
    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });

    // Assert it closed
    expect(hudToggle).toHaveAttribute('aria-expanded', 'false');
  });

  describe('keyboard shortcuts (#276)', () => {
    it('opens the shortcuts dialog via the HUD button', async () => {
      render(
        <ActiveGameSession
          worldId={mockWorldId}
          sessionId={mockSessionId}
          onChoiceSelected={jest.fn()}
        />
      );

      const trigger = await screen.findByRole('button', { name: /keyboard shortcuts/i });
      fireEvent.click(trigger);

      expect(await screen.findByRole('dialog', { name: /keyboard shortcuts/i })).toBeInTheDocument();
    });

    it('opens the shortcuts dialog when "?" is pressed', async () => {
      render(
        <ActiveGameSession
          worldId={mockWorldId}
          sessionId={mockSessionId}
          onChoiceSelected={jest.fn()}
        />
      );

      await screen.findByTestId('manuscript-session-shell');
      fireEvent.keyDown(document, { key: '?' });

      expect(await screen.findByRole('dialog', { name: /keyboard shortcuts/i })).toBeInTheDocument();
    });

    it('suspends ChoiceSelector\'s number-key hotkeys while the shortcuts dialog is open (review follow-up)', async () => {
      const ActiveGameSessionChoicesColumn = require('../ActiveGameSessionChoicesColumn').default;
      // Progressive disclosure ON so "j" would open the journal drawer if it
      // weren't suspended - proves the gate actually blocks something,
      // rather than "j" being a no-op for an unrelated reason.
      (isFeatureEnabled as jest.Mock).mockImplementation((flag) => flag === 'PROGRESSIVE_DISCLOSURE');

      render(
        <ActiveGameSession
          worldId={mockWorldId}
          sessionId={mockSessionId}
          onChoiceSelected={jest.fn()}
        />
      );

      await screen.findByTestId('manuscript-session-shell');

      const propsBeforeOpen = (ActiveGameSessionChoicesColumn as jest.Mock).mock.calls.slice(-1)[0][0];
      expect(propsBeforeOpen.shortcutsSuspended).toBe(false);

      fireEvent.keyDown(document, { key: '?' });
      await screen.findByRole('dialog', { name: /keyboard shortcuts/i });

      const propsWhileOpen = (ActiveGameSessionChoicesColumn as jest.Mock).mock.calls.slice(-1)[0][0];
      expect(propsWhileOpen.shortcutsSuspended).toBe(true);

      // "j" is also suspended once a modal is up, so it must not stack a
      // second overlay (the journal drawer) behind the shortcuts dialog.
      fireEvent.keyDown(document, { key: 'j' });
      expect(screen.queryByTestId('manuscript-drawer')).not.toBeInTheDocument();
    });

    it('toggles the character summary when "c" is pressed', async () => {
      (isFeatureEnabled as jest.Mock).mockReturnValue(false);

      render(
        <ActiveGameSession
          worldId={mockWorldId}
          sessionId={mockSessionId}
          onChoiceSelected={jest.fn()}
        />
      );

      const hudToggle = await screen.findByRole('button', { name: /hero/i });
      expect(hudToggle).toHaveAttribute('aria-expanded', 'false');

      fireEvent.keyDown(document, { key: 'c' });

      expect(hudToggle).toHaveAttribute('aria-expanded', 'true');
    });

    it('opens the journal drawer when "j" is pressed under progressive disclosure', async () => {
      (isFeatureEnabled as jest.Mock).mockImplementation((flag) => flag === 'PROGRESSIVE_DISCLOSURE');

      render(
        <ActiveGameSession
          worldId={mockWorldId}
          sessionId={mockSessionId}
          onChoiceSelected={jest.fn()}
        />
      );

      await screen.findByTestId('manuscript-session-shell');
      fireEvent.keyDown(document, { key: 'j' });

      const drawer = await screen.findByTestId('manuscript-drawer');
      expect(drawer).toBeInTheDocument();
    });

    // The restore target is captured per open. Without that, opening from a
    // HUD icon once leaves the ref pinned to that icon, and a later "j" open
    // yanks focus to the icon instead of back where the player was.
    it('returns focus where the player was when the drawer opened via "j"', async () => {
      (isFeatureEnabled as jest.Mock).mockImplementation((flag) => flag === 'PROGRESSIVE_DISCLOSURE');

      render(
        <ActiveGameSession
          worldId={mockWorldId}
          sessionId={mockSessionId}
          onChoiceSelected={jest.fn()}
        />
      );

      await screen.findByTestId('manuscript-session-shell');

      const hudTools = within(
        screen.getByRole('toolbar', { name: 'Session tools' })
      );

      // Open and close once from the HUD icon so the ref is populated.
      const journalIcon = hudTools.getByRole('button', { name: 'Journal' });
      fireEvent.click(journalIcon);
      await screen.findByTestId('manuscript-drawer');
      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
      await waitFor(() =>
        expect(screen.queryByTestId('manuscript-drawer')).not.toBeInTheDocument()
      );

      // Now open from somewhere else entirely via the shortcut.
      const elsewhere = hudTools.getByRole('button', { name: 'End Story' });
      elsewhere.focus();
      fireEvent.keyDown(document, { key: 'j' });
      await screen.findByTestId('manuscript-drawer');

      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
      await waitFor(() => expect(elsewhere).toHaveFocus());
    });

    it('routes to the journal page when "j" is pressed without progressive disclosure', async () => {
      const pushMock = jest.fn();
      (useRouter as jest.Mock).mockReturnValue({ push: pushMock });
      (isFeatureEnabled as jest.Mock).mockReturnValue(false);

      render(
        <ActiveGameSession
          worldId={mockWorldId}
          sessionId={mockSessionId}
          onChoiceSelected={jest.fn()}
        />
      );

      await screen.findByTestId('manuscript-session-shell');
      fireEvent.keyDown(document, { key: 'j' });

      expect(pushMock).toHaveBeenCalledWith(`/worlds/${mockWorldId}/play/journal`);
    });
  });

  it('passes isStreaming to ManuscriptDecisionBlock when generating', async () => {
    const ManuscriptDecisionBlock = require('../ManuscriptDecisionBlock').ManuscriptDecisionBlock;

    // Segments exist (so the session shell renders) but choices are still
    // generating - that is the streaming state the action rail reflects.
    (useNarrativeStore as unknown as { subscribe: jest.Mock }).subscribe = jest.fn(
      (cb: (state: unknown) => void) => {
        cb({
          segments: { 'seg-1': { id: 'seg-1', content: 'Story starts...' } },
          sessionSegments: { [mockSessionId]: ['seg-1'] },
          sessionDecisions: {},
          decisions: {},
        });
        return jest.fn();
      }
    );

    render(
      <ActiveGameSession
        worldId={mockWorldId}
        sessionId={mockSessionId}
        onChoiceSelected={jest.fn()}
      />
    );

    // Wait for initialization
    await screen.findByTestId('manuscript-session-shell');

    const lastCall = (ManuscriptDecisionBlock as jest.Mock).mock.calls.slice(-1)[0][0];
    expect(lastCall.isStreaming).toBe(true);
  });

  it('renders the scene status rail when the latest segment has participants', async () => {
    // Override narrative state with a segment that has characterIds
    const mockNarrativeStateWithChars = {
      segments: {
        'seg-1': { id: 'seg-1', content: 'Story starts...', characterIds: ['npc-1'] },
      },
      sessionSegments: { [mockSessionId]: ['seg-1'] },
      sessionDecisions: {},
      decisions: {},
      currentEnding: null,
      isGeneratingEnding: false,
      isSessionEnded: () => false,
      generateEnding: jest.fn(),
    };
    (useNarrativeStore as unknown as jest.Mock).mockImplementation((selector) =>
      selector ? selector(mockNarrativeStateWithChars) : mockNarrativeStateWithChars
    );

    render(
      <ActiveGameSession
        worldId={mockWorldId}
        sessionId={mockSessionId}
        onChoiceSelected={jest.fn()}
      />
    );

    // Scene status lives inside the <aside> rail and reflects the latest segment.
    const aside = await screen.findByRole('complementary', { name: /scene status/i });
    expect(aside).toBeInTheDocument();
    expect(aside).toHaveClass('manuscript-characters-rail');
    expect(screen.getByText('Characters Present')).toBeInTheDocument();
  });

  describe('drawer subtitles use readable labels (#1534)', () => {
    // mockSessionId ('session-1') slices to 'session-', so the old
    // `sessionId.slice(0, 8)` subtitle rendered exactly "Session session-".
    const worldWithName = createMockWorld({ id: mockWorldId, name: 'Cyberpunk Neo-Tokyo' });

    beforeEach(() => {
      (isFeatureEnabled as jest.Mock).mockImplementation(
        (flag) => flag === 'PROGRESSIVE_DISCLOSURE'
      );
    });

    // The three session-scoped drawers share one subtitle branch.
    it.each(['Journal', 'Story Summary', 'Choice History'])(
      'shows the world name instead of a truncated session ID in the %s drawer',
      async (triggerLabel) => {
        render(
          <ActiveGameSession
            worldId={mockWorldId}
            sessionId={mockSessionId}
            world={worldWithName}
            onChoiceSelected={jest.fn()}
          />
        );

        fireEvent.click(await screen.findByRole('button', { name: triggerLabel }));

        const drawer = await screen.findByTestId('manuscript-drawer');
        expect(drawer.querySelector('.manuscript-drawer-subtitle')).toHaveTextContent(
          'Cyberpunk Neo-Tokyo'
        );
        expect(within(drawer).queryByText(/Session session-/)).not.toBeInTheDocument();
      }
    );

    it('omits the subtitle entirely when no world name is available', async () => {
      render(
        <ActiveGameSession
          worldId={mockWorldId}
          sessionId={mockSessionId}
          onChoiceSelected={jest.fn()}
        />
      );

      fireEvent.click(await screen.findByRole('button', { name: 'Journal' }));

      const drawer = await screen.findByTestId('manuscript-drawer');
      expect(within(drawer).queryByText(/Session session-/)).not.toBeInTheDocument();
      expect(drawer.querySelector('.manuscript-drawer-subtitle')).toBeNull();
    });
  });

  describe('ending suggestion choices suppression (#2175)', () => {
    it('hides choices while ending offer is showing and restores them on dismiss', async () => {
      const ActiveGameSessionChoicesColumn = require('../ActiveGameSessionChoicesColumn').default;
      const { NarrativeController } = require('@/components/Narrative/NarrativeController');

      render(
        <ActiveGameSession
          worldId={mockWorldId}
          sessionId={mockSessionId}
          onChoiceSelected={jest.fn()}
        />
      );

      await screen.findByTestId('manuscript-session-shell');

      // Initially choices are not hidden
      const initialProps = (ActiveGameSessionChoicesColumn as jest.Mock).mock.calls.slice(-1)[0][0];
      expect(initialProps.hideChoices).toBe(false);
      expect(screen.queryByText('Your story could end here')).not.toBeInTheDocument();

      // Simulate narrative column suggesting an ending
      const narrativeProps = (NarrativeController as jest.Mock).mock.calls.slice(-1)[0][0];
      act(() => {
        narrativeProps.onEndingSuggested(
          'Your quest reaches a natural resting place.',
          'story-complete'
        );
      });

      // Ending banner appears
      expect(await screen.findByText('Your story could end here')).toBeInTheDocument();
      expect(screen.getByText('Your quest reaches a natural resting place.')).toBeInTheDocument();

      // Choices column now has hideChoices set to true
      const offerProps = (ActiveGameSessionChoicesColumn as jest.Mock).mock.calls.slice(-1)[0][0];
      expect(offerProps.hideChoices).toBe(true);

      // Player clicks "Continue Playing"
      fireEvent.click(screen.getByRole('button', { name: 'Continue Playing' }));

      // Ending banner is dismissed
      await waitFor(() => {
        expect(screen.queryByText('Your story could end here')).not.toBeInTheDocument();
      });

      // Choices column has hideChoices restored to false
      const dismissedProps = (ActiveGameSessionChoicesColumn as jest.Mock).mock.calls.slice(-1)[0][0];
      expect(dismissedProps.hideChoices).toBe(false);
    });
  });

  describe('fatal ending screen transitions in ActiveGameSession (#2168)', () => {
    // Note: regression coverage for useEndingDetection allowing fatal suggestions
    // after a dismissed soft offer is in useEndingDetection.fatalBypass.test.ts.
    // This test verifies ActiveGameSession UI transitions from active play to Game Over and EndingScreen.
    it('transitions to Game Over loader and ending screen on fatal ending suggestion', async () => {
      const { NarrativeController } = require('@/components/Narrative/NarrativeController');
      const mockWorld = createMockWorld({ id: mockWorldId });

      const generateEndingMock = jest.fn().mockResolvedValue(undefined);
      let isGeneratingEnding = false;
      let currentEnding: unknown = null;

      (useNarrativeStore as unknown as jest.Mock).mockImplementation((selector) => {
        const state = {
          segments: {
            'seg-1': { id: 'seg-1', content: 'Story starts...', characterIds: [] },
          },
          sessionSegments: { [mockSessionId]: ['seg-1'] },
          sessionDecisions: {},
          decisions: {},
          currentEnding,
          isGeneratingEnding,
          endingSessionId: mockSessionId,
          isSessionEnded: () => false,
          generateEnding: generateEndingMock,
          getSessionSegments: () => [],
          getSessionDecisions: () => [],
        };
        return selector ? selector(state) : state;
      });

      const { rerender } = render(
        <ActiveGameSession
          worldId={mockWorldId}
          sessionId={mockSessionId}
          world={mockWorld}
          onChoiceSelected={jest.fn()}
        />
      );

      await screen.findByTestId('manuscript-session-shell');

      // 1. First, soft ending offer is suggested
      const narrativeProps = (NarrativeController as jest.Mock).mock.calls.slice(-1)[0][0];
      act(() => {
        narrativeProps.onEndingSuggested(
          'Your quest reaches a natural resting place.',
          'story-complete'
        );
      });

      // Ending offer banner appears
      expect(await screen.findByText('Your story could end here')).toBeInTheDocument();

      // 2. Player dismisses the soft offer
      fireEvent.click(screen.getByRole('button', { name: 'Continue Playing' }));

      await waitFor(() => {
        expect(screen.queryByText('Your story could end here')).not.toBeInTheDocument();
      });

      // 3. Later, a fatal outcome occurs
      act(() => {
        narrativeProps.onEndingSuggested(
          'fatal: narrative segment marked the player as dead or incapacitated.',
          'story-complete'
        );
      });

      // generateEnding should be called with desiredTone: 'tragic'
      expect(generateEndingMock).toHaveBeenCalledTimes(1);
      expect(generateEndingMock).toHaveBeenCalledWith(
        'story-complete',
        expect.objectContaining({
          sessionId: mockSessionId,
          characterId: mockCharacterId,
          worldId: mockWorldId,
          desiredTone: 'tragic',
        })
      );

      // 4. While generating ending, Game Over loading screen is shown instead of normal play
      isGeneratingEnding = true;
      rerender(
        <ActiveGameSession
          worldId={mockWorldId}
          sessionId={mockSessionId}
          world={mockWorld}
          onChoiceSelected={jest.fn()}
        />
      );

      expect(screen.getByText('Game Over')).toBeInTheDocument();
      expect(screen.queryByTestId('manuscript-session-shell')).not.toBeInTheDocument();

      // 5. Once currentEnding is set, EndingScreen is shown
      isGeneratingEnding = false;
      currentEnding = { id: 'ending-1', sessionId: mockSessionId, worldId: mockWorldId, title: 'The Fall' };
      rerender(
        <ActiveGameSession
          worldId={mockWorldId}
          sessionId={mockSessionId}
          world={mockWorld}
          onChoiceSelected={jest.fn()}
        />
      );

      expect(screen.getByTestId('ending-screen')).toBeInTheDocument();
      expect(screen.queryByText('Game Over')).not.toBeInTheDocument();
    });
  });
});
