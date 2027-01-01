import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { generateUniqueId, getTimestamp } from '@/lib/utils';
import {
  createProviderStorage,
  onProviderStorageChange,
} from '@/lib/storage/providerStorage';
import { createPreserveMigrate } from './persistence';
import {
  clearEncryptionKey,
  decryptSecret,
  encryptSecret,
  forgetCachedEncryptionKey,
  type EncryptedPayload,
} from '@/lib/storage/encryption';
import { validateProviderKey } from '@/lib/ai/validateProviderClient';
import { DEFAULT_TEXT_MODEL } from '@/lib/ai/config';
import type {
  AdvancedSettings,
  ProviderConfig,
  ProviderType,
  ProviderValidationRecord,
} from '@/types/provider.types';

const STORE_NAME = 'narraitor-provider-store';
// Google reroutes this ID to a smaller model from 2026-12-01.
const RETIRED_GEMINI_MODEL = 'gemini-2.5-flash';

/**
 * Input for saving a provider. The plaintext key comes in here and is encrypted
 * by the store before anything is persisted — callers (the UI) never touch
 * encryption directly, and the plaintext is gone once the action returns.
 */
export type AddProviderInput = Omit<
  ProviderConfig,
  'id' | 'createdAt' | 'updatedAt' | 'encryptedApiKey'
> & {
  /** Plaintext API key; omitted for keyless providers (e.g. local Ollama). */
  apiKey?: string;
};

export interface ProviderStore {
  providers: Record<string, ProviderConfig>;
  activeProviderId: string | null;
  validationStatus: Record<string, ProviderValidationRecord>;
  error: string | null;
  loading: boolean;

  addProvider: (input: AddProviderInput) => Promise<string>;
  updateProvider: (
    id: string,
    updates: Partial<AddProviderInput>
  ) => Promise<void>;
  /**
   * Save the Advanced panel's settings for one provider. Separate from
   * `updateProvider` because those are generation-parameter tuning, not a
   * changed key or endpoint — they should not throw away a passing "Connected"
   * check the way any other edit does.
   */
  updateAdvancedSettings: (id: string, settings: AdvancedSettings | undefined) => void;
  removeProvider: (id: string) => Promise<void>;
  setActiveProvider: (id: string) => void;
  validateProvider: (id: string) => Promise<boolean>;
  /** Wipe every provider and the encryption key — leaves no trace. */
  forgetAllProviders: () => Promise<void>;
  reset: () => void;
}

async function encryptKey(apiKey: string): Promise<string> {
  const payload = await encryptSecret(apiKey);
  return JSON.stringify(payload);
}

async function decryptKey(encryptedApiKey: string): Promise<string | null> {
  try {
    const payload = JSON.parse(encryptedApiKey) as EncryptedPayload;
    return await decryptSecret(payload);
  } catch {
    return null;
  }
}

const INITIAL_STATE = {
  providers: {} as Record<string, ProviderConfig>,
  activeProviderId: null as string | null,
  validationStatus: {} as Record<string, ProviderValidationRecord>,
  error: null as string | null,
  loading: false,
};

type PersistedProviderState = Pick<
  ProviderStore,
  'providers' | 'activeProviderId' | 'validationStatus'
>;

const preserveProviderState = createPreserveMigrate<PersistedProviderState>(() => ({
  providers: INITIAL_STATE.providers,
  activeProviderId: INITIAL_STATE.activeProviderId,
  validationStatus: INITIAL_STATE.validationStatus,
}));

function moveOffRetiredGeminiModel(
  state: PersistedProviderState
): PersistedProviderState {
  const providers = { ...state.providers };
  const retired = Object.entries(providers).filter(
    ([, config]) =>
      config.type === 'gemini' && config.model === RETIRED_GEMINI_MODEL
  );
  if (retired.length === 0) return state;

  for (const [id, config] of retired) {
    providers[id] = { ...config, model: DEFAULT_TEXT_MODEL };
  }
  return { ...state, providers };
}

let hasHydrated = false;
let isReadingOtherTab = false;
const hydrationListeners = new Set<() => void>();

function notifyHydrationChange(hydrated: boolean) {
  hasHydrated = hydrated;
  hydrationListeners.forEach((listener) => listener());
}

/**
 * Subscribes to provider store rehydration completion.
 * Does not update persisted state or trigger storage writes.
 */
