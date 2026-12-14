import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { useLiveStoryEnding } from '../useLiveStoryEnding';
import { useNarrativeStore } from '@/state/narrativeStore';
import { useSessionStore } from '@/state/sessionStore';
import type { StoryEnding } from '@/types/narrative.types';

const Probe = () => <p>{useLiveStoryEnding()?.id ?? 'no ending'}</p>;

describe('useLiveStoryEnding', () => {
  afterEach(() => {
    act(() => {
      useSessionStore.setState({ id: null });
      useNarrativeStore.setState({ currentEnding: null });
    });
  });

  test('keeps one story ending off another story screen', () => {
    useSessionStore.setState({ id: 'session-b' });
    useNarrativeStore.setState({
      currentEnding: { id: 'ending-1', sessionId: 'session-a' } as StoryEnding,
    });
    render(<Probe />);

    expect(screen.getByText('no ending')).toBeInTheDocument();

    // A block body: persisted setState returns a promise, which act would await.
    act(() => {
      useSessionStore.setState({ id: 'session-a' });
    });

    expect(screen.getByText('ending-1')).toBeInTheDocument();
  });

  test('keeps the ending up while its session is being closed', () => {
    useNarrativeStore.setState({
      currentEnding: { id: 'ending-1', sessionId: 'session-a' } as StoryEnding,
    });
    render(<Probe />);

    expect(screen.getByText('ending-1')).toBeInTheDocument();
  });
});
