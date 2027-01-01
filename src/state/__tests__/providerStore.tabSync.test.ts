/**
 * Two open tabs share one saved provider list, so a tab has to re-read it when
 * another one saves.
 */

let mockOtherTabSaved: () => void = () => {};

jest.mock('@/lib/storage/providerStorage', () => {
  const actual = jest.requireActual('@/lib/storage/providerStorage');
  return {
    ...actual,
    onProviderStorageChange: (listener: () => void) => {
      mockOtherTabSaved = listener;
    },
  };
});

jest.mock('@/lib/storage/encryption', () => ({
  forgetCachedEncryptionKey: jest.fn(),
}));

import { getProviderHydration, useProviderStore } from '../providerStore';

test('another tab saving replaces this tab\'s list', async () => {
  await useProviderStore.persist.rehydrate();
  localStorage.setItem(
    'narraitor-provider-store',
    JSON.stringify({
      state: {
        providers: { added: { id: 'added', name: 'Second' } },
        activeProviderId: 'added',
        validationStatus: {},
      },
      version: 2,
    })
  );

  mockOtherTabSaved();
  // Still "loaded", so an open setup wizard stays mounted.
  expect(getProviderHydration()).toBe(true);
  await new Promise((resolve) => setTimeout(resolve, 0));

  expect(Object.keys(useProviderStore.getState().providers)).toEqual(['added']);
});