export function subscribeProviderHydration(listener: () => void): () => void {
  hydrationListeners.add(listener);
  return () => {
    hydrationListeners.delete(listener);
  };
}

export function getProviderHydration(): boolean {
  return (
    hasHydrated ||
    (typeof useProviderStore?.persist?.hasHydrated === 'function' &&
      useProviderStore.persist.hasHydrated())
  );
}

export const useProviderStore = create<ProviderStore>()(
  persist(
    (set, get) => ({
      ...INITIAL_STATE,

      addProvider: async (input) => {
        const id = generateUniqueId('provider');
        const now = getTimestamp();
        const { apiKey, ...rest } = input;
        const encryptedApiKey = apiKey ? await encryptKey(apiKey) : undefined;

        const config: ProviderConfig = {
          ...rest,
          id,
          encryptedApiKey,
          createdAt: now,
          updatedAt: now,
        };

        set((state) => ({
          providers: { ...state.providers, [id]: config },
          // First provider becomes active automatically.
          activeProviderId: state.activeProviderId ?? id,
          error: null,
        }));

        return id;
      },

      updateProvider: async (id, updates) => {
        const existing = get().providers[id];
        if (!existing) {
          set({ error: 'Provider not found' });
          return;
        }

        const { apiKey, ...rest } = updates;
        const encryptedApiKey =
          apiKey !== undefined
            ? apiKey
              ? await encryptKey(apiKey)
              : undefined
            : existing.encryptedApiKey;

        const updated: ProviderConfig = {
          ...existing,
          ...rest,
          encryptedApiKey,
          updatedAt: getTimestamp(),
        };

        set((state) => ({
          providers: { ...state.providers, [id]: updated },
          // A changed config can no longer be assumed valid.
          validationStatus: omitKey(state.validationStatus, id),
          error: null,
        }));
      },

      updateAdvancedSettings: (id, settings) => {
        const existing = get().providers[id];
        if (!existing) {
          set({ error: 'Provider not found' });
          return;
        }

        const updated: ProviderConfig = {
          ...existing,
          advancedSettings: settings,
          updatedAt: getTimestamp(),
        };

        // Deliberately leaves validationStatus alone: generation-parameter
        // tuning doesn't change whether the key and endpoint work.
        set((state) => ({
          providers: { ...state.providers, [id]: updated },
          error: null,
        }));
      },

      removeProvider: async (id) => {
        const remaining = omitKey(get().providers, id);
        const remainingIds = Object.keys(remaining);
        const wasActive = get().activeProviderId === id;

        set((state) => ({
          providers: remaining,
          validationStatus: omitKey(state.validationStatus, id),
          activeProviderId: wasActive
            ? remainingIds[0] ?? null
            : state.activeProviderId,
        }));

        // No encrypted data left — drop the master key too.
        if (remainingIds.length === 0) {
          await clearEncryptionKey();
        }
      },

      setActiveProvider: (id) => {
        if (!get().providers[id]) return;
        set({ activeProviderId: id });
      },

      validateProvider: async (id) => {
        const config = get().providers[id];
        if (!config) return false;

        const key = config.encryptedApiKey
          ? await decryptKey(config.encryptedApiKey)
          : null;

        try {
          const data = await validateProviderKey({
            apiKey: key,
            type: config.type,
            endpoint: config.endpoint,
            model: config.model,
            checkImage: config.capabilities.images,
          });
          const valid = Boolean(data.valid);

          set((state) => ({
            validationStatus: {
              ...state.validationStatus,
              [id]: { valid, lastChecked: getEpochMs(), error: data.error },
            },
          }));

          return valid;
        } catch {
          set((state) => ({
            validationStatus: {
              ...state.validationStatus,
              [id]: { valid: false, lastChecked: getEpochMs(), error: 'NETWORK' },
            },
          }));
          return false;
        }
      },

      forgetAllProviders: async () => {
        set({ ...INITIAL_STATE });
        await clearEncryptionKey();
      },

      reset: () => set({ ...INITIAL_STATE }),
    }),
    {
      name: STORE_NAME,
      storage: createProviderStorage(),
      version: 2,
      onRehydrateStorage: () => {
        // A re-read for another tab's save must not go back to "loading": the
        // providers page would swap in a skeleton and drop a half-filled wizard.
        if (!isReadingOtherTab) notifyHydrationChange(false);
        return () => {
          notifyHydrationChange(true);
        };
      },
      partialize: (state) => ({
        providers: state.providers,
        activeProviderId: state.activeProviderId,
        validationStatus: state.validationStatus,
      }),
      // This record holds the player's encrypted provider key. Without a
      // migrate, a version bump here would drop it and send them back to the
      // key screen with no warning, so every record is carried over. The model
      // move runs once, which leaves a later deliberate pick alone.
      migrate: (persistedState) =>
        moveOffRetiredGeminiModel(preserveProviderState(persistedState)),
    }
  )
);

