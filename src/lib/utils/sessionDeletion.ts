/**
 * Which stories were deleted while the app was open. Apart from sessionCleanup
 * so that a store can check without importing every store.
 */

const deletionCounts = new Map<string, number>();

export function markSessionDeleted(sessionId: string): void {
  deletionCounts.set(sessionId, (deletionCounts.get(sessionId) ?? 0) + 1);
}

/**
 * Tells a running turn whether its story was deleted after this call. A turn
 * outlives the play screen, so it can finish after the player removed the story.
 * Held in memory: a reload ends the request too.
 *
 * @param sessionId - The session the turn writes to
 * @returns A check that is true once the session has been cleaned up
 */
export function watchForSessionDeletion(sessionId: string): () => boolean {
  const before = deletionCounts.get(sessionId);
  return () => deletionCounts.get(sessionId) !== before;
}
