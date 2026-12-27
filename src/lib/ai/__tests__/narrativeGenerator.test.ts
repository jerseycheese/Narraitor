import { NarrativeGenerator } from '../narrativeGenerator';
import { WORLD_CLOCK_TRANSITION_TAG } from '@/lib/narrative/turnTags';
import { GeminiClient } from '../geminiClient';
import { getNarrativeTemplate } from '../../promptTemplates/narrativeTemplateManager';
import { useWorldStore } from '@/state/worldStore';
import { getTimestamp } from '@/lib/utils/timestamp';
import { createMockWorldStore } from '@/lib/test-utils';
import type { World } from '@/types/world.types';

import { isDebugInfoEnabled } from '../debugInfoBuilder';

jest.mock('../geminiClient');
jest.mock('../../promptTemplates/narrativeTemplateManager');
jest.mock('../debugInfoBuilder', () => ({
  ...jest.requireActual('../debugInfoBuilder'),
  isDebugInfoEnabled: jest.fn(() => false),
}));
jest.mock('@/state/worldStore', () => ({
  useWorldStore: {
    getState: jest.fn(),
  },
}));

const mockWorld = {
  id: 'world-123',
  name: 'Mystical Forest',
  description: 'A dark, enchanted forest full of ancient magic',
  genre: 'fantasy',
  attributes: [
    {
      id: 'attr-1',
      name: 'Magic',
      description: 'Magical power',
      worldId: 'world-123',
      baseValue: 5,
      minValue: 0,
      maxValue: 10,
    },
    {
      id: 'attr-2',
      name: 'Danger',
      description: 'Danger level',
      worldId: 'world-123',
      baseValue: 3,
      minValue: 0,
      maxValue: 10,
    },
  ],
  skills: [],
  settings: {
    maxAttributes: 10,
    maxSkills: 20,
    attributePointPool: 27,
    skillPointPool: 20,
  },
  createdAt: '2023-01-01',
  updatedAt: '2023-01-01',
} satisfies World;

