// AI Provider 基础类 (Story 2.1)
// 提供通用的错误处理、日志和辅助功能

import type { AIError, ChaosData, IAIProvider, AIProviderOptions } from './types.js';
import { AIErrorCode } from './types.js';
import { Err, Ok } from '../../shared/types/index.js';
import type { Result } from '../../shared/types/index.js';

/**
 * AIProvider 基类
 * 所有具体提供商实现应继承此类
 * 提供通用的错误处理、日志脱敏等能力
 *
 * @example
 * ```typescript
 * class DeepSeekProvider extends BaseAIProvider {
 *   async generateChaosData(schema, options) {
 *     // 实现具体逻辑
 *   }
 * }
 * ```
 */
export abstract class BaseAIProvider implements IAIProvider {
  protected apiKey: string;
  protected provider: string;

  constructor(provider: string, apiKey: string) {
    this.provider = provider;
    this.apiKey = apiKey;
  }

  /**
   * 创建标准化的 AIError
   * @param code 错误代码
   * @param message 错误信息
   * @param details 详细信息（可选）
   */
  protected createError(code: AIErrorCode, message: string, details?: unknown): AIError {
    return {
      code,
      message,
      details,
    };
  }

  /**
   * 日志脱敏：将密钥显示为 sk-****...****
   * 防止在日志中泄露完整密钥，遵循 NFR-S5 安全要求
   *
   * @param key API 密钥
   * @returns 脱敏后的密钥显示格式
   * @example
   * ```
   * maskApiKey('sk-1234567890abcdef1234567890abcdef') // => 'sk-12...cdef'
   * ```
   */
  protected maskApiKey(key: string): string {
    if (key.length <= 8) {
      return '****';
    }
    return `${key.slice(0, 5)}...${key.slice(-5)}`;
  }

  /**
   * 具体提供商必须实现此方法
   */
  abstract generateChaosData(
    schema: unknown,
    options?: Partial<AIProviderOptions>
  ): Promise<Result<ChaosData, AIError>>;

  /**
   * healthCheck 的默认实现：轻量级本地验证
   * 验证 API 密钥格式和配置有效性，但不调用实际 API
   * 确保快速响应（<100ms），遵循 AD-003 决策
   *
   * @returns 提供商是否健康可用
   */
  async healthCheck(): Promise<Result<boolean, AIError>> {
    try {
      // 1. 检查 API 密钥是否存在
      if (!this.apiKey || this.apiKey.trim() === '') {
        return Err(
          this.createError(AIErrorCode.MISSING_API_KEY, 'API Key 未配置或为空')
        );
      }

      // 2. 验证密钥格式
      const isValid = this.validateApiKeyFormat(this.apiKey);
      if (!isValid) {
        return Err(
          this.createError(
            AIErrorCode.INVALID_API_KEY,
            `API Key 格式无效 (当前: ${this.maskApiKey(this.apiKey)})`
          )
        );
      }

      // 3. 所有检查通过
      return Ok(true);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      return Err(
        this.createError(AIErrorCode.UNKNOWN, `healthCheck 执行失败: ${errorMessage}`)
      );
    }
  }

  /**
   * API 密钥格式验证
   * 子类应覆盖此方法以支持特定提供商的密钥格式
   * 默认实现：任何非空字符串都有效
   *
   * @param key API 密钥
   * @returns 密钥格式是否有效
   */
  protected validateApiKeyFormat(key: string): boolean {
    // 基础实现：至少要求非空
    // 具体提供商（如 DeepSeek）应覆盖此方法
    return key.length > 0;
  }
}
