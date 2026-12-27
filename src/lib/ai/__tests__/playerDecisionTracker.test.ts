/**
 * MVP-level tests for PlayerDecisionTracker
 * Focus on core functionality: tracking and analyzing player choice patterns
 */

import { PlayerDecisionTracker } from '../playerDecisionTracker';
import { ChoiceTypePreference } from '@/types/personalization.types';
import { StorageStatus } from '@/lib/storage/resilientStorage';
import {
  _resetStorageStatusForTesting,
  _setStorageStatusForTesting,
} from '@/state/persistence';

describe('PlayerDecisionTracker - MVP Tests', () => {
  let tracker: PlayerDecisionTracker;

  beforeEach(() => {
    tracker = new PlayerDecisionTracker({
      storageKey: 'test_narraitor_decisions' // Use test storage key
    });
    tracker.clearDecisions(); // Start fresh for each test
  });

  describe('Core Decision Tracking', () => {

    test('retrieves decisions by session', () => {
      tracker.recordDecision('Test 1', 'Choice 1', 'helpful', 'session-1', 'world-1');
      tracker.recordDecision('Test 2', 'Choice 2', 'diplomatic', 'session-2', 'world-1');
      
      const sessionDecisions = tracker.getSessionDecisions('session-1');
      
      expect(sessionDecisions).toHaveLength(1);
      expect(sessionDecisions[0].choiceType).toBe('helpful');
    });

    test('retrieves decisions by world', () => {
      tracker.recordDecision('Test 1', 'Choice 1', 'helpful', 'session-1', 'world-1');
      tracker.recordDecision('Test 2', 'Choice 2', 'diplomatic', 'session-1', 'world-2');
      
      const worldDecisions = tracker.getWorldDecisions('world-1');
      
      expect(worldDecisions).toHaveLength(1);
      expect(worldDecisions[0].choiceType).toBe('helpful');
    });

    test('finds decisions for a real-length session id', () => {
      const worldId = 'world-' + 'a'.repeat(40);
      const sessionId = `session-${worldId}-character-${'b'.repeat(30)}-1700000000000`;
      expect(sessionId.length).toBeGreaterThan(50);

      tracker.recordDecision('Test 1', 'Choice 1', 'helpful', sessionId, worldId);

      expect(tracker.getSessionDecisions(sessionId)).toHaveLength(1);
      expect(tracker.getWorldDecisions(worldId)).toHaveLength(1);
      tracker.clearSessionDecisions(sessionId);
      expect(tracker.getAllDecisions()).toHaveLength(0);
    });

    test('isolates decisions by session in getRelevantDecisions', () => {
      tracker.recordDecision('Test 1', 'Choice 1', 'helpful', 'session-1', 'world-1');
      
      const relevant = tracker.getRelevantDecisions(
        { worldId: 'world-1', sessionId: 'session-2' },
        10,
        { worldId: 'world-1', sessionId: 'session-2' }
      );
      
      expect(relevant).toHaveLength(0);
    });
  });

  describe('Choice Pattern Analysis', () => {
    test('identifies dominant choice types', () => {
      // Record multiple helpful decisions
      tracker.recordDecision('Test 1', 'Help', 'helpful', 'session-1', 'world-1');
      tracker.recordDecision('Test 2', 'Assist', 'helpful', 'session-1', 'world-1');
      tracker.recordDecision('Test 3', 'Aid', 'helpful', 'session-1', 'world-1');
      tracker.recordDecision('Test 4', 'Negotiate', 'diplomatic', 'session-1', 'world-1');

      const analysis = tracker.analyzeChoicePatterns();

      expect(analysis.dominantChoiceTypes[0]).toBe('helpful');
      expect(analysis.choiceDistribution.helpful).toBe(3);
      expect(analysis.choiceDistribution.diplomatic).toBe(1);
    });

    test('calculates pattern strength', () => {
      // Record consistent choices
      tracker.recordDecision('Test 1', 'Help', 'helpful', 'session-1', 'world-1');
      tracker.recordDecision('Test 2', 'Help', 'helpful', 'session-1', 'world-1');
      tracker.recordDecision('Test 3', 'Help', 'helpful', 'session-1', 'world-1');

      const analysis = tracker.analyzeChoicePatterns();

      expect(analysis.patternStrength).toBeGreaterThan(50); // Strong pattern
    });

    test('handles mixed choice patterns', () => {
      const choiceTypes: ChoiceTypePreference[] = ['helpful', 'diplomatic', 'aggressive', 'stealthy'];
      
      choiceTypes.forEach((type, index) => {
        tracker.recordDecision(`Test ${index}`, `Choice ${index}`, type, 'session-1', 'world-1');
      });

      const analysis = tracker.analyzeChoicePatterns();

      expect(analysis.dominantChoiceTypes).toHaveLength(4);
      expect(analysis.patternStrength).toBeLessThan(50); // Weak pattern due to variety
    });
  });

  describe('MVP Acceptance Criteria', () => {
    test('supports narrative personalization by tracking preferences', () => {
      // Simulate player making consistent diplomatic choices
      tracker.recordDecision('Conflict 1', 'Negotiate', 'diplomatic', 'session-1', 'world-1');
      tracker.recordDecision('Conflict 2', 'Talk it out', 'diplomatic', 'session-1', 'world-1');
      tracker.recordDecision('Conflict 3', 'Find compromise', 'diplomatic', 'session-1', 'world-1');

      const recentDecisions = tracker.getRecentDecisions(7);
      const analysis = tracker.analyzeChoicePatterns(recentDecisions);

      // Should identify diplomatic preference
      expect(analysis.dominantChoiceTypes).toContain('diplomatic');
      expect(analysis.choiceDistribution.diplomatic).toBeGreaterThan(0);
      
      // This data can be used for narrative personalization
      expect(recentDecisions).toHaveLength(3);
      expect(recentDecisions.every(d => d.choiceType === 'diplomatic')).toBe(true);
    });

    test('preserves context for narrative continuity', () => {
      const decision = tracker.recordDecision(
        'You encounter a guard',
        'Show identification',
        'lawful',
        'session-1',
        'world-1',
        {
          location: 'Museum Entrance',
          situation: 'Trying to enter restricted area',
          charactersPresent: ['security guard', 'curator']
        }
      );

      expect(decision.context.location).toBe('Museum Entrance');
      expect(decision.context.situation).toBe('Trying to enter restricted area');
      expect(decision.context.charactersPresent).toContain('security guard');
    });
  });

  describe('Input Validation', () => {
    test('validates required fields', () => {
      expect(() => {
        tracker.recordDecision('', 'Valid choice', 'helpful', 'session-1', 'world-1');
      }).toThrow('Decision prompt is required');

      expect(() => {
        tracker.recordDecision('Valid prompt', '', 'helpful', 'session-1', 'world-1');
      }).toThrow('Choice text is required');

      expect(() => {
        tracker.recordDecision('Valid prompt', 'Valid choice', 'invalid' as ChoiceTypePreference, 'session-1', 'world-1');
      }).toThrow('Invalid choice type');
    });

    test('sanitizes malicious input', () => {
      const decision = tracker.recordDecision(
        'Prompt with <script>alert("xss")</script> & innkeeper\'s choice',
        'Choice with "quotes", innkeeper\'s & symbols',
        'helpful',
        'session-1',
        'world-1',
        {
          location: 'Evil<script>location</script>',
          situation: 'Dangerous & "situation"',
          charactersPresent: ['Good character', 'Evil<script>char</script>', 'Normal & safe']
        }
      );

      // Strips dangerous HTML angle brackets
      expect(decision.prompt).not.toContain('<');
      expect(decision.prompt).not.toContain('>');
      expect(decision.choiceText).not.toContain('<');
      expect(decision.choiceText).not.toContain('>');
      expect(decision.context.location).not.toContain('<');
      expect(decision.context.location).not.toContain('>');
      expect(decision.context.charactersPresent?.[1]).not.toContain('<');
      expect(decision.context.charactersPresent?.[1]).not.toContain('>');

      // Preserves quotes, apostrophes, and ampersands
      expect(decision.prompt).toContain('"');
      expect(decision.prompt).toContain("'");
      expect(decision.prompt).toContain('&');
      expect(decision.choiceText).toContain('"');
      expect(decision.choiceText).toContain("'");
      expect(decision.choiceText).toContain('&');
      expect(decision.context.situation).toContain('&');
      expect(decision.context.situation).toContain('"');
      
      // Should still contain safe content
      expect(decision.prompt).toContain('Prompt with');
      expect(decision.choiceText).toContain('Choice with');
      expect(decision.context.location).toContain('Evil');
      expect(decision.context.charactersPresent).toContain('Good character');
    });

    test('limits input lengths', () => {
      const longString = 'a'.repeat(1000);
      
      const decision = tracker.recordDecision(
        longString,
        longString,
        'helpful',
        'session-1',
        'world-1'
      );

      expect(decision.prompt.length).toBeLessThanOrEqual(500);
      expect(decision.choiceText.length).toBeLessThanOrEqual(300);
    });
  });

  describe('Edge Cases', () => {
    test('handles empty decision history', () => {
      const analysis = tracker.analyzeChoicePatterns();

      expect(analysis.dominantChoiceTypes).toHaveLength(0);
      expect(analysis.patternStrength).toBe(0);
      expect(Object.keys(analysis.choiceDistribution)).toHaveLength(0);
    });


    test('clears session decisions correctly', () => {
      tracker.recordDecision('Test 1', 'Choice 1', 'helpful', 'session-1', 'world-1');
      tracker.recordDecision('Test 2', 'Choice 2', 'helpful', 'session-2', 'world-1');

      tracker.clearSessionDecisions('session-1');

      expect(tracker.getSessionDecisions('session-1')).toHaveLength(0);
      expect(tracker.getSessionDecisions('session-2')).toHaveLength(1);
    });
  });

  describe('updateDecisionChoiceType', () => {
    test('updates the choice type of an existing decision and returns true', () => {
      const decision = tracker.recordDecision('Prompt', 'Sneak past', 'neutral', 'session-1', 'world-1');
      const updated = tracker.updateDecisionChoiceType(decision.id, 'stealthy');

      expect(updated).toBe(true);
      const sessionDecisions = tracker.getSessionDecisions('session-1');
      expect(sessionDecisions[0].choiceType).toBe('stealthy');
    });

    test('returns false when decision ID is not found', () => {
      const updated = tracker.updateDecisionChoiceType('non-existent-id', 'diplomatic');
      expect(updated).toBe(false);
    });

    test('throws error when updated choice type is invalid', () => {
      const decision = tracker.recordDecision('Prompt', 'Action', 'neutral', 'session-1', 'world-1');
      expect(() => {
        tracker.updateDecisionChoiceType(decision.id, 'invalid-type' as ChoiceTypePreference);
      }).toThrow('Invalid choice type: invalid-type');
    });
  });

  describe('two tabs sharing one storage', () => {
    test('a choice in an older tab keeps the history a newer tab saved', () => {
      const config = { storageKey: 'test_narraitor_decisions_tabs' };
      localStorage.removeItem(config.storageKey);
      const olderTab = new PlayerDecisionTracker(config);
      const newerTab = new PlayerDecisionTracker(config);

      for (let i = 1; i <= 3; i++) {
        newerTab.recordDecision(`Prompt ${i}`, `Choice ${i}`, 'helpful', 'session-1', 'world-1');
      }
      olderTab.recordDecision('Prompt 4', 'Choice 4', 'helpful', 'session-1', 'world-1');

      const reloaded = new PlayerDecisionTracker(config);
      expect(reloaded.getAllDecisions()).toHaveLength(4);
    });

    test('a tab that has stopped saving does not write the choice history', () => {
      const config = { storageKey: 'test_narraitor_decisions_stopped' };
      localStorage.removeItem(config.storageKey);
      const olderTab = new PlayerDecisionTracker(config);
      const newerTab = new PlayerDecisionTracker(config);

      for (let i = 1; i <= 3; i++) {
        newerTab.recordDecision(`Prompt ${i}`, `Choice ${i}`, 'helpful', 'session-1', 'world-1');
      }
      _setStorageStatusForTesting(StorageStatus.STALE);
      try {
        olderTab.recordDecision('Prompt 4', 'Choice 4', 'helpful', 'session-1', 'world-1');
        olderTab.clearSessionDecisions('session-1');
      } finally {
        _resetStorageStatusForTesting();
      }

      const reloaded = new PlayerDecisionTracker(config);
      expect(reloaded.getAllDecisions()).toHaveLength(3);
    });
  });
});
