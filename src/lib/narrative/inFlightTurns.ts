import type { EntityID } from '@/types/common.types';

const inFlight = new Map<EntityID, Promise<void>>();

/**
 * Records a turn as running until it settles. A turn outlives the play screen
 * that started it, so this lives in memory outside any component. A reload ends
 * the request and empties it together.
 */
export function trackTurn<T>(sessionId: EntityID, turn: Promise<T>): Promise<T> {
  const ignore = () => {};
  const settled: Promise<void> = turn.then(ignore, ignore).then(() => {
    if (inFlight.get(sessionId) === settled) inFlight.delete(sessionId);
  });
  inFlight.set(sessionId, settled);
  return turn;
}

/** Resolves when the session's running turn settles; undefined when none is running. */
export const getInFlightTurn = (sessionId: EntityID): Promise<void> | undefined =>
  inFlight.get(sessionId);
