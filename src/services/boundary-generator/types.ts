/**
 * Boundary Data Generator 类型定义
 */

export enum BoundaryGenerationErrorCode {
  INVALID_FIELD_TYPE = 'INVALID_FIELD_TYPE',
  INVALID_CONSTRAINTS = 'INVALID_CONSTRAINTS',
  OVERSIZED_VALUE = 'OVERSIZED_VALUE',
  UNKNOWN = 'UNKNOWN'
}

export interface BoundaryGenerationError {
  code: BoundaryGenerationErrorCode;
  message: string;
  field?: string;
  constraint?: {
    name: string;
    value: unknown;
  };
}

// 字符串长度大小限制
export const MAX_STRING_LENGTH = 1024 * 1024; // 1MB
