import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import CharacterEditor from '../CharacterEditor';
import { useCharacterStore } from '@/state/characterStore';
import { useWorldStore } from '@/state/worldStore';
import { generatePortrait } from '@/lib/api/generatePortrait';

// Real stores: a store write has to reach the editor for these to mean anything.
jest.unmock('@/state/characterStore');
jest.unmock('@/state/worldStore');
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/lib/api/generatePortrait', () => ({ generatePortrait: jest.fn() }));

const NEW_PORTRAIT = { type: 'ai-generated' as const, url: 'data:image/png;base64,BBBB' };

const world = {
  id: 'w1',
  name: 'World',
  description: 'A world',
  genre: 'fantasy',
  attributes: [],
  skills: [],
  settings: { maxAttributes: 6, maxSkills: 10, attributePointPool: 50, skillPointPool: 30 },
};

const character = {
  id: 'c1',
  name: 'Mira',
  worldId: 'w1',
  level: 1,
  attributes: [],
  skills: [],
  derivedStats: [],
  background: { history: 'History', personality: 'Calm', goals: [], fears: [], relationships: [] },
  portrait: { type: 'ai-generated', url: 'data:image/png;base64,AAAA' },
  isPlayer: true,
  status: { conditions: [] },
  inventory: { characterId: 'c1', items: [], capacity: 20, categories: [], itemOrder: [] },
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const savedCharacter = () => useCharacterStore.getState().characters.c1;

const openEditor = async () => {
  render(<CharacterEditor characterId="c1" />);
  await screen.findByDisplayValue('Mira');
  fireEvent.click(screen.getByRole('button', { name: 'Expand Character Portrait' }));
};

const typeName = (value: string) =>
  fireEvent.change(screen.getByLabelText(/Character Name/), { target: { value } });

const click = async (name: RegExp) => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }));
  });
};

describe('CharacterEditor unsaved edits', () => {
  beforeEach(() => {
    useWorldStore.setState({ worlds: { w1: world } } as never);
    useCharacterStore.setState({
      characters: { c1: character },
      entities: { c1: character },
    } as never);
  });

  test('keeps them when the portrait is removed', async () => {
    await openEditor();
    typeName('Mira the Bold');

    await click(/Remove Portrait/);
    expect(screen.getByLabelText(/Character Name/)).toHaveValue('Mira the Bold');

    await click(/Save Changes/);
    expect(savedCharacter().name).toBe('Mira the Bold');
    expect(savedCharacter().portrait).toBeUndefined();
  });

  test('keeps ones typed while a new portrait is generating', async () => {
    let finishPortrait: () => void = () => {};
    (generatePortrait as jest.Mock).mockReturnValue(
      new Promise((resolve) => {
        finishPortrait = () => resolve({ portrait: NEW_PORTRAIT });
      })
    );
    await openEditor();

    await click(/Regenerate Portrait/);
    typeName('Mira the Bold');
    await act(async () => finishPortrait());
    expect(screen.getByLabelText(/Character Name/)).toHaveValue('Mira the Bold');

    await click(/Save Changes/);
    expect(savedCharacter().name).toBe('Mira the Bold');
    expect(savedCharacter().portrait).toEqual(NEW_PORTRAIT);
  });

  test('saving leaves changes the editor does not own alone', async () => {
    await openEditor();
    typeName('Mira the Bold');

    act(() => useCharacterStore.getState().addCondition('c1', 'Poisoned'));

    await click(/Save Changes/);
    expect(savedCharacter().name).toBe('Mira the Bold');
    expect(savedCharacter().status.conditions).toEqual(['poisoned']);
  });
});
