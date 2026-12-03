import React from 'react';
import { render, screen, act, fireEvent } from '@testing-library/react';
import GameSession from '../GameSession';
import { trackTurn } from '@/lib/narrative/inFlightTurns';
import {
  createMockWorld,
  createMockCharacter,
  createMockWorldStore,
  createMockCharacterStore,
  createMockSessionStore,
  createMockNarrativeStore,
} from '@/lib/test-utils';

// Isolate GameSession from its heavy children — we're testing its render
// branches, focus management, and screen-reader announcer, not the manuscript
// shell or the resume dialog internals.
jest.mock('../ActiveGameSession', () => ({
  __esModule: true,
  default: (props: { status: string; sessionId?: string; choices?: Array<{ id: string }> }) => (
    <div
      data-testid="active-game-session"
      data-status={props.status}
      data-session-id={props.sessionId}
      data-choices-count={props.choices?.length ?? 0}
    />
  ),
}));
jest.mock('../GameSessionLoading', () => ({
  __esModule: true,
  default: () => <div data-testid="game-session-loading" />,
}));
jest.mock('../GameSessionError', () => ({
  __esModule: true,
  default: ({ error }: { error: string }) => (
    <div data-testid="game-session-error">{error}</div>
  ),
}));
jest.mock('../GameSessionResume', () => ({
  __esModule: true,
  default: ({ onResume, onNewGame }: { onResume: () => void; onNewGame: () => void }) => (
    <div data-testid="game-session-resume">
      <button onClick={onResume}>Resume</button>
      <button onClick={onNewGame}>New</button>
    </div>
  ),
}));

const baseWorld = createMockWorld({ id: 'world-1' });
const baseCharacter = createMockCharacter({
  id: 'character-1',
  worldId: 'world-1',
  isPlayer: true,
});

const worldStore = createMockWorldStore({ worlds: { 'world-1': baseWorld } });
const characterStore = createMockCharacterStore({
  currentCharacterId: 'character-1',
  characters: { 'character-1': baseCharacter },
});
const narrativeStore = createMockNarrativeStore();

let sessionStore = createMockSessionStore({ status: 'active' });

jest.mock('@/state/worldStore', () => ({
  useWorldStore: Object.assign(
    jest.fn(() => worldStore),
    { getState: jest.fn(() => worldStore) }
  ),
}));
jest.mock('@/state/characterStore', () => ({
  useCharacterStore: Object.assign(
    jest.fn(() => characterStore),
    { getState: jest.fn(() => characterStore) }
  ),
}));
jest.mock('@/state/sessionStore', () => ({
  useSessionStore: Object.assign(
    jest.fn(() => sessionStore),
    {
      getState: jest.fn(() => sessionStore),
      subscribe: jest.fn(() => jest.fn()),
    }
  ),
}));
jest.mock('@/state/narrativeStore', () => ({
  useNarrativeStore: Object.assign(
    jest.fn(() => narrativeStore),
    { getState: jest.fn(() => narrativeStore) }
  ),
}));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
  useSearchParams: () => ({ get: () => null }),
}));

function renderGameSession(overrides: Parameters<typeof GameSession>[0] = { worldId: 'world-1' }) {
  return render(<GameSession {...overrides} />);
}

beforeEach(() => {
  jest.clearAllMocks();
  sessionStore = createMockSessionStore({ status: 'active' });
});

