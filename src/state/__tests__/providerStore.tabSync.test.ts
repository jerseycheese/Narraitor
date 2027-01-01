/**
 * Two open tabs share one saved provider list. Each "tab" here is its own copy
 * of the store and its storage, talking over Node's BroadcastChannel (jsdom has
 * none).
 */
import { BroadcastChannel as NodeBroadcastChannel } from 'worker_threads';
import type * as ProviderStoreModule from '../providerStore';

jest.mock('@/lib/storage/encryption', () => ({
  encryptSecret: jest.fn(async (plaintext: string) => ({
    ciphertext: plaintext,
    iv: 'iv',
  })),
  forgetCachedEncryptionKey: jest.fn(),
}));

const channels: NodeBroadcastChannel[] = [];

beforeAll(() => {
  Object.assign(globalThis, {
    BroadcastChannel: class extends NodeBroadcastChannel {
      constructor(name: string) {
        super(name);
        channels.push(this);
      }
    },
  });
});

afterAll(() => {
  channels.forEach((channel) => channel.close());
  Reflect.deleteProperty(globalThis, 'BroadcastChannel');
});

const openTab = async () => {
  let tab!: typeof ProviderStoreModule;
  jest.isolateModules(() => {
    tab = require('../providerStore');
  });
  await tab.useProviderStore.persist.rehydrate();
  return tab;
};

const delivered = () => new Promise((resolve) => setTimeout(resolve, 50));

test('a provider removed in one tab stays removed after the other tab writes', async () => {
  const first = await openTab();
  const add = (name: string) =>
    first.useProviderStore.getState().addProvider({
      type: 'gemini',
      name,
      endpoint: 'https://example.test',
      model: 'test-model',
      apiKey: 'test-key',
      capabilities: { text: true, images: false, streaming: false },
    });
  const keptId = await add('Kept');
  const removedId = await add('Removed');
  await delivered();
  const second = await openTab();

  await first.useProviderStore.getState().removeProvider(removedId);
  await delivered();
  // Still "loaded", so an open setup wizard stays mounted.
  expect(second.getProviderHydration()).toBe(true);

  second.useProviderStore.getState().updateAdvancedSettings(keptId, {});
  await delivered();

  const saved = JSON.parse(
    localStorage.getItem('narraitor-provider-store') as string
  );
  expect(Object.keys(saved.state.providers)).toEqual([keptId]);
});
