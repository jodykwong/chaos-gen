// Schema-related types
export interface SchemaField {
  name: string;
  type: string;
  format?: string;
  constraints?: Record<string, unknown>;
}

export interface ParsedSchema {
  version: string;
  fields: SchemaField[];
}

/**
 * 字段类型枚举
 */
export type FieldType =
  | 'string'
  | 'integer'
  | 'number'
  | 'boolean'
  | 'array'
  | 'object'
  | 'null'
  | 'unknown';

/**
 * Schema 约束条件
 */
export interface SchemaConstraints {
  // 字符串约束
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  format?: string;
  enum?: unknown[];

  // 数值约束
  minimum?: number;
  maximum?: number;
  exclusiveMinimum?: number;
  exclusiveMaximum?: number;
  multipleOf?: number;

  // 数组约束
  minItems?: number;
  maxItems?: number;
  uniqueItems?: boolean;

  // 对象约束
  minProperties?: number;
  maxProperties?: number;
}

/**
 * 字段信息接口
 */
export interface FieldInfo {
  path: string;
  type: FieldType;
  constraints: SchemaConstraints;
  required: boolean;
  description?: string;
}
