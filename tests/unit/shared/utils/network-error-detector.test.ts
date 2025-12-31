import { describe, it, expect } from 'vitest';
import {
  NetworkErrorDetector,
  ErrorType
} from '../../../../src/shared/utils/network-error-detector.js';

describe('NetworkErrorDetector', () => {
  describe('isNetworkError', () => {
    it('should detect ENOTFOUND (DNS failure)', () => {
      const error = new Error('getaddrinfo ENOTFOUND api.example.com');
      expect(NetworkErrorDetector.isNetworkError(error)).toBe(true);
    });

    it('should detect ECONNREFUSED (connection refused)', () => {
      const error = Object.assign(new Error('connect ECONNREFUSED'), {
        code: 'ECONNREFUSED'
      });
      expect(NetworkErrorDetector.isNetworkError(error)).toBe(true);
    });

    it('should detect ECONNRESET (connection reset)', () => {
      const error = Object.assign(new Error('read ECONNRESET'), {
        code: 'ECONNRESET'
      });
      expect(NetworkErrorDetector.isNetworkError(error)).toBe(true);
    });

    it('should detect EHOSTUNREACH (host unreachable)', () => {
      const error = Object.assign(new Error('connect EHOSTUNREACH'), {
        code: 'EHOSTUNREACH'
      });
      expect(NetworkErrorDetector.isNetworkError(error)).toBe(true);
    });

    it('should not detect timeout as network error', () => {
      const error = new Error('Request timeout');
      expect(NetworkErrorDetector.isNetworkError(error)).toBe(false);
    });

    it('should handle errors without code property', () => {
      const error = new Error('ENOTFOUND: name resolution failed');
      expect(NetworkErrorDetector.isNetworkError(error)).toBe(true);
    });

    it('should be case-insensitive', () => {
      const error = new Error('Network Unreachable');
      expect(NetworkErrorDetector.isNetworkError(error)).toBe(true);
    });
  });

  describe('isTimeoutError', () => {
    it('should detect timeout errors', () => {
      const error = new Error('Request timeout after 15s');
      expect(NetworkErrorDetector.isTimeoutError(error)).toBe(true);
    });

    it('should detect ETIMEDOUT error code', () => {
      const error = Object.assign(new Error('connect ETIMEDOUT'), {
        code: 'ETIMEDOUT'
      });
      expect(NetworkErrorDetector.isTimeoutError(error)).toBe(true);
    });

    it('should detect ESOCKETTIMEDOUT', () => {
      const error = Object.assign(new Error('read ESOCKETTIMEDOUT'), {
        code: 'ESOCKETTIMEDOUT'
      });
      expect(NetworkErrorDetector.isTimeoutError(error)).toBe(true);
    });

    it('should not detect network error as timeout', () => {
      const error = new Error('ECONNREFUSED');
      expect(NetworkErrorDetector.isTimeoutError(error)).toBe(false);
    });

    it('should be case-insensitive for timeout keywords', () => {
      const error = new Error('Request TIMED OUT after 10s');
      expect(NetworkErrorDetector.isTimeoutError(error)).toBe(true);
    });
  });

  describe('HTTP Status Checks', () => {
    it('should identify server errors (5xx)', () => {
      expect(NetworkErrorDetector.isServerError(500)).toBe(true);
      expect(NetworkErrorDetector.isServerError(502)).toBe(true);
      expect(NetworkErrorDetector.isServerError(503)).toBe(true);
      expect(NetworkErrorDetector.isServerError(599)).toBe(true);
    });

    it('should not identify 4xx as server error', () => {
      expect(NetworkErrorDetector.isServerError(400)).toBe(false);
      expect(NetworkErrorDetector.isServerError(404)).toBe(false);
      expect(NetworkErrorDetector.isServerError(429)).toBe(false);
    });

    it('should identify client errors (4xx)', () => {
      expect(NetworkErrorDetector.isClientError(400)).toBe(true);
      expect(NetworkErrorDetector.isClientError(401)).toBe(true);
      expect(NetworkErrorDetector.isClientError(404)).toBe(true);
      expect(NetworkErrorDetector.isClientError(499)).toBe(true);
    });

    it('should not identify 5xx as client error', () => {
      expect(NetworkErrorDetector.isClientError(500)).toBe(false);
      expect(NetworkErrorDetector.isClientError(503)).toBe(false);
    });

    it('should identify rate limited (429)', () => {
      expect(NetworkErrorDetector.isRateLimited(429)).toBe(true);
    });

    it('should not identify other 4xx as rate limited', () => {
      expect(NetworkErrorDetector.isRateLimited(400)).toBe(false);
      expect(NetworkErrorDetector.isRateLimited(401)).toBe(false);
    });
  });

  describe('classify', () => {
    it('should classify network error correctly', () => {
      const error = Object.assign(new Error('ECONNREFUSED'), {
        code: 'ECONNREFUSED'
      });
      const classification = NetworkErrorDetector.classify(error);

      expect(classification.type).toBe(ErrorType.NETWORK_ERROR);
      expect(classification.retryable).toBe(false);
      expect(classification.userMessage).toContain('网络连接失败');
    });

    it('should classify timeout error correctly', () => {
      const error = new Error('Request timeout');
      const classification = NetworkErrorDetector.classify(error);

      expect(classification.type).toBe(ErrorType.TIMEOUT);
      expect(classification.retryable).toBe(true);
      expect(classification.userMessage).toContain('超时');
    });

    it('should classify server error correctly', () => {
      const classification = NetworkErrorDetector.classify(
        new Error('Server error'),
        503
      );

      expect(classification.type).toBe(ErrorType.SERVER_ERROR);
      expect(classification.retryable).toBe(true);
      expect(classification.userMessage).toContain('暂时不可用');
    });

    it('should classify client error correctly', () => {
      const classification = NetworkErrorDetector.classify(
        new Error('Bad request'),
        400
      );

      expect(classification.type).toBe(ErrorType.CLIENT_ERROR);
      expect(classification.retryable).toBe(false);
      expect(classification.userMessage).toContain('请求参数');
    });

    it('should classify rate limited correctly', () => {
      const classification = NetworkErrorDetector.classify(
        new Error('Too many requests'),
        429
      );

      expect(classification.type).toBe(ErrorType.RATE_LIMITED);
      expect(classification.retryable).toBe(true);
      expect(classification.userMessage).toContain('频繁');
    });

    it('should prioritize HTTP status over error type', () => {
      const timeoutError = new Error('Request timeout');
      // 但是返回 500 状态码，应该归类为服务错误
      const classification = NetworkErrorDetector.classify(timeoutError, 500);

      expect(classification.type).toBe(ErrorType.SERVER_ERROR);
      expect(classification.retryable).toBe(true);
    });
  });

  describe('shouldRetry', () => {
    it('should allow retry for server errors', () => {
      expect(NetworkErrorDetector.shouldRetry(
        new Error('Server error'),
        503
      )).toBe(true);
    });

    it('should allow retry for timeouts', () => {
      const error = new Error('Request timeout');
      expect(NetworkErrorDetector.shouldRetry(error)).toBe(true);
    });

    it('should not allow retry for network errors', () => {
      const error = Object.assign(new Error('ECONNREFUSED'), {
        code: 'ECONNREFUSED'
      });
      expect(NetworkErrorDetector.shouldRetry(error)).toBe(false);
    });

    it('should not allow retry for client errors', () => {
      expect(NetworkErrorDetector.shouldRetry(
        new Error('Bad request'),
        400
      )).toBe(false);
    });
  });

  describe('getUserMessage', () => {
    it('should return appropriate message for network errors', () => {
      const error = Object.assign(new Error('ECONNREFUSED'), {
        code: 'ECONNREFUSED'
      });
      const message = NetworkErrorDetector.getUserMessage(error);

      expect(message).toContain('网络连接失败');
      expect(message).toContain('检查网络连接');
    });

    it('should return appropriate message for timeouts', () => {
      const error = new Error('Request timeout');
      const message = NetworkErrorDetector.getUserMessage(error);

      expect(message).toContain('超时');
      expect(message).toContain('重试');
    });

    it('should return appropriate message for server errors', () => {
      const message = NetworkErrorDetector.getUserMessage(
        new Error('Server error'),
        503
      );

      expect(message).toContain('暂时不可用');
      expect(message).toContain('重试');
    });
  });

  describe('extractRetryAfter', () => {
    it('should extract retry-after from seconds', () => {
      const result = NetworkErrorDetector.extractRetryAfter('60');
      expect(result).toBe(60000); // 60 seconds = 60000 ms
    });

    it('should extract retry-after from number', () => {
      const result = NetworkErrorDetector.extractRetryAfter(30);
      expect(result).toBe(30000); // 30 seconds = 30000 ms
    });

    it('should extract retry-after from HTTP date', () => {
      const futureDate = new Date(Date.now() + 120000); // 2 minutes in the future
      const result = NetworkErrorDetector.extractRetryAfter(
        futureDate.toUTCString()
      );

      expect(result).toBeDefined();
      expect(result).toBeGreaterThan(0);
      expect(result).toBeLessThanOrEqual(120000);
    });

    it('should return undefined for invalid input', () => {
      expect(NetworkErrorDetector.extractRetryAfter(undefined)).toBeUndefined();
      expect(NetworkErrorDetector.extractRetryAfter(null as any)).toBeUndefined();
      expect(NetworkErrorDetector.extractRetryAfter('invalid')).toBeUndefined();
    });

    it('should return 0 for past dates', () => {
      const pastDate = new Date(Date.now() - 60000); // 1 minute in the past
      const result = NetworkErrorDetector.extractRetryAfter(
        pastDate.toUTCString()
      );

      expect(result).toBe(0);
    });
  });

  describe('Story 5.3 Integration', () => {
    it('should classify and recommend no retry for network errors', () => {
      const networkError = Object.assign(
        new Error('Cannot reach host'),
        {
          code: 'EHOSTUNREACH'
        }
      );

      const classification = NetworkErrorDetector.classify(networkError);

      expect(classification.type).toBe(ErrorType.NETWORK_ERROR);
      expect(classification.retryable).toBe(false);
      expect(classification.userMessage).toContain('网络连接失败');
      expect(classification.technicalDetails).toContain('Cannot reach host');
    });

    it('should classify and recommend retry for server errors', () => {
      const classification = NetworkErrorDetector.classify(
        new Error('Bad Gateway'),
        502
      );

      expect(classification.type).toBe(ErrorType.SERVER_ERROR);
      expect(classification.retryable).toBe(true);
      expect(classification.userMessage).toContain('暂时不可用');
      expect(classification.userMessage).toContain('重试');
    });

    it('should distinguish between all error categories', () => {
      const testCases = [
        {
          error: Object.assign(new Error('ECONNREFUSED'), {
            code: 'ECONNREFUSED'
          }),
          httpStatus: undefined,
          expectedType: ErrorType.NETWORK_ERROR,
          expectedRetryable: false
        },
        {
          error: new Error('Request timeout'),
          httpStatus: undefined,
          expectedType: ErrorType.TIMEOUT,
          expectedRetryable: true
        },
        {
          error: new Error('Server error'),
          httpStatus: 500,
          expectedType: ErrorType.SERVER_ERROR,
          expectedRetryable: true
        },
        {
          error: new Error('Invalid request'),
          httpStatus: 400,
          expectedType: ErrorType.CLIENT_ERROR,
          expectedRetryable: false
        },
        {
          error: new Error('Too many requests'),
          httpStatus: 429,
          expectedType: ErrorType.RATE_LIMITED,
          expectedRetryable: true
        }
      ];

      testCases.forEach(({ error, httpStatus, expectedType, expectedRetryable }) => {
        const classification = NetworkErrorDetector.classify(error, httpStatus);
        expect(classification.type).toBe(expectedType);
        expect(classification.retryable).toBe(expectedRetryable);
      });
    });
  });
});
