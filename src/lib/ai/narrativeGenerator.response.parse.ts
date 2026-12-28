import { safeTrim } from '@/lib/utils';
import { isFeatureEnabled } from '@/lib/featureFlags';
import { isValidCategory } from '@/lib/inventory/categories';
import type { InventoryAcquisitionMethod } from '@/types/inventory.types';
import type { GeneratedCharacterMetadata, LostItemMetadata } from '@/types/narrative.types';
import type { ParsedNarrativeResponse, NarrativeExtractedMetadata } from './narrativeGenerator.response.types';
import { validateMood, validateLossReason, validateItemQuantity } from './narrativeGenerator.response.helpers';
import { stripMarkdownFences, extractJsonObject } from './parseJSON';

/**
 * A passage salvaged from a cut-off response is at minimum a full sentence, so
 * anything shorter is the fragment the response stopped in the middle of.
 */
const MIN_RECOVERED_PASSAGE_LENGTH = 20;

const VALID_SEGMENT_TYPES = [
  'scene',
  'dialogue',
  'action',
  'transition',
  'ending',
];

/**
 * Recognises what's left when a response never carried a usable content field -
 * a bare brace, an unclosed object, a fragment cut off mid-sentence. Only
 * applied to text recovered without a closing quote to stop at; a field the
 * model actually finished is taken at its word however short it is.
 */
const isJsonDebris = (text: string): boolean => {
  const trimmed = text.trim();
  return (
    trimmed.startsWith('{') ||
    trimmed.startsWith('[') ||
    !/\w/.test(trimmed) ||
    trimmed.length < MIN_RECOVERED_PASSAGE_LENGTH
  );
};

/**
 * The shape a response takes when it answers with the schema's keys but not its
 * JSON: dotted metadata paths and an unquoted content key. The quoted-key
 * extraction below cannot see it, so without this the whole dump ships as prose.
 */
