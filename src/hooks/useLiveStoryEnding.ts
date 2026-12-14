import { useNarrativeStore } from '@/state/narrativeStore';
import { useSessionStore } from '@/state/sessionStore';

/**
 * The ending the play screen should show, if any.
 *
 * `currentEnding` holds one story's ending for the whole app, and it can arrive
 * after the player has moved to another story. It is hidden while a different
 * session is live. With no live session (one is being closed) it stays up.
 */
export const useLiveStoryEnding = () => {
  const liveSessionId = useSessionStore((state) => state.id);
  const currentEnding = useNarrativeStore((state) => state.currentEnding);

  return liveSessionId && currentEnding?.sessionId !== liveSessionId
    ? null
    : currentEnding;
};
