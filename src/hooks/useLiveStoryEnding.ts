import { useCharacterStore } from '@/state/characterStore';
import { useNarrativeStore } from '@/state/narrativeStore';
import { useSessionStore } from '@/state/sessionStore';

/**
 * The ending a world's play screen should show, if any.
 *
 * `currentEnding` holds one story's ending for the whole app, and it can arrive
 * after the player has moved to another story. It has to belong to this world
 * and to the live session. With no live session (before one starts, or while one
 * is being closed) it has to belong to the current character.
 */
export const useLiveStoryEnding = (worldId: string) => {
  const liveSessionId = useSessionStore((state) => state.id);
  const currentCharacterId = useCharacterStore(
    (state) => state.currentCharacterId
  );
  const currentEnding = useNarrativeStore((state) => state.currentEnding);

  if (!currentEnding || currentEnding.worldId !== worldId) return null;

  const isThisStory = liveSessionId
    ? currentEnding.sessionId === liveSessionId
    : currentEnding.characterId === currentCharacterId;

  return isThisStory ? currentEnding : null;
};