const FLATTENED_FIELD_PATTERN =
  /(?:^|\s)(?:metadata\.\w+\s*[:=]|content\s*[:=]\s*")/;

const SCHEMA_KEY_BOUNDARY_PATTERN =
  /^\s*,\s*["']?(?:type|metadata)(?:["']|\.\w+)?\s*[:=]/i;

export const TYPE_FIELD_PATTERN =
  /(?:^|[\s,])["']?type["']?\s*[:=]\s*["']?(\w+)["']?/i;

/**
 * Unescapes JSON string literals extracted from model responses.
 * Uses a sentinel for escaped backslashes so that an escaped backslash
 * before 'n' (\\n) decodes as a literal backslash followed by 'n',
 * rather than getting corrupted into a newline character.
 */
export function unescapeJsonString(raw: string): string {
  return raw
    .replace(/\\\\/g, '\0')
    .replace(/\\"/g, '"')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\0/g, '\\');
}

const findContentClosingQuoteIndex = (text: string): number => {
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '"') {
      let backslashes = 0;
      for (let j = i - 1; j >= 0 && text[j] === '\\'; j--) {
        backslashes++;
      }
      if (
        backslashes % 2 === 0 &&
        SCHEMA_KEY_BOUNDARY_PATTERN.test(text.slice(i + 1))
      ) {
        return i;
      }
    }
  }
  return text.lastIndexOf('"');
};

const extractFlattenedFields = (
  raw: string
): { content: string; type?: string } | null => {
  if (!FLATTENED_FIELD_PATTERN.test(raw)) return null;

  const contentMatch = raw.match(/(?:^|[\s,])["']?content["']?\s*[:=]\s*"/i);
  if (!contentMatch) return null;

  const afterMarker = raw.slice(contentMatch.index! + contentMatch[0].length);
  const closingQuoteIndex = findContentClosingQuoteIndex(afterMarker);
  if (closingQuoteIndex === -1) return null;

  const rawContent = afterMarker.slice(0, closingQuoteIndex);
  if (isJsonDebris(rawContent)) return null;

  const content = unescapeJsonString(rawContent);

  const trailing = afterMarker.slice(closingQuoteIndex + 1);
  const typeMatch = trailing.match(TYPE_FIELD_PATTERN);
  const rawType = typeMatch ? typeMatch[1].toLowerCase() : undefined;
  const type =
    rawType && VALID_SEGMENT_TYPES.includes(rawType) ? rawType : undefined;

  return { content, type };
};

export const parseNarrativeResponse = (
  response: { content?: string },
  segmentType: string,
  currentSceneNpcIds: readonly string[] = []
): ParsedNarrativeResponse => {
  let actualContent = response.content || '';
  let extractedMetadata: NarrativeExtractedMetadata = {};
  let contentFromClosedField = false;

  const looksLikeJson =
    actualContent.includes('```json') ||
    actualContent.startsWith('{') ||
    actualContent.includes('"content":');

  if (looksLikeJson) {
    try {
      const stripped = stripMarkdownFences(actualContent);
      const jsonStr = extractJsonObject(stripped);

      if (jsonStr === null) {
        // No complete object. If an opening brace is present the response was
        // truncated mid-object: recover the content field. Otherwise there's
        // no JSON at all.
        if (stripped.indexOf('{') !== -1) {
          const contentMatch = stripped.match(
            /"content"\s*:\s*"([\s\S]*?)(?:",|\s*$)/
          );
          if (contentMatch && contentMatch[1]) {
            actualContent = unescapeJsonString(contentMatch[1]);
            // Same regex serves both endings, so the terminator is what says
            // whether the field closed or the response simply ran out.
            contentFromClosedField = contentMatch[0].endsWith('",');
          } else {
            throw new Error('Incomplete JSON without extractable content');
          }
        } else {
          throw new Error('No JSON structure found');
        }
      } else {
        const parsed = JSON.parse(jsonStr);
        const knownSceneNpcIds = new Set<string>(currentSceneNpcIds);
        for (const id of Array.isArray(parsed?.metadata?.characterIds) ? parsed.metadata.characterIds : []) {
          if (typeof id === 'string') knownSceneNpcIds.add(id);
        }
        for (const character of Array.isArray(parsed?.metadata?.characters) ? parsed.metadata.characters : []) {
          if (typeof character?.id === 'string') knownSceneNpcIds.add(character.id);
        }
        if (parsed.content) {
          actualContent = parsed.content;
          contentFromClosedField = true;
        }
        if (parsed.type && VALID_SEGMENT_TYPES.includes(parsed.type)) {
          segmentType = parsed.type;
        }
        if (parsed.metadata) {
          extractedMetadata = {
            location: parsed?.metadata?.location,
            mood: validateMood(parsed?.metadata?.mood),
            tags: Array.isArray(parsed?.metadata?.tags)
              ? parsed?.metadata?.tags
              : [],
            characterIds: Array.isArray(parsed?.metadata?.characterIds)
              ? parsed?.metadata?.characterIds
              : [],
            ...(isFeatureEnabled('SCENE_STATE') ? {
              ...(typeof parsed.metadata.sceneBeat?.id === 'string' &&
              typeof parsed.metadata.sceneBeat?.text === 'string' &&
              safeTrim(parsed.metadata.sceneBeat.id) && safeTrim(parsed.metadata.sceneBeat.text)
                ? { sceneBeat: {
                    id: safeTrim(parsed.metadata.sceneBeat.id),
                    text: safeTrim(parsed.metadata.sceneBeat.text),
                  } }
                : {}),
              sceneEntries: Array.isArray(parsed.metadata.sceneEntries)
                ? parsed.metadata.sceneEntries.filter((id: unknown): id is string => typeof id === 'string' && knownSceneNpcIds.has(id))
                : [],
              sceneExits: Array.isArray(parsed.metadata.sceneExits)
                ? parsed.metadata.sceneExits.filter((id: unknown): id is string => typeof id === 'string' && knownSceneNpcIds.has(id))
                : [],
              ...(typeof parsed.metadata.sceneTransition?.to === 'string' &&
              safeTrim(parsed.metadata.sceneTransition.to)
                ? { sceneTransition: { to: safeTrim(parsed.metadata.sceneTransition.to) } }
                : {}),
            } : {}),
            speakerId:
              typeof parsed?.metadata?.speakerId === 'string'
                ? parsed?.metadata?.speakerId
                : undefined,
            itemsAcquired: Array.isArray(parsed?.metadata?.itemsAcquired)
              ? parsed?.metadata?.itemsAcquired.map((item: unknown) => {
                  const rawItem = item as {
                    name: string;
                    description?: string;
                    quantity?: unknown;
                    acquisitionMethod?: string;
                    categoryHint?: string;
                  };
                  return {
                    name: rawItem.name,
                    description: rawItem.description,
                    quantity: validateItemQuantity(rawItem.quantity),
                    acquisitionMethod:
                      rawItem.acquisitionMethod as InventoryAcquisitionMethod,
                    categoryHint:
                      typeof rawItem.categoryHint === 'string' &&
                      isValidCategory(rawItem.categoryHint)
                        ? rawItem.categoryHint
                        : undefined,
                  };
                })
              : undefined,
            itemsLost: Array.isArray(parsed?.metadata?.itemsLost || parsed?.itemsLost)
              ? (parsed?.metadata?.itemsLost || parsed?.itemsLost)
                  .map((item: unknown) => {
                    const rawItem = item as {
                      name: string;
                      itemId?: string;
                      quantity?: unknown;
                      lossReason?: string;
                      lossContext?: string;
                    };
                    return {
                      name: rawItem.name,
                      itemId: rawItem.itemId,
                      quantity: validateItemQuantity(rawItem.quantity),
                      lossReason: validateLossReason(rawItem.lossReason),
                      lossContext: rawItem.lossContext,
                    } as LostItemMetadata;
                  })
                  .filter((item: LostItemMetadata) => Boolean(item.name))
              : undefined,
            characters: Array.isArray(parsed?.metadata?.characters)
              ? parsed.metadata.characters
                  .map((character: unknown) => {
                    const raw = character as {
                      id?: string;
                      name?: string;
                      description?: string;
                      role?: string;
                      avatarPrompt?: string;
                      avatarUrl?: string;
                    };
                    const id = raw?.id ? safeTrim(String(raw.id)) : '';
                    const name = raw?.name ? safeTrim(String(raw.name)) : '';
                    if (!id || !name) {
                      return null;
                    }
                    return {
                      id,
                      name,
                      description: raw?.description
                        ? safeTrim(String(raw.description))
                        : undefined,
                      role: raw?.role
                        ? safeTrim(String(raw.role))
                        : undefined,
                      avatarPrompt: raw?.avatarPrompt
                        ? safeTrim(String(raw.avatarPrompt))
                        : undefined,
                      avatarUrl: raw?.avatarUrl
                        ? safeTrim(String(raw.avatarUrl))
                        : undefined,
                    } as GeneratedCharacterMetadata;
                  })
                  .filter(
                    (
                      value: GeneratedCharacterMetadata | null | undefined
                    ): value is GeneratedCharacterMetadata => Boolean(value)
                  )
              : undefined,
            majorEvent:
              typeof parsed?.metadata?.majorEvent === 'string'
                ? safeTrim(String(parsed.metadata.majorEvent)).slice(0, 180)
                : undefined,
          };
        }
      }
    } catch {
      try {
        const rawResponse = stripMarkdownFences(actualContent);
        const contentStartMatch = rawResponse.match(
          /"content"\s*:\s*"([\s\S]+?)"\s*,\s*"/
        );
        if (contentStartMatch && contentStartMatch[1]) {
          actualContent = unescapeJsonString(contentStartMatch[1]);
          contentFromClosedField = true;
        } else {
          const contentMarkerMatch = rawResponse.match(/"content"\s*:\s*"/);
          if (contentMarkerMatch && contentMarkerMatch.index !== undefined) {
            const afterMarker = rawResponse.slice(
              contentMarkerMatch.index + contentMarkerMatch[0].length
            );
            const closingQuoteIndex = findContentClosingQuoteIndex(afterMarker);
            if (closingQuoteIndex !== -1) {
              actualContent = unescapeJsonString(
                afterMarker.slice(0, closingQuoteIndex)
              );
              contentFromClosedField = true;
            }
          } else {
            const finalContentMatch = rawResponse.match(
              /"content"\s*:\s*"([\s\S]+?)"\s*,\s*"(?:type|metadata)/
            );
            if (finalContentMatch && finalContentMatch[1]) {
              actualContent = unescapeJsonString(finalContentMatch[1]);
              contentFromClosedField = true;
            }
          }
        }

        const typeMatch = rawResponse.match(TYPE_FIELD_PATTERN);
        const rawType = typeMatch ? typeMatch[1].toLowerCase() : undefined;
        if (rawType && VALID_SEGMENT_TYPES.includes(rawType)) {
          segmentType = rawType;
        }

        const locationMatch = rawResponse.match(
          /"location"\s*:\s*"((?:[^"\\]|\\.)*)"/
        );
        if (locationMatch && locationMatch[1]) {
          extractedMetadata.location = locationMatch[1].replace(/\\"/g, '"');
        }

        const speakerMatch = rawResponse.match(
          /"speakerId"\s*:\s*"((?:[^"\\]|\\.)*)"/
        );
        if (speakerMatch && speakerMatch[1]) {
          extractedMetadata.speakerId = speakerMatch[1].replace(/\\"/g, '"');
        }

        const moodMatch = rawResponse.match(
          /"mood"\s*:\s*"((?:[^"\\]|\\.)*)"/
        );
        if (moodMatch && moodMatch[1]) {
          extractedMetadata.mood = validateMood(moodMatch[1]);
        }
      } catch {
        // Fallback extraction failed - use default content
      }
    }
  }

  // The flattened reader runs after the JSON path rather than ahead of it.
  // Prose carries the flattened shape's marker often enough - a character
  // reading a config file, a screen quoted inside the scene - that going first
  // would cut a malformed object's passage at its own prose and ship the
  // object's tail with it. Running second still catches a dotted-key dump the
  // JSON recovery could not read, fenced or braced.
  if (!contentFromClosedField) {
    const flattened = extractFlattenedFields(actualContent);
    if (flattened) {
      actualContent = flattened.content;
      contentFromClosedField = true;
      if (flattened.type) segmentType = flattened.type;
    }
  }

  // When no path found a closed content field the raw text is still sitting
  // there. Failing here hands the turn to the existing retry and
  // fallback-segment handling instead of shipping a one-character passage.
  if (looksLikeJson && !contentFromClosedField && isJsonDebris(actualContent)) {
    throw new Error('Service error: malformed API response');
  }

  return {
    actualContent,
    extractedMetadata,
    segmentType,
  };
};
