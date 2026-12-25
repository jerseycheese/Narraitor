import { normalizeText, NORM_NAME } from '@/lib/utils';
import type { InventoryItem } from '@/types/inventory.types';
import type { ItemLossReason, LostItemMetadata } from '@/types/narrative.types';

const LOSS_REASON_PATTERNS: Array<{ reason: ItemLossReason; pattern: RegExp }> = [
  { reason: 'consumed', pattern: /\b(drink|drank|consume|consumed|eat|ate|used up|use up|spent)\b/i },
  { reason: 'delivered', pattern: /\b(deliver|delivered|hand over|handed over|turn in|turned in|give to|gave to)\b/i },
  { reason: 'stolen', pattern: /\b(stolen|steal|stole|pickpocket|snatched)\b/i },
  { reason: 'destroyed', pattern: /\b(destroy|destroyed|shatter|shattered|break|broke|broken|ruined)\b/i },
  { reason: 'sold', pattern: /\b(sell|sold|trade|traded)\b/i },
  { reason: 'gifted', pattern: /\b(gift|gifted|presented)\b/i },
  { reason: 'sacrificed', pattern: /\b(sacrifice|sacrificed|offer|offered)\b/i },
  { reason: 'dropped', pattern: /\b(drop|dropped|discard|discarded|toss|tossed|throw|threw|throw away|abandon|abandoned|leave behind|left behind|lose|lost)\b/i },
];

const normalizeForMatch = (value: string): string =>
  normalizeText(value, NORM_NAME).toLowerCase();

const detectLossReason = (text: string): ItemLossReason | undefined => {
  for (const entry of LOSS_REASON_PATTERNS) {
    if (entry.pattern.test(text)) {
      return entry.reason;
    }
  }
  return undefined;
};

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const mentionsName = (sentence: string, name: string): boolean =>
  name.length > 1 &&
  new RegExp(`(?<![a-z0-9])${escapeRegExp(name)}(?![a-z0-9])`).test(sentence);

export const inferItemsLostFromNarrative = (
  content: string,
  inventory: InventoryItem[]
): LostItemMetadata[] => {
  if (!content || inventory.length === 0) {
    return [];
  }

  // A loss word only counts for items named in the same sentence, so an
  // unrelated "broke" or "offered" elsewhere in the passage cannot remove them.
  const sentences = content
    .split(/(?<=[.!?]["'”’)\]]*)\s+|\n+/)
    .map(normalizeForMatch)
    .filter(Boolean);

  const losses = new Map<string, LostItemMetadata>();

  for (const sentence of sentences) {
    const reason = detectLossReason(sentence);
    if (!reason) {
      continue;
    }

    for (const item of inventory) {
      if (losses.has(item.id) || !mentionsName(sentence, normalizeForMatch(item.name))) {
        continue;
      }
      losses.set(item.id, {
        name: item.name,
        quantity: item.stackable ? 1 : item.quantity ?? 1,
        lossReason: reason,
      });
    }
  }

  return [...losses.values()];
};
