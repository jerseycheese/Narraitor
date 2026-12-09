/**
 * @jest-environment node
 */

/**
 * Real client functions talking to real route handlers. The player's provider
 * lives in the real providerStore, the real aiFetch turns it into headers, and
 * the route reads those headers back through resolveProvider. Only the provider
 * at the far end is a stub, so a header, payload, or size mismatch between the
 * two sides fails here even when each side's own tests pass.
 */

// Reversible stand-in: real encryption needs browser key storage.
jest.mock('@/lib/storage/encryption', () => ({
  encryptSecret: jest.fn(async (plaintext: string) => ({ ciphertext: `ct:${plaintext}`, iv: 'iv' })),
  decryptSecret: jest.fn(async (payload: { ciphertext: string }) =>
    payload.ciphertext.replace(/^ct:/, '')
  ),
  clearEncryptionKey: jest.fn(async () => {}),
}));

// The endpoint guard resolves the player's host before fetching it. Pinned to a
// public address so the test never depends on DNS.
jest.mock('node:dns/promises', () => ({
  lookup: jest.fn(async () => [{ address: '104.18.0.1', family: 4 }]),
}));

import { POST as choicesRoute } from '../narrative/choices/route';
import { POST as portraitRoute } from '../generate-portrait/route';
import { ClientAIClient } from '@/lib/ai/clientAiClient';
import { generatePortrait } from '@/lib/api/generatePortrait';
import { DEFAULT_TEXT_MODEL } from '@/lib/ai/config';
import { useProviderStore } from '@/state/providerStore';
import { routeClientFetch, sentUpstreamBody } from './routeHarness';

const originalFetch = global.fetch;

const CHOICES_JSON = '{"choices":[{"text":"Cross the bridge"},{"text":"Turn back"}]}';
const CUSTOM_ENDPOINT = 'https://llm.example.com/v1/chat/completions';

function upstreamJson(payload: unknown): jest.Mock {
  return jest.fn(async () =>
    new Response(JSON.stringify(payload), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  );
}

beforeEach(() => {
  useProviderStore.getState().reset();
});

afterEach(() => {
  global.fetch = originalFetch;
  jest.clearAllMocks();
});

describe('client to route seam', () => {
  it("sends the player's OpenAI-compatible provider through aiFetch to the provider the route calls", async () => {
    await useProviderStore.getState().addProvider({
      type: 'openai-compatible',
      name: 'My endpoint',
      endpoint: CUSTOM_ENDPOINT,
      model: 'acme/storyteller-1',
      apiKey: 'sk-player-key',
      capabilities: { text: true, images: false, streaming: true },
      advancedSettings: { temperature: 0.3 },
    });
    const upstream = upstreamJson({
      choices: [{ message: { role: 'assistant', content: CHOICES_JSON }, finish_reason: 'stop' }],
      usage: { prompt_tokens: 40, completion_tokens: 12 },
    });
    routeClientFetch({ '/api/narrative/choices': choicesRoute }, upstream);

    const result = await new ClientAIClient().generateChoices('Offer two choices.');

    expect(result.content).toBe(CHOICES_JSON);
    expect(upstream).toHaveBeenCalledTimes(1);
    const [url, init] = upstream.mock.calls[0] as [string, { headers: Record<string, string> }];
    expect(url).toBe(CUSTOM_ENDPOINT);
    expect(init.headers.Authorization).toBe('Bearer sk-player-key');
    const body = sentUpstreamBody(upstream) as { model: string; temperature: number };
    expect(body.model).toBe('acme/storyteller-1');
    expect(body.temperature).toBe(0.3);
  });

  it('carries a multi-megabyte generated portrait back to the client unchanged', async () => {
    await useProviderStore.getState().addProvider({
      type: 'gemini',
      name: 'My Gemini key',
      endpoint: 'https://generativelanguage.googleapis.com',
      model: DEFAULT_TEXT_MODEL,
      apiKey: 'AIza-player-key',
      capabilities: { text: true, images: true, streaming: true },
    });
    // Real image responses are megabytes of base64 inside JSON.
    const imageBase64 = 'iVBORw0KGgo'.repeat(400_000);
    const upstream = upstreamJson({
      candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: imageBase64 } }] } }],
    });
    routeClientFetch({ '/api/generate-portrait': portraitRoute }, upstream);

    // The world carries its own multi-megabyte art, as a saved world does.
    const world = { id: 'world-1', name: 'Ashfall', genre: 'fantasy', image: { url: `data:image/png;base64,${imageBase64}` } };
    const result = await generatePortrait({
      character: { name: 'Mara Vell', background: { physicalDescription: 'A weathered ranger' } },
      world,
    });

    expect(result.portrait?.url).toBe(`data:image/png;base64,${imageBase64}`);
    const [url, init] = upstream.mock.calls[0] as [string, { headers: Record<string, string> }];
    expect(url).toContain('generativelanguage.googleapis.com');
    expect(init.headers['x-goog-api-key']).toBe('AIza-player-key');
  });
});
