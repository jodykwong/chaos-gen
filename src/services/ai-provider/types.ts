// AI Provider 类型定义 (Story 2.1)
// 支持多个提供商的灵活切换架构

import type { Result } from '../../shared/types/index.js';

// ============================================================
// 1. AIError 错误类型定义
// ============================================================

export enum AIErrorCode {
  // 配置/认证相关
  MISSING_API_KEY = 'MISSING_API_KEY',
  INVALID_API_KEY = 'INVALID_API_KEY',

  // 提供商相关
  INVALID_PROVIDER_NAME = 'INVALID_PROVIDER_NAME',
  PROVIDER_NOT_IMPLEMENTED = 'PROVIDER_NOT_IMPLEMENTED',

  // API 调用相关 (future 在 Story 2.2 中使用)
  API_CALL_FAILED = 'API_CALL_FAILED',
  API_TIMEOUT = 'API_TIMEOUT',
  API_RATE_LIMITED = 'API_RATE_LIMITED',

  // 通用错误
  UNKNOWN = 'UNKNOWN',
}

export interface AIError {
  code: AIErrorCode;
  message: string;
  details?: unknown;
}

// ============================================================
// 2. 灾难数据相关类型
// ============================================================

export interface ChaosDataItem {
  // TODO: 由 Story 2.4 & 2.5 详细定义
  // 暂时最小结构以支持现有测试
  value: string | number | null | boolean;
  type: 'null' | 'boundary' | 'injection' | 'format' | 'semantic';
  field?: string;
}

export type ChaosData = ChaosDataItem[];

// ============================================================
// 3. AI Provider 配置选项
// ============================================================

export interface AIProviderOptions {
  // 提供商名称: deepseek, openai, anthropic 等
  provider: string;

  // API 密钥 (可选，ConfigLoader 会处理加载)
  apiKey?: string;

  // Prompt 文本 (由 Story 2.3 PromptBuilder 提供)
  prompt?: string;

  // 其他可选参数 (future)
  timeout?: number;
  retryCount?: number;
  temperature?: number;
}

// ============================================================
// 4. IAIProvider 接口 (核心抽象)
// ============================================================

/**
 * AI 提供商统一接口
 * 所有具体实现（DeepSeekProvider、OpenAIProvider 等）必须遵循此接口
 * 支持多个提供商的灵活切换，无需修改核心业务逻辑
 *
 * @example
 * ```typescript
 * const result = await provider.generateChaosData(schema, { temperature: 0.8 });
 * if (result.ok) {
 *   console.log('生成成功:', result.value);
 * } else {
 *   console.error('生成失败:', result.error);
 * }
 * ```
 */
export interface IAIProvider {
  /**
   * 生成灾难数据的核心方法
   * @param schema JSON Schema 对象，定义数据结构
   * @param options 生成选项（温度、数量等）
   * @returns 灾难数据数组或错误信息
   */
  generateChaosData(
    schema: unknown,
    options?: Partial<AIProviderOptions>
  ): Promise<Result<ChaosData, AIError>>;

  /**
   * 健康检查 - 验证提供商是否可用
   * 轻量级实现：仅本地验证（检查密钥格式、文件可读性）
   * 不调用实际 AI API，确保快速响应（<100ms）
   *
   * @returns 提供商是否健康可用
   */
  healthCheck(): Promise<Result<boolean, AIError>>;
}

// ============================================================
// 5. ConfigLoader 配置加载器的返回类型
// ============================================================

export interface LoadedConfig {
  provider: string;
  apiKey: string;
}
