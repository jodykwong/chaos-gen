/**
 * Injection Data Generator 类型定义
 */

export enum InjectionGenerationErrorCode {
  INVALID_FIELD_TYPE = 'INVALID_FIELD_TYPE',
  UNSUPPORTED_SEMANTIC = 'UNSUPPORTED_SEMANTIC',
  UNKNOWN = 'UNKNOWN'
}

export interface InjectionGenerationError {
  code: InjectionGenerationErrorCode;
  message: string;
  field?: string;
}

export interface InjectionGenerationOptions {
  // 是否生成格式异常数据，默认 true
  includeFormatAnomalies?: boolean;
  // SQL 注入 Payload 数量，默认 8
  sqlPayloadCount?: number;
  // XSS Payload 数量，默认 7
  xssPayloadCount?: number;
  // 命令注入 Payload 数量，默认 7
  commandPayloadCount?: number;
}

// Payload 类型
export type InjectionPayloadType = 'sql' | 'xss' | 'commandInjection' | 'pathTraversal';

export interface InjectionPayload {
  type: InjectionPayloadType;
  value: string;
  description: string;
}
