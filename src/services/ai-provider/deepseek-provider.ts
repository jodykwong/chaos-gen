// DeepSeekProvider - DeepSeek API 集成实现 (Story 2.2)
// 负责调用 DeepSeek API 生成灾难数据
// 采用指数退避重试机制、完整错误映射、双层数据验证
// Story 5.3 增强：网络错误检测和重试进度显示

import { BaseAIProvider } from './base.js';
import { AIErrorCode } from './types.js';
import { Err, Ok } from '../../shared/types/index.js';
import type { Result } from '../../shared/types/index.js';
import type { AIError, ChaosData, AIProviderOptions, ChaosDataItem } from './types.js';
import { NetworkErrorDetector } from '../../shared/utils/network-error-detector.js';
import { RetryProgressReporter } from '../../shared/utils/retry-progress-reporter.js';

/**
 * DeepSeek API 请求格式（OpenAI 兼容）
 */
interface DeepSeekChatRequest {
  model: string;
  messages: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
  }>;
  temperature?: number;
  max_tokens?: number;
  top_p?: number;
}

/**
 * DeepSeek API 响应格式（OpenAI 兼容）
 */
interface DeepSeekChatResponse {
  id: string;
  object: 'chat.completion';
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: 'assistant';
      content: string;
    };
    finish_reason: 'stop' | 'length' | 'tool_calls';
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

/**
 * DeepSeekProvider - DeepSeek API 提供商实现
 * 继承 BaseAIProvider，实现灾难数据生成
 */
export class DeepSeekProvider extends BaseAIProvider {
  // API 配置
  private static readonly API_BASE_URL = 'https://api.deepseek.com/v1';
  private static readonly API_ENDPOINT = '/chat/completions';
  private static readonly MODEL = 'deepseek-chat';

  // 超时配置
  private static readonly CONNECT_TIMEOUT = 10000; // 10 秒
  private static readonly READ_TIMEOUT = 15000; // 15 秒

  // 重试配置（指数退避）
  private static readonly MAX_RETRIES = 3;
  private static readonly INITIAL_BACKOFF = 1000; // 1 秒
  private static readonly BACKOFF_MULTIPLIER = 2;
  private static readonly MAX_BACKOFF = 4000; // 4 秒上限

  // 生成参数
  private static readonly TEMPERATURE = 0.8;

  /**
   * 生成灾难数据
   * @param _schema 用户提供的 JSON Schema（未来由 Story 2.3 使用）
   * @param options 生成选项（如 Prompt）
   * @returns Result<ChaosData, AIError>
   */
  async generateChaosData(
    _schema: unknown,
    options?: Partial<AIProviderOptions>
  ): Promise<Result<ChaosData, AIError>> {
    try {
      // 步骤 1: 验证输入
      if (!options?.prompt) {
        return Err(
          this.createError(
            AIErrorCode.API_CALL_FAILED,
            'Prompt 不能为空（应由 Story 2.3 PromptBuilder 提供）'
          )
        );
      }

      // 步骤 2: 构建 API 请求
      const request: DeepSeekChatRequest = {
        model: DeepSeekProvider.MODEL,
        messages: [
          {
            role: 'system',
            content:
              '你是一个灾难数据生成助手。生成有效的 JSON 数组，数组中每个对象包含 value 和 type 字段。',
          },
          {
            role: 'user',
            content: options.prompt,
          },
        ],
        temperature: DeepSeekProvider.TEMPERATURE,
      };

      // 步骤 3: 调用 API（带重试）
      const apiResult = await this.callAPIWithRetry(request);
      if (!apiResult.ok) {
        return Err(apiResult.error);
      }

      // 步骤 4: 解析和验证响应
      const response = apiResult.value;
      const validationResult = this.validateResponse(response);

      return validationResult;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      return Err(
        this.createError(AIErrorCode.UNKNOWN, `generateChaosData 执行失败: ${errorMessage}`)
      );
    }
  }

