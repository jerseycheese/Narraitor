import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import WorldEditor from '../WorldEditor';
import { useWorldStore } from '@/state/worldStore';
import { worldCreationService } from '@/lib/services/worldCreationService';
import { worldApi } from '@/lib/api/worldApi';

// Real store: a store write has to reach the editor for this to mean anything.
jest.unmock('@/state/worldStore');
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/lib/api/worldApi', () => ({ worldApi: { generateWorldImage: jest.fn() } }));

const world = {
  id: 'w1',
  name: 'Vale',
  description: 'A world',
  genre: 'fantasy',
  attributes: [],
  skills: [],
  settings: { maxAttributes: 6, maxSkills: 10, attributePointPool: 50, skillPointPool: 30 },
};

describe('WorldEditor unsaved edits', () => {
  test('keeps them, and the new image, when a background image arrives', async () => {
    useWorldStore.setState({ worlds: { w1: world }, entities: { w1: world } } as never);
    (worldApi.generateWorldImage as jest.Mock).mockResolvedValue({
      aiGenerated: true,
      imageUrl: 'data:image/png;base64,AAAA',
    });
    render(<WorldEditor worldId="w1" />);
    fireEvent.change(await screen.findByDisplayValue('Vale'), {
      target: { value: 'Vale of Glass' },
    });

    await act(() => worldCreationService.generateWorldImageBackground(world));
    expect(screen.getByDisplayValue('Vale of Glass')).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Save Changes/ }));
    });
    const saved = useWorldStore.getState().worlds.w1;
    expect(saved.name).toBe('Vale of Glass');
    expect(saved.image?.url).toBe('data:image/png;base64,AAAA');
  });
});
