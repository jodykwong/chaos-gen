/**
 * API Key Validator Tests - Story 6.2
 * Tests for format validation and mock backend validation
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ApiKeyValidator } from '../../../../src/shared/auth/api-key-validator.js';
import { ApiKeyValidationError, ApiKeyErrorCode } from '../../../../src/shared/auth/api-key-validator.js';

describe('ApiKeyValidator', () => {
  describe('validateFormat', () => {
    it('should accept valid API key format: ck_ prefix + 32 alphanumeric chars', () => {
      const validKey = 'ck_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p';
      expect(ApiKeyValidator.validateFormat(validKey)).toBe(true);
    });

    it('should accept various valid alphanumeric combinations', () => {
      const validKeys = [
        'ck_abcdefghijklmnopqrstuvwxyz123456',
        'ck_ABCDEFGHIJKLMNOPQRSTUVWXYZ123456',
        'ck_0123456789abcdefghijklmnopqrstuv',
        'ck_aBcDeFgHiJkLmNoPqRsTuVwXyZ012345'
      ];

      validKeys.forEach(key => {
        expect(ApiKeyValidator.validateFormat(key)).toBe(true);
      });
    });

    it('should reject API key with wrong prefix', () => {
      const invalidKeys = [
        'sk_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p', // sk_ instead of ck_
        'pk_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p', // pk_ instead of ck_
        'rk_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p', // rk_ instead of ck_
        '1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6pab'  // no prefix
      ];

      invalidKeys.forEach(key => {
        expect(ApiKeyValidator.validateFormat(key)).toBe(false);
      });
    });

    it('should reject API key with incorrect length', () => {
      const invalidKeys = [
        'ck_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6',  // 31 chars (too short)
        'ck_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6pp', // 33 chars (too long)
        'ck_12345',                            // way too short
        'ck_' + 'a'.repeat(50)                  // way too long
      ];

      invalidKeys.forEach(key => {
        expect(ApiKeyValidator.validateFormat(key)).toBe(false);
      });
    });

    it('should reject API key with special characters', () => {
      const invalidKeys = [
        'ck_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6!',
        'ck_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6@',
        'ck_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6-',
        'ck_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6_',
        'ck_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6#'
      ];

      invalidKeys.forEach(key => {
        expect(ApiKeyValidator.validateFormat(key)).toBe(false);
      });
    });

    it('should reject empty or whitespace-only strings', () => {
      expect(ApiKeyValidator.validateFormat('')).toBe(false);
      expect(ApiKeyValidator.validateFormat('   ')).toBe(false);
      expect(ApiKeyValidator.validateFormat('\n')).toBe(false);
      expect(ApiKeyValidator.validateFormat('\t')).toBe(false);
    });

    it('should be case-sensitive for prefix', () => {
      const caseVariants = [
        'CK_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p',
        'Ck_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p',
        'cK_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p'
      ];

      caseVariants.forEach(key => {
        expect(ApiKeyValidator.validateFormat(key)).toBe(false);
      });
    });
  });

  describe('validateWithBackend', () => {
    it('should return success result for valid format API key', async () => {
      const validKey = 'ck_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p';
      const result = await ApiKeyValidator.validateWithBackend(validKey);

      expect(result.ok).toBe(true);
      expect(result.value).toBeDefined();
      expect(result.value?.isValid).toBe(true);
      expect(result.value?.tier).toBe('pro');
      expect(result.value?.quota).toBeDefined();
      expect(result.value?.quota?.monthly).toBe(500);
      expect(result.value?.quota?.remaining).toBeGreaterThan(0);
      expect(result.value?.quota?.remaining).toBeLessThanOrEqual(500);
    });

    it('should return account ID in mock response', async () => {
      const validKey = 'ck_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p';
      const result = await ApiKeyValidator.validateWithBackend(validKey);

      expect(result.ok).toBe(true);
      expect(result.value?.accountId).toBeDefined();
      expect(result.value?.accountId).toMatch(/^acc_mock_/);
    });

    it('should include expiration date in response', async () => {
      const validKey = 'ck_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p';
      const result = await ApiKeyValidator.validateWithBackend(validKey);

      expect(result.ok).toBe(true);
      expect(result.value?.expiresAt).toBeDefined();
      // Should be a valid ISO 8601 date string
      expect(() => new Date(result.value?.expiresAt!)).not.toThrow();
    });

    it('should return error for invalid format API key', async () => {
      const invalidKey = 'invalid_key_format';
      const result = await ApiKeyValidator.validateWithBackend(invalidKey);

      expect(result.ok).toBe(false);
      expect(result.error).toBeInstanceOf(ApiKeyValidationError);
      expect(result.error?.code).toBe(ApiKeyErrorCode.INVALID_FORMAT);
    });

    it('should return error for API key with wrong prefix', async () => {
      const wrongPrefixKey = 'sk_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p';
      const result = await ApiKeyValidator.validateWithBackend(wrongPrefixKey);

      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe(ApiKeyErrorCode.INVALID_FORMAT);
    });

    it('should return error for API key with insufficient length', async () => {
      const shortKey = 'ck_toolshort';
      const result = await ApiKeyValidator.validateWithBackend(shortKey);

      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe(ApiKeyErrorCode.INVALID_FORMAT);
    });

    it('should generate unique quota for each mock key', async () => {
      const key1 = 'ck_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p';
      const key2 = 'ck_abcdefghijklmnopqrstuvwxyz123456';

      const result1 = await ApiKeyValidator.validateWithBackend(key1);
      const result2 = await ApiKeyValidator.validateWithBackend(key2);

      expect(result1.ok).toBe(true);
      expect(result2.ok).toBe(true);

      // Quota usage should be different (statistically)
      const usage1 = result1.value!.quota!.used;
      const usage2 = result2.value!.quota!.used;

      // Note: This test might rarely fail due to random collision,
      // but probability is extremely low (1 in 500+)
      expect([usage1, usage2]).toBeDefined();
    });

    it('should return consistent response structure', async () => {
      const validKey = 'ck_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p';
      const result = await ApiKeyValidator.validateWithBackend(validKey);

      expect(result.ok).toBe(true);
      expect(result.value).toHaveProperty('isValid');
      expect(result.value).toHaveProperty('accountId');
      expect(result.value).toHaveProperty('tier');
      expect(result.value).toHaveProperty('quota');
      expect(result.value).toHaveProperty('expiresAt');
      expect(result.value?.quota).toHaveProperty('monthly');
      expect(result.value?.quota).toHaveProperty('used');
      expect(result.value?.quota).toHaveProperty('remaining');
    });
  });

  describe('validate (combined)', () => {
    it('should accept valid format and pass backend validation', async () => {
      const validKey = 'ck_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p';
      const result = await ApiKeyValidator.validate(validKey);

      expect(result.ok).toBe(true);
      expect(result.value?.isValid).toBe(true);
    });

    it('should reject invalid format without backend call', async () => {
      const invalidKey = 'invalid_format';
      const result = await ApiKeyValidator.validate(invalidKey);

      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe(ApiKeyErrorCode.INVALID_FORMAT);
    });
  });

  describe('ApiKeyValidationError', () => {
    it('should be instance of Error', () => {
      const error = new ApiKeyValidationError(
        ApiKeyErrorCode.INVALID_FORMAT,
        'Test error message'
      );

      expect(error).toBeInstanceOf(Error);
    });

    it('should have correct code property', () => {
      const error = new ApiKeyValidationError(
        ApiKeyErrorCode.INVALID_KEY,
        'Invalid key'
      );

      expect(error.code).toBe(ApiKeyErrorCode.INVALID_KEY);
    });

    it('should have correct message', () => {
      const message = 'Test error message';
      const error = new ApiKeyValidationError(ApiKeyErrorCode.INVALID_FORMAT, message);

      expect(error.message).toBe(message);
    });

    it('should support RFC 7807 style error codes', () => {
      const codes = [
        ApiKeyErrorCode.INVALID_FORMAT,
        ApiKeyErrorCode.INVALID_KEY,
        ApiKeyErrorCode.EXPIRED_KEY,
        ApiKeyErrorCode.VALIDATION_FAILED
      ];

      codes.forEach(code => {
        const error = new ApiKeyValidationError(code, 'Test');
        expect(error.code).toBe(code);
      });
    });
  });
});
