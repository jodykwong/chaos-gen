/**
 * Network Error Detector - 网络错误检测和分类工具
 * 负责区分网络错误、超时错误和服务端错误
 * Story 5.3 实施
 */

export enum ErrorType {
  /**
   * 网络连接错误（无法连接、DNS 失败等）
   * 特点：不应该重试
   */
  NETWORK_ERROR = 'network-error',

  /**
   * 超时错误（连接超时或读取超时）
   * 特点：可以重试
   */
  TIMEOUT = 'timeout',

  /**
   * 服务端错误（5xx）
   * 特点：可以重试
   */
  SERVER_ERROR = 'server-error',

  /**
   * 客户端错误（4xx，除了 429）
   * 特点：不应该重试
   */
  CLIENT_ERROR = 'client-error',

  /**
   * 速率限制（429）
   * 特点：可以重试，需要遵循 Retry-After
   */
  RATE_LIMITED = 'rate-limited',

  /**
   * 未知错误
   */
  UNKNOWN = 'unknown'
}

export interface ErrorClassification {
  type: ErrorType;
  /**
   * 是否应该重试
   */
  retryable: boolean;
  /**
   * 重试后的延迟（毫秒）- 仅对 RATE_LIMITED 有效
   */
  retryAfter?: number;
  /**
   * 用户友好的错误消息
   */
  userMessage: string;
  /**
   * 技术细节
   */
  technicalDetails: string;
}

/**
 * 网络错误检测和分类
 */
export class NetworkErrorDetector {
  /**
   * 根据错误判断是否为网络错误
   * 网络错误包括：DNS 失败、连接拒绝、连接重置等
   */
  static isNetworkError(error: Error | any): boolean {
    const message = error?.message || String(error);
    const code = (error as any)?.code;

    // Node.js 错误代码
    const networkErrorCodes = [
      'ENOTFOUND', // DNS 查询失败
      'ECONNREFUSED', // 连接被拒绝
      'ECONNRESET', // 连接重置
      'EHOSTUNREACH', // 主机不可达
      'ENETUNREACH', // 网络不可达
      'ETIMEDOUT', // 连接超时
      'EADDRINFO' // DNS 查询错误
    ];

    if (code && networkErrorCodes.includes(code)) {
      return true;
    }

    // 检查错误消息中的网络相关关键字
    const networkKeywords = [
      'enotfound',
      'econnrefused',
      'econnreset',
      'network',
      'unreachable',
      'cannot assign requested address',
      'permission denied'
    ];

    const messageLower = message.toLowerCase();
    return networkKeywords.some((keyword) => messageLower.includes(keyword));
  }

  /**
   * 根据错误判断是否为超时错误
   */
  static isTimeoutError(error: Error | any): boolean {
    const message = error?.message || String(error);
    const code = (error as any)?.code;

    const timeoutCodes = ['ETIMEDOUT', 'ESOCKETTIMEDOUT'];
    if (code && timeoutCodes.includes(code)) {
      return true;
    }

    const timeoutKeywords = ['timeout', 'timed out', 'took too long'];
    const messageLower = message.toLowerCase();
    return timeoutKeywords.some((keyword) => messageLower.includes(keyword));
  }

  /**
   * 判断 HTTP 状态码是否为服务端错误
   */
  static isServerError(statusCode: number): boolean {
    return statusCode >= 500 && statusCode < 600;
  }

  /**
   * 判断 HTTP 状态码是否为客户端错误
   */
  static isClientError(statusCode: number): boolean {
    return statusCode >= 400 && statusCode < 500;
  }

  /**
   * 判断是否为速率限制错误
   */
  static isRateLimited(statusCode: number): boolean {
    return statusCode === 429;
  }

  /**
   * 分类错误
   * @param error 错误对象
   * @param httpStatus 可选的 HTTP 状态码
   * @returns 错误分类
   */
  static classify(
    error: Error | any,
    httpStatus?: number
  ): ErrorClassification {
    // 优先按 HTTP 状态码分类（如果提供了）
    if (httpStatus !== undefined) {
      if (this.isServerError(httpStatus)) {
        return {
          type: ErrorType.SERVER_ERROR,
          retryable: true,
          userMessage: '服务暂时不可用，系统将自动重试',
          technicalDetails: `HTTP ${httpStatus} 服务端错误`
        };
      }

      if (this.isRateLimited(httpStatus)) {
        return {
          type: ErrorType.RATE_LIMITED,
          retryable: true,
          userMessage: '请求过于频繁，系统将在稍后重试',
          technicalDetails: 'HTTP 429 Rate Limited'
        };
      }

      if (this.isClientError(httpStatus)) {
        return {
          type: ErrorType.CLIENT_ERROR,
          retryable: false,
          userMessage: '请求参数或认证有问题，请检查配置',
          technicalDetails: `HTTP ${httpStatus} 客户端错误`
        };
      }
    }

    // 其次按错误类型分类
    if (this.isNetworkError(error)) {
      return {
        type: ErrorType.NETWORK_ERROR,
        retryable: false,
        userMessage: '网络连接失败，请检查网络连接',
        technicalDetails: `网络错误: ${
          (error?.message || String(error)).substring(0, 100)
        }`
      };
    }

    if (this.isTimeoutError(error)) {
      return {
        type: ErrorType.TIMEOUT,
        retryable: true,
        userMessage: '请求超时，系统将自动重试',
        technicalDetails: `超时错误: ${
          (error?.message || String(error)).substring(0, 100)
        }`
      };
    }

    // 默认为未知错误
    return {
      type: ErrorType.UNKNOWN,
      retryable: true,
      userMessage: '发生错误，系统将尝试重试',
      technicalDetails: error?.message || String(error)
    };
  }

  /**
   * 获取用户友好的错误消息
   */
  static getUserMessage(error: Error | any, httpStatus?: number): string {
    return this.classify(error, httpStatus).userMessage;
  }

  /**
   * 获取错误类型
   */
  static getErrorType(
    error: Error | any,
    httpStatus?: number
  ): ErrorType {
    return this.classify(error, httpStatus).type;
  }

  /**
   * 判断是否应该重试
   */
  static shouldRetry(error: Error | any, httpStatus?: number): boolean {
    return this.classify(error, httpStatus).retryable;
  }

  /**
   * 提取 Retry-After 头的值（秒数）
   * 返回毫秒数
   */
  static extractRetryAfter(
    retryAfterHeader?: string | number
  ): number | undefined {
    if (!retryAfterHeader) return undefined;

    if (typeof retryAfterHeader === 'number') {
      return retryAfterHeader * 1000; // 秒转毫秒
    }

    // 尝试作为秒数解析
    const seconds = parseInt(retryAfterHeader, 10);
    if (!isNaN(seconds)) {
      return seconds * 1000;
    }

    // 尝试作为 HTTP 日期解析
    const retryDate = new Date(retryAfterHeader);
    if (!isNaN(retryDate.getTime())) {
      const delayMs = retryDate.getTime() - Date.now();
      return Math.max(delayMs, 0); // 确保返回非负值
    }

    return undefined;
  }
}
