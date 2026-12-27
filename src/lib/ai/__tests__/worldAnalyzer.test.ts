import { analyzeWorldDescription } from '../worldAnalyzer';

const mockGenerateContent = jest.fn();

jest.mock('../defaultGeminiClient', () => ({
  createDefaultGeminiClient: jest.fn(() => ({
    generateContent: mockGenerateContent,
  })),
}));
jest.mock('../config');

describe('worldAnalyzer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('sends correct prompt to AI service', async () => {
    const description = 'A fantasy world with magic and dragons';
    const mockResponse = {
      content: JSON.stringify({
        attributes: [
          {
            name: 'Magic',
            description: 'Control over supernatural forces',
            minValue: 1,
            maxValue: 10,
            category: 'Supernatural',
          },
          {
            name: 'Medieval',
            description: 'Reflects the technological and social level',
            minValue: 1,
            maxValue: 10,
            category: 'Setting',
          },
          {
            name: 'Dragons',
            description: 'Presence and influence of dragons',
            minValue: 1,
            maxValue: 10,
            category: 'Creatures',
          },
        ],
        skills: [],
        derivedStats: [],
      }),
    };

    mockGenerateContent.mockResolvedValue(mockResponse);

    await analyzeWorldDescription(description, 'player-key');

    // Verify that the prompt is sent correctly to the AI service
    expect(mockGenerateContent).toHaveBeenCalledWith(
      expect.stringContaining('Analyze the following world description')
    );
    expect(mockGenerateContent).toHaveBeenCalledWith(
      expect.stringContaining(description)
    );
  });

  test('parses valid JSON response', async () => {
    const mockResponse = {
      content: JSON.stringify({
        attributes: [
          {
            name: 'Magic',
            description: 'Control over supernatural forces',
            minValue: 1,
            maxValue: 10,
            category: 'Supernatural',
          },
          {
            name: 'Medieval',
            description: 'Reflects the technological and social level',
            minValue: 1,
            maxValue: 10,
            category: 'Setting',
          },
          {
            name: 'Dragons',
            description: 'Presence and influence of dragons',
            minValue: 1,
            maxValue: 10,
            category: 'Creatures',
          },
        ],
        skills: [
          {
            name: 'Swordsmanship',
            description: 'Skill with bladed weapons',
            difficulty: 'medium',
            category: 'Combat',
            linkedAttributeNames: ['Strength'],
          },
        ],
      }),
    };

    mockGenerateContent.mockResolvedValue(mockResponse);

    const result = await analyzeWorldDescription('Test description', 'player-key');

    // Test should expect what the mock is returning
    expect(result.attributes).toHaveLength(3);

    // Use a more flexible approach for testing - expect.objectContaining ensures we match
    // the important fields without being strict about additional calculated fields
    expect(result.attributes[0]).toEqual(
      expect.objectContaining({
        name: 'Magic',
        description: 'Control over supernatural forces',
        minValue: 1,
        maxValue: 10,
        category: 'Supernatural',
        accepted: true,
      })
    );
    expect(result.attributes[1]).toEqual(
      expect.objectContaining({
        name: 'Medieval',
        description: 'Reflects the technological and social level',
        minValue: 1,
        maxValue: 10,
        category: 'Setting',
        accepted: true,
      })
    );
    expect(result.attributes[2]).toEqual(
      expect.objectContaining({
        name: 'Dragons',
        description: 'Presence and influence of dragons',
        minValue: 1,
        maxValue: 10,
        category: 'Creatures',
        accepted: true,
      })
    );

    expect(result.skills).toHaveLength(1);
    expect(result.skills[0]).toEqual(
      expect.objectContaining({
        name: 'Swordsmanship',
        description: 'Skill with bladed weapons',
        difficulty: 'medium',
        category: 'Combat',
        linkedAttributeNames: ['Strength'],
        accepted: true,
        baseValue: 5,
        minValue: 1,
        maxValue: 10,
      })
    );
  });

  test('rejects on AI failure rather than returning a stock list', async () => {
    mockGenerateContent.mockRejectedValue(new Error('AI service unavailable'));

    await expect(analyzeWorldDescription('Test description', 'player-key')).rejects.toThrow(
      'AI service unavailable'
    );
  });

  test('transforms AI response to correct format', async () => {
    const mockResponse = {
      content: JSON.stringify({
        attributes: [
          {
            name: 'Wisdom',
            description: 'Spiritual insight',
            // Missing minValue and maxValue
            category: 'Mental',
          },
        ],
        skills: [
          {
            name: 'Meditation',
            description: 'Inner peace and focus',
            // Missing difficulty
            category: 'Mental',
          },
        ],
      }),
    };

    mockGenerateContent.mockResolvedValue(mockResponse);

    const result = await analyzeWorldDescription('Test description', 'player-key');

    // Should have default values filled in
    expect(result.attributes[0].minValue).toBe(1);
    expect(result.attributes[0].maxValue).toBe(10);
    expect(result.attributes[0].accepted).toBe(true);

    expect(result.skills[0].difficulty).toBe('medium');
    expect(result.skills[0].accepted).toBe(true);
  });

  test('normalizes off-format values so the saved world passes validation', async () => {
    mockGenerateContent.mockResolvedValue({
      content: JSON.stringify({
        attributes: [{ name: 'Grit', minValue: '1', maxValue: '10' }],
        skills: [{ name: 'Ride', difficulty: 'Hard' }],
      }),
    });

    const result = await analyzeWorldDescription('Test description', 'player-key');

    expect(result.attributes[0]).toEqual(
      expect.objectContaining({ description: '', minValue: 1, maxValue: 10, baseValue: 5 })
    );
    expect(result.skills[0]).toEqual(
      expect.objectContaining({ description: '', difficulty: 'hard' })
    );
  });

  test('rejects when no provider key is available', async () => {
    await expect(analyzeWorldDescription('Test description', null)).rejects.toThrow(
      'API key is not configured'
    );
    expect(mockGenerateContent).not.toHaveBeenCalled();
  });

  test('rejects on network errors', async () => {
    mockGenerateContent.mockRejectedValue(new Error('Network error'));

    await expect(analyzeWorldDescription('Test description', 'player-key')).rejects.toThrow(
      'Network error'
    );
  });
});