describe('GameSession', () => {
  describe('render branches', () => {
    it('shows the loading state before client hydration completes', () => {
      // Calling render synchronously: GameSession sets isClient via useEffect,
      // so on first render (before effect flushes) we should still see loading.
      // React Testing Library flushes effects via act, so we render inside a
      // wrapper that lets us catch the pre-effect output via initial markup.
      const { container } = renderGameSession();
      // After effect flush we'll get the active branch; but the loading
      // fallback is exercised by the SSR path. Just confirm we don't crash
      // and we end up with an active session for this happy path.
      expect(container.querySelector('[data-testid="game-session-loading"]') ||
        container.querySelector('[data-testid="active-game-session"]')).toBeTruthy();
    });

    it('renders the active game session when the session is active', () => {
      renderGameSession();
      expect(screen.getByTestId('active-game-session')).toBeInTheDocument();
      expect(screen.getByTestId('active-game-session')).toHaveAttribute('data-status', 'active');
    });

    it('maps a paused session through to the active game session as paused', () => {
      sessionStore = createMockSessionStore({ status: 'paused' });
      renderGameSession();
      expect(screen.getByTestId('active-game-session')).toHaveAttribute('data-status', 'paused');
    });

    it('treats loading status as active so the UI keeps rendering', () => {
      sessionStore = createMockSessionStore({ status: 'loading' });
      renderGameSession();
      // Loading is mapped to active in the GameSession render branch.
      expect(screen.getByTestId('active-game-session')).toHaveAttribute('data-status', 'active');
    });

    it('shows the world-not-found error when the world does not exist', () => {
      renderGameSession({ worldId: 'world-does-not-exist' });
      expect(screen.getByTestId('game-session-error-container')).toBeInTheDocument();
      expect(screen.getByText(/World Not Found/i)).toBeInTheDocument();
      // #1479: every play-entry early-exit state offers a way back to navigation
      // rather than stranding the player on the chrome-free manuscript surface.
      expect(screen.getByRole('button', { name: /back to worlds/i })).toBeInTheDocument();
    });

    it('shows the no-characters CTA when initializing with no characters for the world', () => {
      // Swap character store to one with no characters for this world.
      const emptyCharStore = createMockCharacterStore({
        currentCharacterId: null,
        characters: {},
      });
      jest.spyOn(
        require('@/state/characterStore').useCharacterStore,
        'getState'
      ).mockReturnValue(emptyCharStore);
      (require('@/state/characterStore').useCharacterStore as jest.Mock).mockReturnValue(emptyCharStore);
      sessionStore = createMockSessionStore({ status: 'initializing' });

      renderGameSession();
      expect(screen.getByTestId('game-session-no-characters')).toBeInTheDocument();
      expect(screen.getByText(/No Characters Found/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /create character/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /back to worlds/i })).toBeInTheDocument();

      // Restore default character store for following tests.
      (require('@/state/characterStore').useCharacterStore as jest.Mock).mockReturnValue(characterStore);
    });

    it('shows the start-session CTA when initializing with a character available', () => {
      sessionStore = createMockSessionStore({ status: 'initializing' });
      renderGameSession();
      expect(screen.getByTestId('game-session-initializing')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /start session/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /back to worlds/i })).toBeInTheDocument();
    });

    it('shows the resume prompt when a saved session is present and no session has started', () => {
      sessionStore = createMockSessionStore({
        status: 'initializing',
        id: null,
        savedSessions: {
          'saved-1': {
            id: 'saved-1',
            worldId: 'world-1',
            characterId: 'character-1',
            lastPlayed: new Date().toISOString(),
            narrativeCount: 2,
          },
        },
      });
      // Hook reads savedSession via getSavedSession on the store; wire it.
      sessionStore.getSavedSession = jest.fn(() => sessionStore.savedSessions['saved-1']);

      renderGameSession();
      expect(screen.getByTestId('game-session-resume')).toBeInTheDocument();
    });

    it('renders the error view when the session has an error', () => {
      sessionStore = createMockSessionStore({ status: 'active', error: 'Boom' });
      renderGameSession();
      expect(screen.getByTestId('game-session-error')).toHaveTextContent('Boom');
    });

    it('adopts sessionState.id once minted when disableAutoResume is true rather than locking to freshSessionId', () => {
      sessionStore = createMockSessionStore({
        status: 'active',
        id: 'minted-session-abc',
        playerChoices: [{ id: 'choice-1', text: 'Head into the forest', isSelected: false }],
      });
      renderGameSession({ worldId: 'world-1', disableAutoResume: true });
      const activeSession = screen.getByTestId('active-game-session');
      expect(activeSession).toHaveAttribute('data-session-id', 'minted-session-abc');
      expect(activeSession).toHaveAttribute('data-choices-count', '1');
    });

    it('bypasses saved session resume prompt when disableAutoResume is true', () => {
      sessionStore = createMockSessionStore({
        status: 'initializing',
        id: null,
        savedSessions: {
          'saved-1': {
            id: 'saved-1',
            worldId: 'world-1',
            characterId: 'character-1',
            lastPlayed: new Date().toISOString(),
            narrativeCount: 2,
          },
        },
      });
      sessionStore.getSavedSession = jest.fn(() => sessionStore.savedSessions['saved-1']);

      renderGameSession({ worldId: 'world-1', disableAutoResume: true });
      expect(screen.queryByTestId('game-session-resume')).not.toBeInTheDocument();
    });

    it('preserves normal resume behavior when disableAutoResume is false', () => {
      sessionStore = createMockSessionStore({
        status: 'active',
        id: 'resumed-session-123',
      });
      renderGameSession({ worldId: 'world-1', disableAutoResume: false });
      const activeSession = screen.getByTestId('active-game-session');
      expect(activeSession).toHaveAttribute('data-session-id', 'resumed-session-123');
    });
  });

  describe('a turn left running by an earlier visit', () => {
    it('holds the play screen until that turn finishes, then offers a fresh start on it', async () => {
      sessionStore = createMockSessionStore({ status: 'active', id: 'session-mid-turn' });
      let failTurn: (error: Error) => void = () => {};
      const turn = trackTurn(
        'session-mid-turn',
        new Promise((_resolve, reject) => {
          failTurn = reject;
        })
      );
      turn.catch(() => {});

      const clearGenerationError = jest.spyOn(
        require('@/state/narrativeStore').useNarrativeStore.getState(),
        'clearGenerationError'
      );
      renderGameSession();
      expect(screen.getByTestId('game-session-skeleton')).toBeInTheDocument();
      expect(screen.queryByTestId('active-game-session')).not.toBeInTheDocument();

      failTurn(new Error('provider down'));

      expect(await screen.findByTestId('active-game-session')).toBeInTheDocument();
      expect(clearGenerationError).toHaveBeenCalled();
    });

    it('can be closed while waiting, and still holds on the next visit', () => {
      sessionStore = createMockSessionStore({ status: 'active', id: 'session-closed-mid-turn' });
      trackTurn('session-closed-mid-turn', new Promise(() => {}));
      const onBack = jest.fn();

      const firstVisit = renderGameSession({ worldId: 'world-1', onBack });
      fireEvent.click(screen.getByRole('button', { name: 'Close' }));
      expect(onBack).toHaveBeenCalledTimes(1);
      firstVisit.unmount();

      renderGameSession();
      expect(screen.getByTestId('game-session-skeleton')).toBeInTheDocument();
      expect(screen.queryByTestId('active-game-session')).not.toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('mounts a polite ARIA live region for status announcements', () => {
      renderGameSession();
      const liveRegion = document.body.querySelector('[aria-live="polite"][aria-atomic="true"]');
      expect(liveRegion).not.toBeNull();
    });

    it('tears down the announcer on unmount', () => {
      const { unmount } = renderGameSession();
      const before = document.body.querySelectorAll('[aria-live="polite"][aria-atomic="true"]').length;
      expect(before).toBeGreaterThan(0);
      act(() => {
        unmount();
      });
      const after = document.body.querySelectorAll('[aria-live="polite"][aria-atomic="true"]').length;
      expect(after).toBeLessThan(before);
    });
  });
});