describe('NarrativeGenerator', () => {
  let narrativeGenerator: NarrativeGenerator;
  let mockGeminiClient: jest.Mocked<GeminiClient>;

  beforeEach(() => {
    jest.clearAllMocks();
    (isDebugInfoEnabled as jest.Mock).mockReturnValue(false);

    // Create mocked client
    mockGeminiClient = {
      generateContent: jest.fn(),
    } as unknown as jest.Mocked<GeminiClient>;

    narrativeGenerator = new NarrativeGenerator(mockGeminiClient);

    // Mock prompt template
    const mockTemplate = jest.fn().mockReturnValue('Generated prompt');
    (getNarrativeTemplate as jest.Mock).mockReturnValue(
      mockTemplate
    );

    // Mock world store
    (useWorldStore.getState as jest.Mock).mockReturnValue(
      createMockWorldStore({
        worlds: { 'world-123': mockWorld },
        currentWorldId: 'world-123',
      })
    );
  });

  describe('generateSegment', () => {
    it('generates a narrative segment with appropriate world context', async () => {
      const mockAIResponse = {
        content:
          'The ancient trees stand tall in the moonlight, their branches swaying gently in the breeze.',
        finishReason: 'stop',
        promptTokens: 50,
        completionTokens: 30,
      };

      mockGeminiClient.generateContent.mockResolvedValue(mockAIResponse);

      const request = {
        worldId: 'world-123',
        sessionId: 'session-123',
        characterIds: ['char-1'],
        generationParameters: {
          desiredLength: 'medium' as const,
        },
      };

      const result = await narrativeGenerator.generateSegment(request);

      expect(result.content).toBe(mockAIResponse.content);
      // Segment type is inferred from content - this should be 'scene' (descriptive content)
      expect(result.segmentType).toBe('scene');
      expect(result.metadata.mood).toBe('mysterious');
      expect(getNarrativeTemplate).toHaveBeenCalledWith(
        'narrative/scene'
      );
    });

    it('includes narrative context when provided', async () => {
      const mockAIResponse = {
        content: JSON.stringify({
          content:
            'Hours pass as you travel deeper into the forest, the path becoming narrower with each step.',
          type: 'transition',
          metadata: {
            mood: 'neutral',
            tags: ['travel', 'time-passage'],
          },
        }),
        finishReason: 'stop',
        promptTokens: 45,
        completionTokens: 25,
      };

      mockGeminiClient.generateContent.mockResolvedValue(mockAIResponse);

      const request = {
        worldId: 'world-123',
        sessionId: 'session-123',
        characterIds: ['char-1'],
        narrativeContext: {
          worldId: 'world-123',
          currentSceneId: 'scene-1',
          characterIds: ['char-1'],
          sessionId: 'session-123',
          previousSegments: [],
          currentTags: [],
          recentSegments: [
            {
              id: 'seg-1',
              content: 'Previous narrative content...',
              type: 'scene' as const,
              metadata: {
                mood: 'mysterious' as const,
                location: 'Forest Entrance',
                tags: ['forest', 'mysterious'],
              },
              timestamp: new Date(),
              createdAt: getTimestamp(),
              updatedAt: getTimestamp(),
            },
          ],
          currentLocation: 'Forest Entrance',
        },
      };

      const result = await narrativeGenerator.generateSegment(request);

      expect(result.content).toContain('Hours pass');
      // Segment type comes from AI's JSON response
      expect(result.segmentType).toBe('transition');
    });

    it('keeps a requested transition as a scene boundary when the model labels it scene', async () => {
      mockGeminiClient.generateContent.mockResolvedValue({
        content: JSON.stringify({
          content: 'Three days later, the council gathers for the vote.',
          type: 'scene',
          metadata: { mood: 'tense', tags: ['council'] },
        }),
        finishReason: 'stop',
      });

      const result = await narrativeGenerator.generateSegment({
        worldId: 'world-123',
        sessionId: 'session-123',
        characterIds: ['char-1'],
        generationParameters: { segmentType: 'transition' },
      });

      expect(result.segmentType).toBe('transition');
      expect(result.metadata.tags).toEqual(
        expect.arrayContaining(['transition', WORLD_CLOCK_TRANSITION_TAG])
      );
    });

    it('handles errors gracefully', async () => {
      mockGeminiClient.generateContent.mockRejectedValue(
        new Error('API Error')
      );

      const request = {
        worldId: 'world-123',
        sessionId: 'session-123',
        characterIds: ['char-1'],
      };

      // The original error reaches the caller, so the play screen can classify it
      await expect(narrativeGenerator.generateSegment(request)).rejects.toThrow(
        'API Error'
      );
    });

    it('uses AI-provided dialogue type from JSON response', async () => {
      const mockAIResponse = {
        content: JSON.stringify({
          content:
            '"Welcome, traveler," the innkeeper says with a warm smile. "What brings you to our village?"',
          type: 'dialogue',
          metadata: {
            mood: 'neutral',
            tags: ['conversation'],
          },
        }),
        finishReason: 'stop',
        promptTokens: 50,
        completionTokens: 30,
      };

      mockGeminiClient.generateContent.mockResolvedValue(mockAIResponse);

      const request = {
        worldId: 'world-123',
        sessionId: 'session-123',
        characterIds: ['char-1'],
        generationParameters: {
          desiredLength: 'short' as const,
        },
      };

      const result = await narrativeGenerator.generateSegment(request);

      expect(result.content).toContain('Welcome, traveler');
      // Segment type comes from AI's JSON response
      expect(result.segmentType).toBe('dialogue');
    });

    it('uses AI-provided action type from JSON response', async () => {
      const mockAIResponse = {
        content: JSON.stringify({
          content:
            'You swing your sword in a wide arc, striking the bandit. He dodges backward, barely avoiding the blade.',
          type: 'action',
          metadata: {
            mood: 'action',
            tags: ['combat'],
          },
        }),
        finishReason: 'stop',
        promptTokens: 50,
        completionTokens: 30,
      };

      mockGeminiClient.generateContent.mockResolvedValue(mockAIResponse);

      const request = {
        worldId: 'world-123',
        sessionId: 'session-123',
        characterIds: ['char-1'],
        generationParameters: {
          desiredLength: 'short' as const,
        },
      };

      const result = await narrativeGenerator.generateSegment(request);

      expect(result.content).toContain('swing your sword');
      // Segment type comes from AI's JSON response
      expect(result.segmentType).toBe('action');
    });

    it('attaches prompt debug info to segment metadata when isDebugInfoEnabled is true', async () => {
      (isDebugInfoEnabled as jest.Mock).mockReturnValue(true);

      const mockAIResponse = {
        content: 'The ancient trees stand tall in the moonlight.',
        finishReason: 'stop',
        promptTokens: 50,
        completionTokens: 30,
      };
      mockGeminiClient.generateContent.mockResolvedValue(mockAIResponse);

      const request = {
        worldId: 'world-123',
        sessionId: 'session-123',
        characterIds: ['char-1'],
      };

      const result = await narrativeGenerator.generateSegment(request);

      expect(result.metadata.debugInfo).toBeDefined();
      expect(result.metadata.debugInfo?.templateName).toBe('Scene Template');
      expect(result.metadata.debugInfo?.fullPrompt).toBeDefined();
      expect(result.metadata.debugInfo?.rawResponse).toBe(mockAIResponse.content);
      expect(result.metadata.debugInfo?.modelUsed).toBe('unknown');
    });

    it('labels debug info with Scene Template even when segmentType is transition because scene template is invoked', async () => {
      (isDebugInfoEnabled as jest.Mock).mockReturnValue(true);

      mockGeminiClient.generateContent.mockResolvedValue({
        content: 'Hours pass as you travel deeper into the forest.',
        finishReason: 'stop',
      });

      const request = {
        worldId: 'world-123',
        sessionId: 'session-123',
        characterIds: ['char-1'],
        generationParameters: { segmentType: 'transition' as const },
      };

      const result = await narrativeGenerator.generateSegment(request);

      expect(result.metadata.debugInfo?.templateName).toBe('Scene Template');
    });
  });

  describe('generateInitialScene', () => {
    it('generates an appropriate opening scene for the world', async () => {
      const mockAIResponse = {
        content: 'You awaken in the heart of the Mystical Forest...',
        finishReason: 'stop',
        promptTokens: 40,
        completionTokens: 35,
      };

      mockGeminiClient.generateContent.mockResolvedValue(mockAIResponse);

      const result = await narrativeGenerator.generateInitialScene(
        'world-123',
        ['char-1']
      );

      expect(result.content).toContain('Mystical Forest');
      expect(result.segmentType).toBe('scene');
      expect(getNarrativeTemplate).toHaveBeenCalledWith(
        'narrative/initialScene'
      );
    });

    it('rethrows the client error so a 429 can be classified', async () => {
      mockGeminiClient.generateContent.mockRejectedValue(
        new Error('429 Too Many Requests')
      );

      await expect(
        narrativeGenerator.generateInitialScene('world-123', ['char-1'])
      ).rejects.toThrow('429 Too Many Requests');
    });

    it('attaches prompt debug info when isDebugInfoEnabled is true', async () => {
      (isDebugInfoEnabled as jest.Mock).mockReturnValue(true);

      const mockAIResponse = {
        content: 'You awaken in the heart of the Mystical Forest...',
        finishReason: 'stop',
        promptTokens: 40,
        completionTokens: 35,
      };
      mockGeminiClient.generateContent.mockResolvedValue(mockAIResponse);

      const result = await narrativeGenerator.generateInitialScene(
        'world-123',
        ['char-1'],
        'session-123'
      );

      expect(result.metadata.debugInfo).toBeDefined();
      expect(result.metadata.debugInfo?.templateName).toBe('Initial Scene Template');
      expect(result.metadata.debugInfo?.fullPrompt).toBeDefined();
      expect(result.metadata.debugInfo?.rawResponse).toBe(mockAIResponse.content);
      expect(result.metadata.debugInfo?.modelUsed).toBe('unknown');
    });

    it('forwards fatalRiskAllowed and isFatalRepair to the initial scene template context', async () => {
      const mockAIResponse = {
        content: 'You awaken in the heart of the Mystical Forest...',
        finishReason: 'stop',
      };
      mockGeminiClient.generateContent.mockResolvedValue(mockAIResponse);

      const mockTemplate = jest.fn().mockReturnValue('Generated initial prompt');
      (getNarrativeTemplate as jest.Mock).mockReturnValue(mockTemplate);

      await narrativeGenerator.generateInitialScene(
        'world-123',
        ['char-1'],
        'session-123',
        {
          generationParameters: {
            fatalRiskAllowed: false,
            isFatalRepair: true,
          },
        }
      );

      expect(mockTemplate).toHaveBeenCalledWith(
        expect.objectContaining({
          fatalRiskAllowed: false,
          isFatalRepair: true,
          generationParameters: expect.objectContaining({
            fatalRiskAllowed: false,
            isFatalRepair: true,
          }),
        })
      );
    });
  });
});
