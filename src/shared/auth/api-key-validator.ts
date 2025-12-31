/**
 * API Key Validator - Format and backend validation
 * Story 6.2 Implementation
 */

import type { ApiKeyValidationResult } from './api-key-types.js';
import type { Result } from '../types/result.types.js';

/**
 * API Key validation error codes (RFC 7807 compliant)
 */
export enum ApiKeyErrorCode {
  INVALID_FORMAT = 'invalid-format',
  INVALID_KEY = 'invalid-key',
  EXPIRED_KEY = 'expired-key',
  VALIDATION_FAILED = 'validation-failed'
}

/**
 * API Key validation error
 */
export class ApiKeyValidationError extends Error {
  constructor(
    public code: ApiKeyErrorCode,
    public message: string,
    public status: number = 401
  ) {
    super(message);
    this.name = 'ApiKeyValidationError';
  }
}

/**
 * API Key format and backend validation
 */
export class ApiKeyValidator {
  /**
   * API key format: ck_ prefix followed by exactly 32 alphanumeric characters
   */
  private static readonly API_KEY_FORMAT = /^ck_[a-zA-Z0-9]{32}$/;

  /**
   * Validate API key format (synchronous)
   * Format: ck_[32 alphanumeric characters]
   */
  static validateFormat(key: string): boolean {
    if (!key || typeof key !== 'string') {
      return false;
    }

    return this.API_KEY_FORMAT.test(key.trim());
  }

  /**
   * Validate API key with backend (mock implementation for Story 6.2)
   * TODO: Replace with real Vercel serverless API in future story
   */
  static async validateWithBackend(
    key: string
  ): Promise<Result<ApiKeyValidationResult, ApiKeyValidationError>> {
    // Trim whitespace
    const trimmedKey = key.trim();

    // Format validation (required before backend call)
    if (!this.validateFormat(trimmedKey)) {
      return {
        ok: false,
        error: new ApiKeyValidationError(
          ApiKeyErrorCode.INVALID_FORMAT,
          'API Key 格式无效。期望格式: ck_[32位字母数字]',
          400
        )
      };
    }

    // MOCK IMPLEMENTATION for Story 6.2
    // Simulate a successful validation response
    // In real implementation, this would call a Vercel serverless function
    const mockValidationResult: ApiKeyValidationResult = {
      isValid: true,
      accountId: `acc_mock_${trimmedKey.slice(3, 13)}`,
      tier: 'pro',
      quota: {
        monthly: 500,
        used: Math.floor(Math.random() * 100), // Random usage 0-99
        remaining: 500 - Math.floor(Math.random() * 100)
      },
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() // 1 year from now
    };

    // Simulate async operation
    await this.sleep(100);

    return {
      ok: true,
      value: mockValidationResult
    };
  }

  /**
   * Combined format and backend validation
   */
  static async validate(key: string): Promise<Result<ApiKeyValidationResult, ApiKeyValidationError>> {
    // First check format
    if (!this.validateFormat(key)) {
      return {
        ok: false,
        error: new ApiKeyValidationError(
          ApiKeyErrorCode.INVALID_FORMAT,
          'API Key 格式无效。期望格式: ck_[32位字母数字]',
          400
        )
      };
    }

    // Then validate with backend
    return this.validateWithBackend(key);
  }

  /**
   * Sleep utility for simulating async operations
   */
  private static async sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
