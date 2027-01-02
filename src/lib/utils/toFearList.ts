/**
 * Reduce a list of fears to plain text. A model can answer with objects such as
 * `{ fear, reason }`, which cannot be rendered. The `fear` text is kept and
 * anything without text is dropped.
 */
export function toFearList(fears: unknown): string[] {
  if (!Array.isArray(fears)) return [];

  return fears
    .map((item) => (typeof item === 'string' ? item : item?.fear))
    .filter(
      (text): text is string => typeof text === 'string' && text.trim() !== ''
    );
}
