/**
 * Tests for Mock Store Factory Functions
 *
 * These tests verify that our typed mock factory functions create properly-structured
 * mock stores that can be used in component tests without type assertions.
 */

import {
  mockZustandStore,
  createMockCharacterStore,
  createMockSessionStore,
} from '../mockStoreFactories';
import { useCharacterStore } from '@/state/characterStore';
import { useSessionStore } from '@/state/sessionStore';

// Mock the stores
jest.mock('@/state/characterStore');
jest.mock('@/state/sessionStore');
jest.mock('@/state/journalStore');
jest.mock('@/state/narrativeStore');
jest.mock('@/state/inventoryStore');
jest.mock('@/state/npcStore');

describe('mockZustandStore', () => {
  it('creates a mock that supports selector pattern', () => {
    const mockState = createMockCharacterStore({ loading: true });
    const mockHook = jest.fn();

    mockZustandStore(mockHook, mockState);

    // Test that selector works
    const result = mockHook((state: typeof mockState) => state.loading);
    expect(result).toBe(true);
  });

  it('creates a mock that returns full state when no selector provided', () => {
    const mockState = createMockCharacterStore({ loading: true });
    const mockHook = jest.fn();

    mockZustandStore(mockHook, mockState);

    // Test that calling without selector returns full state
    const result = mockHook();
    expect(result).toMatchObject({ loading: true });
  });
});

describe('store factories', () => {
  // Every factory spreads `overrides` last, so one case per factory would test
  // the same object spread six times.
  it('lets overrides win over the defaults', () => {
    const customCreate = jest.fn().mockReturnValue('custom-id');
    const mock = createMockCharacterStore({ create: customCreate, loading: true });

    expect(mock.create).toBe(customCreate);
    expect(mock.loading).toBe(true);
  });
});

describe('Integration: Using mock factories in actual test scenarios', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('eliminates need for type assertions when mocking stores', () => {
    // OLD PATTERN (what we're replacing):
    // (useCharacterStore as unknown as jest.Mock).mockReturnValue({...})

    // NEW PATTERN (what we're testing):
    const mockState = createMockCharacterStore({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      characters: { 'char-1': { id: 'char-1', name: 'Test' } as any },
      loading: false,
    });

    mockZustandStore(useCharacterStore as jest.MockedFunction<typeof useCharacterStore>, mockState);

    // Verify the mock works as expected
    const result = (useCharacterStore as jest.MockedFunction<typeof useCharacterStore>)();
    expect(result.characters).toHaveProperty('char-1');
    expect(result.loading).toBe(false);
  });

  it('supports selector pattern used in components', () => {
    const mockState = createMockSessionStore({
      id: 'session-1',
      status: 'active',
    });

    mockZustandStore(useSessionStore as jest.MockedFunction<typeof useSessionStore>, mockState);

    // Simulate component using selector
    const sessionId = (useSessionStore as jest.MockedFunction<typeof useSessionStore>)(
      (state) => state.id
    );

    expect(sessionId).toBe('session-1');
  });
});
