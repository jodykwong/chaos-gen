/**
 * Chaos Engine 类型定义 (Story 2.6)
 * 灾难数据生成引擎的核心类型
 */

import type { ChaosData } from '../../shared/types/chaos.types.js';

export enum ChaosDataGenerationErrorCode {
  SCHEMA_INVALID = 'SCHEMA_INVALID',
  SCHEMA_EMPTY = 'SCHEMA_EMPTY',
  FILE_NOT_FOUND = 'FILE_NOT_FOUND',
  FILE_READ_ERROR = 'FILE_READ_ERROR',
  GENERATION_FAILED = 'GENERATION_FAILED',
  INVALID_OPTIONS = 'INVALID_OPTIONS',
  FORMAT_ERROR = 'FORMAT_ERROR',
  UNKNOWN = 'UNKNOWN'
}

export interface ChaosDataGenerationError {
  code: ChaosDataGenerationErrorCode;
  message: string;
  field?: string;
  details?: unknown;
}

/**
 * 灾难数据生成选项
 */
export interface ChaosDataGenerationOptions {
  // 包含的数据类别
  categories?: Array<'boundary' | 'injection' | 'format'>;

  // 包含的严重性等级
  severity?: Array<'high' | 'medium' | 'low'>;

  // 仅生成指定字段的数据
  fields?: string[];

  // 限制返回的数据数量
  limit?: number;

  // 随机数种子（用于生成可重现的结果）
  seed?: number;

  // 是否包含语义增强（可选使用 PromptBuilder）
  enhance?: boolean;

  // 格式化选项
  formatter?: {
    // 输出格式：json | csv | sql
    format?: 'json' | 'csv' | 'sql';
    // SQL 表名（仅用于 SQL 格式）
    tableName?: string;
    // 输出文件路径（可选）
    outputPath?: string;
  };
}

/**
 * 灾难数据生成摘要
 */
export interface GenerationSummary {
  totalData: number;
  categories: {
    boundary: number;
    injection: number;
    format: number;
  };
  byField: Record<string, number>;
  seed?: number;  // 使用的随机数种子（如果有）
}

/**
 * 灾难数据生成结果
 */
export interface ChaosDataGenerationResult {
  schema: {
    version: string;
    fieldCount: number;
  };
  summary: GenerationSummary;
  data: ChaosData[];
  generatedAt: string;
}

/**
 * 过滤条件
 */
export interface ChaosDataFilters {
  categories?: Array<'boundary' | 'injection' | 'format'>;
  severity?: Array<'high' | 'medium' | 'low'>;
  fields?: string[];
  limit?: number;
}

/**
 * 格式化选项
 */
export interface FormatterOptions {
  format: 'json' | 'csv' | 'sql';
  tableName?: string;
}

/**
 * CLI 命令选项
 * 与 ChaosDataGenerationOptions 不同的是，CLI 选项使用字符串来表示逗号分隔的值
 */
export interface GenerateCommandOptions {
  // 输出格式
  format?: 'json' | 'csv' | 'sql';

  // 生成的数据条数 (1-100)
  count?: number;

  // 数据类别过滤（逗号分隔字符串）
  categories?: string;

  // 严重性过滤（逗号分隔字符串）
  severity?: string;

  // 字段过滤（逗号分隔字符串）
  fields?: string;

  // 是否增强
  enhance?: boolean;

  // 输出文件（可选）
  output?: string;

  // SQL 表名
  tableName?: string;

  // 静默模式：只输出数据，不包含风险说明和统计
  quiet?: boolean;

  // 详细日志模式：输出详细信息到 stderr
  verbose?: boolean;

  // 随机数种子（用于生成可重现的结果）
  seed?: number;

  // Pro 订阅 API 密钥
  apiKey?: string;
}
