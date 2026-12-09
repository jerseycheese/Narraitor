// src/lib/api/discoverModelsClient.ts

import { PROVIDER_API_KEY_HEADER } from '@/lib/ai/providerKeyHeader';
import type { DiscoverModelsResult, DiscoveryError } from '@/lib/ai/modelDiscovery';
import type { ProviderType } from '@/types/provider.types';

/** The route's result, plus the outcome only the client sees: a cancelled request. */
type DiscoverProviderModelsResult = Omit<DiscoverModelsResult, 'error'> & {
  error?: DiscoveryError | 'ABORTED';
};

interface DiscoverProviderModelsParams {
  apiKey?: string | null;
  type: ProviderType;
  endpoint?: string;
  signal?: AbortSignal;
}

/**
 * Fetch live available models for a provider candidate configuration.
 * Candidate credentials travel ONLY in the x-provider-api-key header and stay request-scoped.
 */
export async function discoverProviderModels(
  params: DiscoverProviderModelsParams
): Promise<DiscoverProviderModelsResult> {
  try {
    const response = await fetch('/api/ai/models', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(params.apiKey ? { [PROVIDER_API_KEY_HEADER]: params.apiKey } : {}),
      },
      body: JSON.stringify({
        type: params.type,
        endpoint: params.endpoint,
      }),
      signal: params.signal,
    });

    if (!response.ok) {
      return { models: [], error: 'DISCOVERY_FAILED' };
    }

    return (await response.json()) as DiscoverModelsResult;
  } catch {
    if (params.signal?.aborted) {
      return { models: [], error: 'ABORTED' };
    }
    return { models: [], error: 'NETWORK' };
  }
}
