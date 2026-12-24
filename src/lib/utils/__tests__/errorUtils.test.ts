/**
 * Tests for error utility functions
 */

import {
  ErrorType,
  isRetryableError,
  getUserFriendlyError,
  formatPlainLanguageError,
  createStoreError
} from '../errorUtils';

// A stream abort arrives as a DOM AbortError. Its message carries none of the
// words the message patterns look for, so name is the only usable signal.
function streamAbortError(): Error {
  const error = new Error('BodyStreamBuffer was aborted');
  error.name = 'AbortError';
  return error;
}

// AbortSignal.timeout raises a TimeoutError whose message carries both "aborted"
// and "timeout", so it is the case that tells the two branches apart.
function signalTimeoutError(): Error {
  const error = new Error('The operation was aborted due to timeout');
  error.name = 'TimeoutError';
  return error;
}

describe('errorUtils', () => {
  describe('isRetryableError', () => {
    it('should return true for network errors', () => {
      const error = new Error('network connection failed');
      expect(isRetryableError(error)).toBe(true);
    });

    it('should return true for timeout errors', () => {
      const error = new Error('request timeout exceeded');
      expect(isRetryableError(error)).toBe(true);
    });

    it('should return true for 429 rate limit errors', () => {
      const error = new Error('429 too many requests');
      expect(isRetryableError(error)).toBe(true);
    });

    it('should return true for rate limit errors', () => {
      const error = new Error('rate limit exceeded');
      expect(isRetryableError(error)).toBe(true);
    });

    it('should return true for a stream abort', () => {
      expect(isRetryableError(streamAbortError())).toBe(true);
    });

    it('should return false for auth errors', () => {
      const error = new Error('401 unauthorized');
      expect(isRetryableError(error)).toBe(false);
    });

    it('should return false for missing API key errors', () => {
      expect(isRetryableError(new Error('API key not configured'))).toBe(false);
      expect(isRetryableError(new Error('412 Precondition Failed'))).toBe(false);
    });

    it('should return false for validation errors', () => {
      const error = new Error('invalid input data');
      expect(isRetryableError(error)).toBe(false);
    });

    it('should return false for generic errors', () => {
      const error = new Error('something went wrong');
      expect(isRetryableError(error)).toBe(false);
    });
  });

  describe('getUserFriendlyError', () => {
    it('should map network errors with generic message', () => {
      const error = new Error('network connection failed');
      const result = getUserFriendlyError(error);

      expect(result.title).toBe('Connection Problem');
      expect(result.message).toBe('Unable to connect. Please check your internet connection.');
      expect(result.retryable).toBe(true);
      expect(result.type).toBe(ErrorType.NETWORK);
      expect(result.actionLabel).toBe('Try Again');
    });

    it('should map timeout errors with generic message', () => {
      const error = new Error('request timeout');
      const result = getUserFriendlyError(error);

      expect(result.title).toBe('Request Timed Out');
      expect(result.message).toBe('The request is taking too long. Try again.');
      expect(result.retryable).toBe(true);
      expect(result.type).toBe(ErrorType.NETWORK);
      expect(result.actionLabel).toBe('Try Again');
    });

    it('should map a stream abort to the network branch', () => {
      const result = getUserFriendlyError(streamAbortError());

      expect(result.type).toBe(ErrorType.NETWORK);
      expect(result.retryable).toBe(true);
      expect(result.actionLabel).toBe('Try Again');
    });

    it.each(['Failed to fetch', 'Load failed'])(
      'should map the browser fetch failure "%s" to the network branch',
      (text) => {
        const error = new TypeError(text);
        const result = getUserFriendlyError(error);

        expect(result.title).toBe('Connection Problem');
        expect(result.type).toBe(ErrorType.NETWORK);
        expect(result.retryable).toBe(true);
        expect(isRetryableError(error)).toBe(true);
      }
    );

    it('should not treat a non-TypeError "load failed" as a network failure', () => {
      const error = new Error('Failed to load saved state');
      const loadFailed = new Error('Load failed');

      expect(isRetryableError(error)).toBe(false);
      expect(getUserFriendlyError(error).type).not.toBe(ErrorType.NETWORK);
      expect(isRetryableError(loadFailed)).toBe(false);
      expect(getUserFriendlyError(loadFailed).type).not.toBe(ErrorType.NETWORK);
    });

    it('should keep a signal timeout on the timeout branch', () => {
      const result = getUserFriendlyError(signalTimeoutError());

      expect(result.title).toBe('Request Timed Out');
      expect(result.severity).toBe('warning');
      expect(result.type).toBe(ErrorType.NETWORK);
      expect(result.retryable).toBe(true);
    });

    it('should map 429 rate limit errors with generic message', () => {
      const error = new Error('429 rate limit exceeded');
      const result = getUserFriendlyError(error);

      expect(result.title).toBe('Too Many Requests');
      expect(result.message).toBe('Too many requests. Please wait a moment before trying again.');
      expect(result.retryable).toBe(true);
      expect(result.type).toBe(ErrorType.SERVICE);
      expect(result.actionLabel).toBe('Try Again Later');
    });

    it('should map rate limit text errors with generic message', () => {
      const error = new Error('rate limit exceeded');
      const result = getUserFriendlyError(error);

      expect(result.title).toBe('Too Many Requests');
      expect(result.message).toBe('Too many requests. Please wait a moment before trying again.');
      expect(result.retryable).toBe(true);
      expect(result.type).toBe(ErrorType.SERVICE);
    });

    it('should map 401 auth errors with generic message', () => {
      const error = new Error('401 unauthorized');
      const result = getUserFriendlyError(error);

      expect(result.title).toBe('Authentication Error');
      expect(result.message).toBe('Authentication failed. Please check your credentials.');
      expect(result.retryable).toBe(false);
      expect(result.type).toBe(ErrorType.AUTH);
    });

    it('should map unauthorized text errors with generic message', () => {
      const error = new Error('unauthorized access');
      const result = getUserFriendlyError(error);

      expect(result.title).toBe('Authentication Error');
      expect(result.message).toBe('Authentication failed. Please check your credentials.');
      expect(result.retryable).toBe(false);
      expect(result.type).toBe(ErrorType.AUTH);
    });

    it('should map missing API key errors to provider setup guidance', () => {
      const cases = [
        new Error('API key not configured'),
        new Error('412 Precondition Failed: API key not configured'),
        new Error('no api key configured for this provider'),
      ];

      for (const error of cases) {
        const result = getUserFriendlyError(error);
        expect(result.title).toBe('API Key Required');
        expect(result.message).toBe('No API key configured for this provider.');
        expect(result.suggestion).toBe('Add your API key in Settings > Provider Setup to play.');
        expect(result.retryable).toBe(false);
        expect(result.type).toBe(ErrorType.AUTH);
        expect(result.severity).toBe('critical');
      }
    });

    it('should map validation errors with generic message', () => {
      const error = new Error('validation failed: invalid email');
      const result = getUserFriendlyError(error);

      expect(result.title).toBe('Check Your Input');
      expect(result.message).toBe("Some of what you entered doesn't look right.");
      expect(result.retryable).toBe(false);
      expect(result.type).toBe(ErrorType.VALIDATION);
    });

    it('should map 400 bad request errors with generic message', () => {
      const error = new Error('400 bad request');
      const result = getUserFriendlyError(error);

      expect(result.title).toBe('Check Your Input');
      expect(result.message).toBe("Some of what you entered doesn't look right.");
      expect(result.retryable).toBe(false);
      expect(result.type).toBe(ErrorType.VALIDATION);
    });

    it('should map invalid errors with generic message', () => {
      const error = new Error('invalid data format');
      const result = getUserFriendlyError(error);

      expect(result.title).toBe('Check Your Input');
      expect(result.message).toBe("Some of what you entered doesn't look right.");
      expect(result.retryable).toBe(false);
      expect(result.type).toBe(ErrorType.VALIDATION);
    });

    it('should map malformed errors with generic message', () => {
      const error = new Error('malformed request');
      const result = getUserFriendlyError(error);

      expect(result.title).toBe('Check Your Input');
      expect(result.message).toBe("Some of what you entered doesn't look right.");
      expect(result.retryable).toBe(false);
      expect(result.type).toBe(ErrorType.VALIDATION);
    });

    it('should map unknown errors with generic message', () => {
      const error = new Error('something unexpected happened');
      const result = getUserFriendlyError(error);

      expect(result.title).toBe('Something Went Wrong');
      expect(result.message).toBe("That didn't work.");
      expect(result.type).toBe(ErrorType.UNKNOWN);
      expect(result.actionLabel).toBe('Try Again');
    });

    it('should not expose raw error details in generic handler', () => {
      const error = new Error('/secret/path/file.ts: Database connection failed with internal error');
      const result = getUserFriendlyError(error);

      // Should not contain sensitive details
      expect(result.message).not.toContain('/secret/path');
      expect(result.message).not.toContain('Database');
      expect(result.message).not.toContain('internal error');
    });

    it('should determine retryability for unknown errors', () => {
      const retryableError = new Error('network issue occurred');
      const nonRetryableError = new Error('generic failure');

      expect(getUserFriendlyError(retryableError).retryable).toBe(true);
      expect(getUserFriendlyError(nonRetryableError).retryable).toBe(false);
    });
  });

  describe('getUserFriendlyError severity and suggestions', () => {
    it('should classify auth failures as critical', () => {
      const result = getUserFriendlyError(new Error('401 unauthorized'));
      expect(result.severity).toBe('critical');
      expect(result.suggestion).toBeTruthy();
    });

    it('should classify network errors as error severity', () => {
      const result = getUserFriendlyError(new Error('network connection failed'));
      expect(result.severity).toBe('error');
    });

    it('should classify timeout, rate-limit and validation as warning', () => {
      expect(getUserFriendlyError(new Error('request timeout')).severity).toBe('warning');
      expect(getUserFriendlyError(new Error('429 rate limit')).severity).toBe('warning');
      expect(getUserFriendlyError(new Error('invalid input')).severity).toBe('warning');
    });

    it('should default unknown errors to error severity', () => {
      expect(getUserFriendlyError(new Error('boom')).severity).toBe('error');
    });

    it('should include a plain-language suggestion for every mapped type', () => {
      const cases = [
        'network down',
        'request timeout',
        '429 rate limit',
        '401 unauthorized',
        'api key not configured',
        'invalid input',
        'totally unexpected',
      ];

      for (const message of cases) {
        const result = getUserFriendlyError(new Error(message));
        expect(typeof result.suggestion).toBe('string');
        expect(result.suggestion!.length).toBeGreaterThan(0);
      }
    });
  });

  describe('createStoreError', () => {
    it('should create error with default values', () => {
      const error = createStoreError('Not Found', 'The item could not be found');

      expect(error.title).toBe('Not Found');
      expect(error.message).toBe('The item could not be found');
      expect(error.type).toBe(ErrorType.VALIDATION);
      expect(error.retryable).toBe(false);
      expect(error.severity).toBe('error');
    });

    it('should accept custom severity and suggestion', () => {
      const error = createStoreError(
        'Heads Up',
        'A minor issue occurred',
        ErrorType.VALIDATION,
        false,
        { severity: 'warning', suggestion: 'Double-check your input.' }
      );

      expect(error.severity).toBe('warning');
      expect(error.suggestion).toBe('Double-check your input.');
    });

    it('should create error with custom type', () => {
      const error = createStoreError(
        'Service Error',
        'The service is unavailable',
        ErrorType.SERVICE,
        true
      );

      expect(error.title).toBe('Service Error');
      expect(error.message).toBe('The service is unavailable');
      expect(error.type).toBe(ErrorType.SERVICE);
      expect(error.retryable).toBe(true);
    });

    it('should create error with network type', () => {
      const error = createStoreError(
        'Connection Failed',
        'Could not connect to server',
        ErrorType.NETWORK,
        true
      );

      expect(error.type).toBe(ErrorType.NETWORK);
      expect(error.retryable).toBe(true);
    });
  });

  describe('formatPlainLanguageError', () => {
    it('formats Payload too large into plain language with actionable next step', () => {
      const formatted = formatPlainLanguageError(new Error('Payload too large'));
      expect(formatted).toBe(
        "Couldn't generate this content because the input is too large. Try shortening your physical description or prompt and try again."
      );
    });

    it('formats rate limit into plain language with actionable next step', () => {
      const formatted = formatPlainLanguageError(new Error('429 rate limit exceeded'));
      expect(formatted).toContain('Too many requests');
      expect(formatted).toContain('Wait a minute or so before trying again');
    });

    it('formats missing API key error into plain language with setup guidance', () => {
      const formatted = formatPlainLanguageError(new Error('API key not configured'));
      expect(formatted).toContain('No API key configured for this provider');
      expect(formatted).toContain('Add your API key in Settings > Provider Setup to play');
    });

    it('formats generic error into plain language message and suggestion', () => {
      const formatted = formatPlainLanguageError(new Error('Unknown server crash'));
      expect(formatted).toContain("That didn't work");
      expect(formatted).toContain('try reloading the page');
    });
  });

  // Note: createAPIErrorResponse now lives in its own module (it needs a
  // transport, and errorUtils stays a pure leaf) — see its colocated test.
});
