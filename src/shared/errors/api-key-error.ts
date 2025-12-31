/**
 * API Key Error - RFC 7807 compliant error for API key validation
 * Story 6.2 Implementation
 */

import { BaseError } from './base-error.js';

/**
 * API key validation error codes
 */
export enum ApiKeyErrorCode {
  INVALID_FORMAT = 'invalid-api-key-format',
  INVALID_KEY = 'invalid-api-key',
  EXPIRED_KEY = 'expired-api-key',
  VALIDATION_FAILED = 'api-key-validation-failed'
}

/**
 * API key error extending BaseError with RFC 7807 support
 */
export class ApiKeyError extends BaseError {
  constructor(
    code: ApiKeyErrorCode,
    message: string,
    details?: {
      suggestion?: string;
      documentation?: string;
    }
  ) {
    const status = code === ApiKeyErrorCode.INVALID_FORMAT ? 400 : 401;

    const titleMap: Record<ApiKeyErrorCode, string> = {
      [ApiKeyErrorCode.INVALID_FORMAT]: 'API Key 格式无效',
      [ApiKeyErrorCode.INVALID_KEY]: 'API Key 无效',
      [ApiKeyErrorCode.EXPIRED_KEY]: 'API Key 已过期',
      [ApiKeyErrorCode.VALIDATION_FAILED]: 'API Key 验证失败'
    };

    const suggestionMap: Record<ApiKeyErrorCode, string> = {
      [ApiKeyErrorCode.INVALID_FORMAT]:
        'API Key 格式应为 ck_ 开头加 32 位字母数字。\n' +
        '示例: ck_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p\n' +
        '请检查您的 API Key 是否正确复制。',
      [ApiKeyErrorCode.INVALID_KEY]:
        '您的 API Key 无效或已被撤销。请：\n' +
        '  1. 访问 https://chaos-gen.dev/account 检查 API Key 状态\n' +
        '  2. 生成新的 API Key\n' +
        '  3. 确认账户订阅状态有效',
      [ApiKeyErrorCode.EXPIRED_KEY]:
        '您的 API Key 已过期。请：\n' +
        '  1. 访问 https://chaos-gen.dev/account 续费订阅\n' +
        '  2. 生成新的 API Key',
      [ApiKeyErrorCode.VALIDATION_FAILED]:
        '无法验证您的 API Key。请稍后重试，或联系支持：\n' +
        '  support@chaos-gen.dev'
    };

    super({
      type: `urn:chaos-gen:error:${code}`,
      title: titleMap[code],
      detail: message,
      status,
      suggestion: details?.suggestion || suggestionMap[code],
      documentation: details?.documentation || `https://chaos-gen.dev/docs/errors/${code}`
    });

    this.name = 'ApiKeyError';
  }
}
