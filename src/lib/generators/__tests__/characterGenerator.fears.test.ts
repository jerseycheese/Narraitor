import { generateAICharacter } from '@/lib/generators/characterGenerator';
import { createDefaultGeminiClient } from '@/lib/ai/defaultGeminiClient';
import {
  createMockWorld,
  createMockWorldAttribute,
  createMockWorldSkill,
} from '@/lib/test-utils/testDataFactory';

jest.mock('@/lib/ai/defaultGeminiClient');

describe('characterGenerator fears', () => {
  const world = createMockWorld({
    attributes: [createMockWorldAttribute({ id: 'attr-1', name: 'Strength' })],
    skills: [createMockWorldSkill({ id: 'skill-1', name: 'Athletics' })],
  });

  const generateWithFears = (fears: unknown) => {
    (createDefaultGeminiClient as jest.Mock).mockReturnValue({
      generateContent: jest.fn().mockResolvedValue({
        content: JSON.stringify({
          name: 'Generated Hero',
          background: {
            description: 'A sailor.',
            personality: 'Wary.',
            motivation: 'Find the truth.',
            fears,
          },
          attributes: [{ id: 'attr-1', value: 7 }],
          skills: [{ id: 'skill-1', level: 5 }],
        }),
        finishReason: 'STOP',
      }),
    });
    return generateAICharacter(world, [], undefined, 'original');
  };

  it('returns text when the reply sends fears as objects', async () => {
    const character = await generateWithFears([
      { fear: 'Deep water', reason: 'Near drowning' },
      'Fire',
    ]);

    expect(character.background.fears).toEqual(['Deep water', 'Fire']);
  });

  it('falls back to the default fears when no item holds text', async () => {
    const character = await generateWithFears([{ reason: 'Near drowning' }]);

    expect(character.background.fears).toEqual([
      'The unknown',
      'Being forgotten',
    ]);
  });
});
