import { BaseError, type ProblemDetails } from './base-error.js';
import { getErrorMetadata } from './error-catalog.js';

/**
 * 文件操作相关错误类
 * 用于文件读取、写入、权限等错误场景
 */
export class FileError extends BaseError {
  constructor(
    code: string,
    message: string,
    details?: Record<string, unknown>
  ) {
    const metadata = getErrorMetadata(code);

    const problemDetails: ProblemDetails = {
      type: `urn:chaos-gen:error:${code}`,
      title: metadata.title,
      detail: message,
      instance: details?.path as string | undefined,
      status: metadata.status,
      suggestion: (details?.suggestion as string) || metadata.suggestion,
      documentation: metadata.documentation
    };

    super(problemDetails);
    this.name = 'FileError';
  }

  /**
   * 创建文件未找到错误
   */
  static notFound(path: string): FileError {
    const metadata = getErrorMetadata('file-not-found');
    return new FileError('file-not-found', `找不到文件: ${path}`, {
      path,
      suggestion: metadata.suggestion,
      documentation: metadata.documentation
    });
  }

  /**
   * 创建文件读取错误
   */
  static readError(path: string, reason: string): FileError {
    const metadata = getErrorMetadata('file-read-error');
    return new FileError('file-read-error', `读取文件失败: ${reason}`, {
      path,
      suggestion: metadata.suggestion,
      documentation: metadata.documentation
    });
  }

  /**
   * 创建文件写入错误
   */
  static writeError(path: string, reason: string): FileError {
    const metadata = getErrorMetadata('file-write-error');
    return new FileError('file-write-error', `写入文件失败: ${reason}`, {
      path,
      suggestion: metadata.suggestion,
      documentation: metadata.documentation
    });
  }
}
