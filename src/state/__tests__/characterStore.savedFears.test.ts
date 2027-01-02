import type { PersistOptions } from 'zustand/middleware';
import { useCharacterStore } from '@/state/characterStore';

const { getState } = useCharacterStore;

describe('characterStore saved fears', () => {
  it('loads fears saved as objects as text', () => {
    // The exported store type hides the persist API.
    const { persist } = useCharacterStore as unknown as {
      persist: {
        getOptions: () => PersistOptions<ReturnType<typeof getState>>;
      };
    };
    const { merge } = persist.getOptions();
    const saved = {
      characters: {
        'char-1': {
          id: 'char-1',
          background: {
            fears: [{ fear: 'Deep water', reason: 'Near drowning' }],
          },
        },
      },
    };

    const state = merge!(saved, getState());

    expect(state.characters['char-1'].background.fears).toEqual(['Deep water']);
  });
});