onProviderStorageChange(() => {
  forgetCachedEncryptionKey();
  // onRehydrateStorage runs before rehydrate() returns its promise.
  isReadingOtherTab = true;
  void useProviderStore.persist.rehydrate();
  isReadingOtherTab = false;
});

function omitKey<T>(record: Record<string, T>, id: string): Record<string, T> {
  const next = { ...record };
  delete next[id];
  return next;
}

function getEpochMs(): number {
  return new Date(getTimestamp()).getTime();
}

/**
 * Just-in-time decrypt the active provider's API key.
 *
 * Returns the plaintext key for the caller (the provider factory / aiFetch) to
 * use immediately and discard. The plaintext is never written back into the
 * store, React state, or any global — it only lives in this closure's return
 * value until the caller drops it.
 */
export async function getActiveProviderKey(): Promise<string | null> {
  const { providers, activeProviderId } = useProviderStore.getState();
  if (!activeProviderId) return null;

  const config = providers[activeProviderId];
  if (!config?.encryptedApiKey) return null;

  return decryptKey(config.encryptedApiKey);
}

/**
 * The model the active provider is configured to run on, or null when there is
 * no provider or it never got one. Null means "use the server's default", which
 * is what every session before provider configuration existed still does.
 */
export function getActiveProviderModel(): string | null {
  const { providers, activeProviderId } = useProviderStore.getState();
  if (!activeProviderId) return null;

  return providers[activeProviderId]?.model?.trim() || null;
}

/**
 * What kind of provider is active and where it lives, for `aiFetch` to send
 * alongside the key. Null when nothing is configured, which keeps the request
 * header-free and the server on its Gemini default.
 *
 * Deliberately excludes the key: that is decrypted separately and on demand by
 * `getActiveProviderKey`, so the plaintext never travels with the metadata.
 */
export function getActiveProviderRouting(): { type: ProviderType; endpoint: string } | null {
  const { providers, activeProviderId } = useProviderStore.getState();
  if (!activeProviderId) return null;

  const config = providers[activeProviderId];
  if (!config) return null;

  return { type: config.type, endpoint: config.endpoint?.trim() ?? '' };
}

/**
 * The active provider's advanced generation-parameter overrides, for
 * `aiFetch` to send alongside the key. Null when nothing is configured or the
 * player never opened the Advanced panel — both mean "use this call site's
 * own default".
 */
export function getActiveProviderAdvancedSettings(): AdvancedSettings | null {
  const { providers, activeProviderId } = useProviderStore.getState();
  if (!activeProviderId) return null;

  return providers[activeProviderId]?.advancedSettings ?? null;
}

/**
 * Rolling one-hour request counts per provider, for the client-side rate
 * limit below. Deliberately in memory only: a safety net against burning
 * through your own quota within a session, not a persisted or server-enforced
 * budget — a reload clears it, same as the provider's own dashboard would show
 * a fresh count on a new billing period.
 */
const requestTimestamps = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;

/**
 * Whether the active provider's request budget allows one more call right
 * now. Records the request when it does — a caller that gets `false` back
 * must not go on to make the request anyway.
 *
 * True (allowed) whenever no provider is active, rate limiting is off, or no
 * budget was set: the feature only ever restricts a player who deliberately
 * turned it on.
 */
export function checkActiveProviderRateLimit(): boolean {
  const { providers, activeProviderId } = useProviderStore.getState();
  if (!activeProviderId) return true;

  const settings = providers[activeProviderId]?.advancedSettings;
  if (!settings?.rateLimitEnabled || !settings.maxRequestsPerHour) return true;

  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const recent = (requestTimestamps.get(activeProviderId) ?? []).filter((t) => t > cutoff);

  if (recent.length >= settings.maxRequestsPerHour) {
    requestTimestamps.set(activeProviderId, recent);
    return false;
  }

  recent.push(now);
  requestTimestamps.set(activeProviderId, recent);
  return true;
}
