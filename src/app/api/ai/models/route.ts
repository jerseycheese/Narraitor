// src/app/api/ai/models/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { withAIRoute } from '@/utils/apiHelpers';
import { PROVIDER_API_KEY_HEADER } from '@/lib/ai/providerKeyHeader';
import { discoverModels } from '@/lib/ai/modelDiscovery';
import { isProviderType } from '@/lib/ai/providers/adapterRegistry';

export const maxDuration = 60;

export const POST = withAIRoute(async (request: NextRequest) => {
  const key = request.headers.get(PROVIDER_API_KEY_HEADER)?.trim();

  let body: { type?: unknown; endpoint?: unknown } = {};
  try {
    body = await request.json();
  } catch {
    // An empty body will be validated below.
  }

  // Only an absent type means Gemini; null or any other value is checked by the guard.
  const type = body.type === undefined ? 'gemini' : body.type;
  if (!isProviderType(type)) {
    return NextResponse.json({ models: [], error: 'UNSUPPORTED_PROVIDER' });
  }

  const endpoint = typeof body.endpoint === 'string' ? body.endpoint.trim() : undefined;

  const result = await discoverModels({
    type,
    endpoint,
    key,
    signal: request.signal,
  });

  return NextResponse.json(result);
});
