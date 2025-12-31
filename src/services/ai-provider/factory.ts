// AIProviderFactory - AI Provider 工厂类 (Story 2.1)
// 负责创建和管理不同的 AI 提供商实现

import type { IAIProvider, AIProviderOptions, AIError } from './types.js';
import { AIErrorCode } from './types.js';
import { Err, Ok } from '../../shared/types/index.js';
import type { Result } from '../../shared/types/index.js';

/**
 * AI Provider 工厂类
 * 采用工厂模式管理不同的 AI 提供商
 * 支持动态注册新提供商，无需修改现有代码
 *
 * 使用方式：
 * 1. 在应用启动时注册提供商：AIProviderFactory.register('deepseek', DeepSeekProvider)
 * 2. 需要时创建实例：const result = await AIProviderFactory.create({ provider: 'deepseek', apiKey: '...' })
 *
 * @example
 * ```typescript
 * // 注册提供商
 * AIProviderFactory.register('deepseek', DeepSeekProvider);
 * AIProviderFactory.register('openai', OpenAIProvider);
 *
 * // 创建实例
 * const result = await AIProviderFactory.create({
 *   provider: 'deepseek',
 *   apiKey: 'sk-...'
 * });
 *
 * if (result.ok) {
 *   const provider = result.value;
 *   const dataResult = await provider.generateChaosData(schema);
 * }
 * ```
 */
export class AIProviderFactory {
  /**
   * 已注册的提供商实现映射表
   * key: 提供商名称（小写）
   * value: 提供商类的构造函数
   */
  private static providers = new Map<
    string,
    new (providerName: string, apiKey: string) => IAIProvider
  >();

  /**
   * 注册新的提供商实现
   * 支持多个提供商，未来可扩展添加新提供商（OpenAI、Anthropic 等）
   *
   * @param name 提供商名称（不区分大小写）
   * @param providerClass 提供商类的构造函数
   *
   * @example
   * ```typescript
   * class DeepSeekProvider extends BaseAIProvider { ... }
   * AIProviderFactory.register('deepseek', DeepSeekProvider);
   * ```
   */
  static register(name: string, providerClass: new (providerName: string, apiKey: string) => IAIProvider): void {
    this.providers.set(name.toLowerCase(), providerClass);
  }

  /**
   * 创建指定的 AI 提供商实例
   * 完整的创建流程包括：
   * 1. 验证提供商名称
   * 2. 检查提供商是否已注册
   * 3. 验证 API 密钥已提供
   * 4. 创建实例
   * 5. 执行健康检查确保可用
   *
   * @param config 提供商配置（包含 provider 名称和 apiKey）
   * @returns 提供商实例或详细的错误信息
   *
   * @example
   * ```typescript
   * const result = await AIProviderFactory.create({
   *   provider: 'deepseek',
   *   apiKey: 'sk-1234567890abcdef1234567890abcdef'
   * });
   *
   * if (result.ok) {
   *   const provider = result.value;
   *   // 使用提供商
   * } else {
   *   console.error('创建失败:', result.error);
   * }
   * ```
   */
  static async create(config: AIProviderOptions): Promise<Result<IAIProvider, AIError>> {
    try {
      // 1. 验证提供商名称不为空
      if (!config.provider || config.provider.trim() === '') {
        const error: AIError = {
          code: AIErrorCode.INVALID_PROVIDER_NAME,
          message: '提供商名称不能为空',
          details: {
            availableProviders: Array.from(this.providers.keys()),
          },
        };
        return Err(error);
      }

      const providerName = config.provider.toLowerCase().trim();

      // 2. 检查提供商是否已注册
      const ProviderClass = this.providers.get(providerName);
      if (!ProviderClass) {
        const error: AIError = {
          code: AIErrorCode.PROVIDER_NOT_IMPLEMENTED,
          message: `提供商 "${config.provider}" 尚未实现或未注册`,
          details: {
            requested: config.provider,
            availableProviders: Array.from(this.providers.keys()),
            howToFix: `提供商必须通过 AIProviderFactory.register() 注册后才能使用`,
          },
        };
        return Err(error);
      }

      // 3. 验证 API 密钥已提供
      if (!config.apiKey || config.apiKey.trim() === '') {
        const error: AIError = {
          code: AIErrorCode.MISSING_API_KEY,
          message: `提供商 "${config.provider}" 需要有效的 API Key`,
          details: {
            provider: config.provider,
            howToFix: `通过环境变量（${config.provider.toUpperCase()}_API_KEY）或 ~/.chaos-gen/config.json 配置 API Key`,
          },
        };
        return Err(error);
      }

      // 4. 创建提供商实例
      const provider = new ProviderClass(providerName, config.apiKey);

      // 5. 执行健康检查，确保提供商可用
      const healthResult = await provider.healthCheck();
      if (!healthResult.ok) {
        // 健康检查失败，返回相同的错误
        return Err(healthResult.error);
      }

      return Ok(provider);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      const AIError: AIError = {
        code: AIErrorCode.UNKNOWN,
        message: `创建 AI 提供商时出错: ${errorMessage}`,
      };
      return Err(AIError);
    }
  }

  /**
   * 获取已注册的所有提供商名称列表
   * 用于列出可用提供商或调试
   *
   * @returns 提供商名称数组（小写）
   */
  static getAvailableProviders(): string[] {
    return Array.from(this.providers.keys());
  }

  /**
   * 判断某个提供商是否已注册
   * 提供商名称不区分大小写
   *
   * @param name 提供商名称
   * @returns 是否已注册
   */
  static isProviderAvailable(name: string): boolean {
    return this.providers.has(name.toLowerCase());
  }
}