  /**
   * 带重试的 API 调用
   * 实现指数退避重试机制：1s → 2s → 4s
   * Story 5.3: 添加网络错误检测和重试进度显示
   * @param request DeepSeek API 请求
   * @returns Result<DeepSeekChatResponse, AIError>
   */
  private async callAPIWithRetry(
    request: DeepSeekChatRequest
  ): Promise<Result<DeepSeekChatResponse, AIError>> {
    let lastError: AIError | undefined;
    const progressReporter = new RetryProgressReporter({
      colorize: true,
      useStderr: true
    });

    for (let attempt = 0; attempt < DeepSeekProvider.MAX_RETRIES; attempt++) {
      try {
        const response = await this.fetchWithTimeout(request);

        // 检查 HTTP 状态
        if (response.ok) {
          const data = (await response.json()) as DeepSeekChatResponse;
          return Ok(data);
        }

        // HTTP 错误处理
        const errorBody = await response.json().catch(() => ({}));
        const error = this.mapHTTPErrorToAIError(response.status, errorBody);

        // 判断是否应该重试（Story 5.3: 区分错误类型）
        const classification = NetworkErrorDetector.classify(
          new Error(error.message),
          response.status
        );

        // 如果是服务错误，显示重试进度
        if (classification.retryable) {
          progressReporter.reportServerError(
            response.status,
            DeepSeekProvider.MAX_RETRIES,
            attempt + 1
          );
        } else {
          // 非重试错误，直接返回
          return Err(error);
        }

        lastError = error;
      } catch (error) {
        // Story 5.3: 使用网络错误检测器区分网络错误
        const errorClassification = NetworkErrorDetector.classify(error as Error);

        if (errorClassification.type === 'network-error') {
          // 网络错误 - 不重试，直接返回
          progressReporter.reportNetworkError(errorClassification.userMessage);
          return Err(
            this.createError(
              AIErrorCode.API_CALL_FAILED,
              `网络连接失败: ${
                error instanceof Error ? error.message : String(error)
              }`,
              { retryable: false, networkError: true }
            )
          );
        }

        // 其他错误（超时等）- 可以重试
        const errorMessage = error instanceof Error ? error.message : String(error);

        if (errorClassification.type === 'timeout') {
          lastError = this.createError(
            AIErrorCode.API_TIMEOUT,
            `API 请求超时: ${errorMessage}`,
            { retryable: true }
          );
          progressReporter.reportRetryStart(
            attempt + 1,
            DeepSeekProvider.MAX_RETRIES,
            '请求超时'
          );
        } else {
          lastError = this.createError(
            AIErrorCode.API_CALL_FAILED,
            `网络错误: ${errorMessage}`,
            { retryable: true }
          );
          progressReporter.reportRetryStart(
            attempt + 1,
            DeepSeekProvider.MAX_RETRIES,
            '网络不稳定'
          );
        }
      }

      // 计算退避延迟
      if (attempt < DeepSeekProvider.MAX_RETRIES - 1) {
        const backoff = this.calculateBackoff(attempt);
        const jitter = Math.random() * (backoff * 0.1); // ±10% jitter
        const totalDelay = backoff + jitter;

        progressReporter.reportRetryWaiting(totalDelay);
        progressReporter.reportRetryProgress(
          attempt + 2,
          DeepSeekProvider.MAX_RETRIES
        );

        await this.sleep(totalDelay);
      }
    }

    // 所有重试都失败
    if (lastError) {
      progressReporter.reportRetryFailed(
        DeepSeekProvider.MAX_RETRIES,
        lastError.message
      );
    }

    return Err(
      lastError ||
        this.createError(AIErrorCode.API_CALL_FAILED, '所有重试均已失败')
    );
  }

