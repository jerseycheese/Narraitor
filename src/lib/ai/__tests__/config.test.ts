import { DEFAULT_TEXT_MODEL, getDefaultConfig, resolveEffectiveGeminiKey } from '../config';

const ORIGINAL = process.env.GEMINI_API_KEY;

afterEach(() => {
  process.env.GEMINI_API_KEY = ORIGINAL;
});

describe('getDefaultConfig', () => {
  test('runs on the model the caller resolved from the request', () => {
    expect(getDefaultConfig('key', 'gemini-2.5-pro').modelName).toBe('gemini-2.5-pro');
  });

  test('falls back to the default model when none was resolved', () => {
    expect(getDefaultConfig('key').modelName).toBe(DEFAULT_TEXT_MODEL);
  });

  test('picks the thinking setting for the model it runs on', () => {
    expect(getDefaultConfig('key').generationConfig.thinkingConfig).toEqual({
      thinkingLevel: 'MINIMAL',
    });
    expect(getDefaultConfig('key', 'gemini-2.5-pro').generationConfig.thinkingConfig).toEqual({
      thinkingBudget: 128,
    });
  });
});

describe('resolveEffectiveGeminiKey', () => {
  test('requires a player key when the caller resolved nothing', () => {
    process.env.GEMINI_API_KEY = 'env-key';
    expect(resolveEffectiveGeminiKey()).toBe('');
  });

  test('prefers a key the caller resolved', () => {
    process.env.GEMINI_API_KEY = 'env-key';
    expect(resolveEffectiveGeminiKey('byo-key')).toBe('byo-key');
  });

  test('refuses the server key when a request resolved no Gemini key', () => {
    // A player on another provider produces null here on every turn. Falling
    // back would bill the deployment for a turn they are paying for elsewhere.
    process.env.GEMINI_API_KEY = 'env-key';
    expect(resolveEffectiveGeminiKey(null)).toBe('');
  });
});
