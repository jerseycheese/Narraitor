import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { useLiveStoryEnding } from '../useLiveStoryEnding';
import { useCharacterStore } from '@/state/characterStore';
import { useNarrativeStore } from '@/state/narrativeStore';
import { useSessionStore } from '@/state/sessionStore';
import type { StoryEnding } from '@/types/narrative.types';

const ending = {
  id: 'ending-1',
  sessionId: 'session-a',
  worldId: 'world-1',
  characterId: 'char-a',
} as StoryEnding;

const Probe = ({ worldId = 'world-1' }: { worldId?: string }) => (
  <p>{useLiveStoryEnding(worldId)?.id ?? 'no ending'}</p>
);

describe('useLiveStoryEnding', () => {
  beforeEach(() => {
    useNarrativeStore.setState({ currentEnding: ending });
    useCharacterStore.setState({ currentCharacterId: 'char-a' });
  });

  afterEach(() => {
    act(() => {
      useSessionStore.setState({ id: null });
      useNarrativeStore.setState({ currentEnding: null });
    });
  });

  test('keeps one story ending off another story screen', () => {
    useSessionStore.setState({ id: 'session-b' });
    render(<Probe />);

    expect(screen.getByText('no ending')).toBeInTheDocument();

    // A block body: persisted setState returns a promise, which act would await.
    act(() => {
      useSessionStore.setState({ id: 'session-a' });
    });

    expect(screen.getByText('ending-1')).toBeInTheDocument();
  });

  test('keeps the ending off another world, even while its session is live', () => {
    useSessionStore.setState({ id: 'session-a' });
    render(<Probe worldId="world-2" />);

    expect(screen.getByText('no ending')).toBeInTheDocument();
  });

  test('keeps the ending up for its own story while the session is closed', () => {
    render(<Probe />);

    expect(screen.getByText('ending-1')).toBeInTheDocument();
  });

  test('keeps the ending off another character before their session starts', () => {
    useCharacterStore.setState({ currentCharacterId: 'char-b' });
    render(<Probe />);

    expect(screen.getByText('no ending')).toBeInTheDocument();
  });
});
