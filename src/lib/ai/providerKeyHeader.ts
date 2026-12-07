/**
 * Header carrying a player's bring-your-own API key from the browser to our own
 * API routes. The key is sent per request, used server-side for that one call,
 * and never logged or persisted. Shared by the client (request side) and the
 * server (resolution side) so the name can't drift.
 */
export const PROVIDER_API_KEY_HEADER = 'x-provider-api-key';

/**
 * Header carrying the model the player picked in their provider configuration.
 * It rides alongside the key rather than in each route's body so the routes'
 * request schemas stay about the generation, not about provider plumbing.
 */
export const PROVIDER_MODEL_HEADER = 'x-provider-model';

/**
 * Header carrying which kind of provider the key belongs to (see ProviderType).
 * Without it the server can only assume Gemini, which is how a key meant for
 * another service would end up being sent to Google.
 */
export const PROVIDER_TYPE_HEADER = 'x-provider-type';

/**
 * Header carrying the provider's chat-completions URL. Only meaningful for
 * OpenAI-compatible providers, which disagree on the path (`/v1/chat/completions`,
 * `/chat/completions`, or something custom) — so the full URL comes from the
 * player's configuration rather than being assembled server-side.
 *
 * SECURITY: this is an attacker-reachable URL that the *server* dereferences.
 * It is honoured only when the same request carries the caller's own key, and
 * only after passing the endpoint guard.
 */
export const PROVIDER_ENDPOINT_HEADER = 'x-provider-endpoint';

/**
 * Headers carrying the player's advanced generation-parameter overrides (see
 * AdvancedSettings in types/provider.types.ts). Sent only when the
 * corresponding field is actually set — an absent header means "use this call
 * site's own default", never "use zero".
 */
export const PROVIDER_TEMPERATURE_HEADER = 'x-provider-temperature';
export const PROVIDER_TOP_P_HEADER = 'x-provider-top-p';
export const PROVIDER_MAX_TOKENS_HEADER = 'x-provider-max-tokens';
export const PROVIDER_CUSTOM_SAFETY_PROMPT_HEADER = 'x-provider-custom-safety-prompt';
export const PROVIDER_CUSTOM_SYSTEM_PROMPT_HEADER = 'x-provider-custom-system-prompt';

/**
 * The two prompt headers carry text the player typed, and a header value can't
 * hold line breaks or characters outside Latin-1: the browser throws and the
 * request is never sent. Printable ASCII stays as typed to keep headers small.
 */
export function encodePromptHeader(prompt: string): string {
  return prompt.replace(/[^\x20-\x24\x26-\x7e]+/g, encodeURIComponent);
}

export function decodePromptHeader(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Stand-in key for a provider the player runs themselves, where there is nobody
 * to authenticate against. Ollama is the case this exists for: it accepts any
 * bearer token and ignores it.
 *
 * The placeholder is load-bearing, not cosmetic. resolveApiKey reads a *missing*
 * key header as "use the server's own env key", which would route the turn to
 * Gemini and hand a stranger our key. Sending something keeps that control
 * exactly as it is, so a keyless provider costs no widening of the one rule
 * standing between our routes and an open request forwarder.
 */
export const KEYLESS_PROVIDER_KEY = 'no-key-required';
