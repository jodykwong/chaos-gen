import { BaseError, type ProblemDetails } from './base-error.js';
import { getErrorMetadata } from './error-catalog.js';

/**
 * Schema 相关错误类
 * 用于 JSON Schema 验证、解析等错误场景
 */
export class SchemaError extends BaseError {
  public readonly code: string;
  public readonly extraDetails?: Record<string, unknown>;

  constructor(
    code: string,
    message: string,
    details?: Record<string, unknown>
  ) {
    // 从错误代码目录获取元数据
    const metadata = getErrorMetadata(code);

    const problemDetails: ProblemDetails = {
      type: `urn:chaos-gen:error:${code}`,
      title: metadata.title,
      detail: message,
      instance: details?.source as string | undefined,
      status: metadata.status,
      suggestion: (details?.suggestion as string) || metadata.suggestion,
      documentation: metadata.documentation
    };

    super(problemDetails);
    this.name = 'SchemaError';
    this.code = code;
    this.extraDetails = details;
  }

  /**
   * 覆盖 toProblemDetails 以包含额外的详情
   */
  toProblemDetails(): ProblemDetails & Record<string, unknown> {
    return {
      ...super.toProblemDetails(),
      ...this.extraDetails
    };
  }

  /**
   * 创建 JSON 解析错误
   */
  static jsonParseError(
    message: string,
    source: string,
    position?: { line?: number; column?: number },
    sourceContent?: string
  ): SchemaError {
    const metadata = getErrorMetadata('json-parse-error');
    return new SchemaError('json-parse-error', message, {
      source,
      ...position,
      sourceContent,
      suggestion: metadata.suggestion,
      documentation: metadata.documentation
    });
  }

  /**
   * 创建 Schema 验证错误
   */
  static validationError(
    message: string,
    context?: {
      path?: string;
      suggestion?: string;
      allErrors?: unknown[];
    }
  ): SchemaError {
    const metadata = getErrorMetadata('schema-validation-error');
    return new SchemaError('schema-validation-error', message, {
      ...context,
      suggestion: context?.suggestion || metadata.suggestion,
      documentation: metadata.documentation
    });
  }

  /**
   * 创建无效 Schema 错误
   */
  static invalidSchema(message: string, context?: Record<string, unknown>): SchemaError {
    const metadata = getErrorMetadata('invalid-schema');
    return new SchemaError('invalid-schema', message, {
      ...context,
      suggestion: metadata.suggestion,
      documentation: metadata.documentation
    });
  }

  /**
   * 创建空 Schema 错误
   */
  static emptySchema(context?: Record<string, unknown>): SchemaError {
    const metadata = getErrorMetadata('schema-empty');
    return new SchemaError('schema-empty', 'Schema 为空，无法生成测试数据', {
      ...context,
      suggestion: metadata.suggestion,
      documentation: metadata.documentation
    });
  }
}
