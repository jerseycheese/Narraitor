import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CharacterCreationWizard } from '../CharacterCreationWizard';
import { getCharacterDraftStorageKey } from '../utils/characterDraft';

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
  }),
}));

jest.mock('@/components/TutorialProvider', () => ({
  useTutorial: () => ({
    setCurrentWizardStep: jest.fn(),
    pauseTour: jest.fn(),
    resumeTour: jest.fn(),
    currentTour: null,
    isTourActive: false,
    isPaused: false,
    stepIndex: 0,
  }),
}));

jest.mock('@/hooks/useCharacterPointPools', () => ({
  useCharacterPointPools: () => ({ attributePool: { pool: 0 }, skillPool: 0 }),
}));

jest.mock('@/state/worldStore', () => ({
  useWorldStore: () => ({
    worlds: {
      'world-1': {
        id: 'world-1',
        name: 'Test World',
        genre: 'fantasy',
        description: 'A test world',
        settings: { attributePointPool: 20, skillPointPool: 20 },
        attributes: [],
        skills: [],
      },
    },
  }),
}));

jest.mock('../steps/BasicInfoStep', () => ({
  BasicInfoStep: ({
    data,
    onUpdate,
  }: {
    data: { characterData: { name: string } };
    onUpdate: (updates: { name: string }) => void;
  }) => (
    <input
      aria-label="Name"
      value={data.characterData.name}
      onChange={(e) => onUpdate({ name: e.target.value })}
    />
  ),
}));

const storageKey = getCharacterDraftStorageKey('world-1');
const readDraft = () => JSON.parse(localStorage.getItem(storageKey) ?? 'null');
const waitPastSaveDelay = () =>
  new Promise((resolve) => setTimeout(resolve, 400));

describe('CharacterCreationWizard draft auto-save', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('saves typed text without clicking Next', async () => {
    const { unmount } = render(<CharacterCreationWizard worldId="world-1" />);

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Mira Stoneward' },
    });

    await waitFor(() =>
      expect(readDraft()?.characterData?.name).toBe('Mira Stoneward')
    );
    unmount();
    expect(readDraft().characterData.name).toBe('Mira Stoneward');
  });

  it('writes no draft for an untouched form', async () => {
    render(<CharacterCreationWizard worldId="world-1" />);

    await waitPastSaveDelay();
    expect(localStorage.getItem(storageKey)).toBeNull();
  });

  it('leaves a saved draft alone until the recovery prompt is answered', async () => {
    const saved = {
      currentStep: 0,
      worldId: 'world-1',
      characterData: { name: 'Mira' },
      lastSaved: '2026-01-01T00:00:00.000Z',
    };
    localStorage.setItem(storageKey, JSON.stringify(saved));

    render(<CharacterCreationWizard worldId="world-1" />);

    await screen.findByRole('button', { name: 'Recover Progress' });
    await waitPastSaveDelay();
    expect(readDraft().characterData).toEqual(saved.characterData);

    fireEvent.click(screen.getByRole('button', { name: 'Recover Progress' }));
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Mira Stoneward' },
    });

    await waitFor(() =>
      expect(readDraft()?.characterData?.name).toBe('Mira Stoneward')
    );
  });
});