  /**
   * 使用超时的 HTTP fetch
   * Connect Timeout: 10s
   * Read Timeout: 15s
   */
  private async fetchWithTimeout(request: DeepSeekChatRequest): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      DeepSeekProvider.CONNECT_TIMEOUT + DeepSeekProvider.READ_TIMEOUT
    );

    try {
      const response = await fetch(
        `${DeepSeekProvider.API_BASE_URL}${DeepSeekProvider.API_ENDPOINT}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${(this as any).apiKey}`,
          },
          body: JSON.stringify(request),
          signal: controller.signal,
        }
      );

      return response;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * HTTP 错误映射
   * 将 HTTP 状态码映射到 AIErrorCode
   */
  private mapHTTPErrorToAIError(status: number, body?: any): AIError {
    switch (status) {
      case 401:
        return this.createError(
          AIErrorCode.INVALID_API_KEY,
          'DeepSeek API Key 无效或已过期',
          { status, retryable: false }
        );

      case 429:
        return this.createError(
          AIErrorCode.API_RATE_LIMITED,
          '触发 DeepSeek API 速率限制',
          { status, retryable: true, retryAfter: body?.retry_after }
        );

      case 400:
        return this.createError(
          AIErrorCode.API_CALL_FAILED,
          '请求格式错误',
          { status, retryable: false, body }
        );

      case 500:
      case 502:
      case 503:
      case 504:
        return this.createError(
          AIErrorCode.API_CALL_FAILED,
          `DeepSeek 服务暂时不可用 (${status})`,
          { status, retryable: true }
        );

      default:
        return this.createError(
          AIErrorCode.API_CALL_FAILED,
          `未知 HTTP 错误: ${status}`,
          { status, retryable: status >= 500 }
        );
    }
  }

  /**
   * 计算指数退避延迟
   * 1s → 2s → 4s (基础值)
   */
  private calculateBackoff(attempt: number): number {
    const baseBackoff =
      DeepSeekProvider.INITIAL_BACKOFF *
      Math.pow(DeepSeekProvider.BACKOFF_MULTIPLIER, attempt);
    return Math.min(baseBackoff, DeepSeekProvider.MAX_BACKOFF);
  }

  /**
   * 睡眠函数
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * 验证 DeepSeek API 响应
   * Layer 1 验证：确保响应格式正确
   */
  private validateResponse(response: DeepSeekChatResponse): Result<ChaosData, AIError> {
    // 检查 1: choices 数组非空
    if (!response.choices || response.choices.length === 0) {
      return Err(
        this.createError(AIErrorCode.API_CALL_FAILED, 'DeepSeek 返回空响应')
      );
    }

    // 检查 2: 解析 AI 输出
    const content = response.choices[0].message.content;
    let parsedData: unknown;
    try {
      parsedData = JSON.parse(content);
    } catch (e) {
      const errorMsg = e instanceof Error ? e.message : String(e);
      return Err(
        this.createError(
          AIErrorCode.API_CALL_FAILED,
          `无法解析 DeepSeek 返回的 JSON: ${errorMsg}`
        )
      );
    }

    // 检查 3: 验证数组格式
    if (!Array.isArray(parsedData)) {
      return Err(
        this.createError(
          AIErrorCode.API_CALL_FAILED,
          `DeepSeek 返回格式错误：期望数组，得到 ${typeof parsedData}`
        )
      );
    }

    // 检查 4: 验证每个 ChaosDataItem
    const chaosData: ChaosData = [];
    for (let i = 0; i < parsedData.length; i++) {
      const item = parsedData[i];
      if (!this.isValidChaosDataItem(item)) {
        return Err(
          this.createError(
            AIErrorCode.API_CALL_FAILED,
            `索引 ${i} 的 ChaosDataItem 结构无效`
          )
        );
      }
      chaosData.push(item);
    }

    return Ok(chaosData);
  }

  /**
   * 类型守卫：检查对象是否是有效的 ChaosDataItem
   */
  private isValidChaosDataItem(item: unknown): item is ChaosDataItem {
    if (typeof item !== 'object' || item === null) return false;

    const obj = item as Record<string, unknown>;

    // 验证 value 字段（必需，可以是多种类型）
    if (
      typeof obj.value !== 'string' &&
      typeof obj.value !== 'number' &&
      typeof obj.value !== 'boolean' &&
      obj.value !== null
    ) {
      return false;
    }

    // 验证 type 字段（必需，必须是指定的类型之一）
    if (typeof obj.type !== 'string') return false;

    const validTypes = ['null', 'boundary', 'injection', 'format', 'semantic'];
    if (!validTypes.includes(obj.type)) return false;

    // field 字段可选，如果存在应该是字符串
    if (obj.field !== undefined && typeof obj.field !== 'string') return false;

    return true;
  }

  /**
   * 验证 API Key 格式
   * DeepSeek 格式：sk- 开头 + 至少 32 字符（总长 ≥ 35）
   */
  protected validateApiKeyFormat(key: string): boolean {
    return /^sk-[a-zA-Z0-9]{32,}$/.test(key);
  }
}
