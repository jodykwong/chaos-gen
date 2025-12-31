// PromptBuilder 类型定义 (Story 2.3)
// 定义字段语义、灾难数据类型、Prompt 生成的相关类型

import type { FieldInfo } from '../../shared/types/schema.types.js';
import type { ChaosDataType } from '../../shared/types/chaos.types.js';

// ============================================================
// 字段语义标签
// ============================================================

/**
 * 字段语义标签 - 识别字段的实际含义
 */
export type FieldSemanticLabel =
  | 'email'
  | 'url'
  | 'phone'
  | 'date'
  | 'age'
  | 'password'
  | 'uuid'
  | 'ipv4'
  | 'ipv6'
  | 'generic';

/**
 * 字段语义识别结果
 */
export interface FieldSemantics {
  // 识别的语义标签
  label: FieldSemanticLabel;

  // 识别的可信度
  confidence: 'high' | 'medium' | 'low';

  // 识别来源（用于调试和日志）
  source: 'format' | 'pattern' | 'description' | 'default';

  // 识别原因的详细说明
  reason: string;
}

// ============================================================
// 字段增强信息 - FieldInfo + 语义 + 灾难数据类型
// ============================================================

/**
 * 增强的字段信息（包含语义和灾难数据类型）
 */
export interface EnhancedFieldInfo extends FieldInfo {
  // 字段的语义标签
  semantics: FieldSemantics;

  // 该字段应生成的灾难数据类型
  chaosTypes: ChaosDataType[];

  // 为该字段生成的具体指令（双语）
  instructions: {
    zh: string;
    en: string;
  };
}

// ============================================================
// PromptBuilder 选项
// ============================================================

/**
 * PromptBuilder 生成选项
 */
export interface PromptBuilderOptions {
  // 生成的灾难数据数量（默认 10）
  count?: number;

  // 嵌套对象的最大递归深度（默认 3）
  maxDepth?: number;

  // 是否在灾难数据中包含 null 值（默认 true）
  includeNullValues?: boolean;

  // 是否在指令中包含英文（默认 true，实现双语）
  includeEnglish?: boolean;

  // 是否为每个灾难数据类型提供示例（默认 true）
  includeExamples?: boolean;
}

// ============================================================
// PromptBuilder 错误类型
// ============================================================

/**
 * PromptBuilder 错误代码
 */
export enum PromptBuilderErrorCode {
  // Schema 相关错误
  INVALID_SCHEMA = 'INVALID_SCHEMA',
  SCHEMA_MISSING_PROPERTIES = 'SCHEMA_MISSING_PROPERTIES',
  SCHEMA_TOO_COMPLEX = 'SCHEMA_TOO_COMPLEX',

  // 深度相关错误
  MAX_DEPTH_EXCEEDED = 'MAX_DEPTH_EXCEEDED',

  // 未知错误
  UNKNOWN = 'UNKNOWN',
}

/**
 * PromptBuilder 错误接口
 */
export interface PromptBuilderError {
  code: PromptBuilderErrorCode;
  message: string;
  details?: {
    schema?: unknown;
    depth?: number;
    fieldCount?: number;
  };
}

// ============================================================
// 最终 Prompt 结构
// ============================================================

/**
 * 发送给 DeepSeek 的 Prompt 包含的字段信息
 */
export interface PromptFieldInfo {
  // 字段的完整路径（包括嵌套）
  path: string;

  // 字段的基础类型
  type: string;

  // 识别的语义标签（中英文）
  semantics: {
    label: FieldSemanticLabel;
    zh: string;
    en: string;
    confidence: string;
  };

  // 该字段的灾难数据类型
  chaosTypes: ChaosDataType[];

  // 字段约束（用于 AI 理解边界）
  constraints?: {
    minLength?: number;
    maxLength?: number;
    minimum?: number;
    maximum?: number;
    pattern?: string;
    enum?: unknown[];
    [key: string]: unknown;
  };

  // 字段的具体生成指令（双语）
  instructions: {
    zh: string;
    en: string;
  };
}

/**
 * 完整的 Prompt 消息结构
 */
export interface PromptMessage {
  // 系统角色提示
  system: string;

  // 用户请求（包含 Schema 和字段信息）
  user: {
    // 原始 JSON Schema
    schema: unknown;

    // 提取的字段列表（增强信息）
    fields: PromptFieldInfo[];

    // 总体生成指令
    generationInstruction: {
      zh: string;
      en: string;
    };

    // 灾难数据总数
    count: number;
  };
}

// ============================================================
// ChaosDataType 扩展定义（参考 Story 2.2）
// ============================================================

/**
 * ChaosDataType 的详细定义（用于指令生成）
 */
export interface ChaosTypeDefinition {
  // 类型名称
  type: ChaosDataType;

  // 中文描述
  descriptionZh: string;

  // 英文描述
  descriptionEn: string;

  // 该类型的关键特征
  characteristics: string[];
}

/**
 * 预定义的灾难数据类型详细定义表
 */
export const CHAOS_TYPE_DEFINITIONS: Record<ChaosDataType, ChaosTypeDefinition> = {
  null: {
    type: 'null',
    descriptionZh: '空值/无效值 - null、undefined、空字符串等',
    descriptionEn: 'Null/Invalid Values - null, undefined, empty strings, etc.',
    characteristics: ['测试 null 处理', '测试 undefined 处理', '测试默认值'],
  },
  boundary: {
    type: 'boundary',
    descriptionZh: '边界值 - 最小值、最大值、长度限制的边界',
    descriptionEn: 'Boundary Values - min, max, length limits at edges',
    characteristics: ['最小值-1', '最大值+1', '0', '最长/最短长度'],
  },
  injection: {
    type: 'injection',
    descriptionZh: '注入攻击 - SQL、JavaScript、HTML、命令注入等',
    descriptionEn: 'Injection Attacks - SQL, JavaScript, HTML, command injection',
    characteristics: ['SQL 注入语句', '脚本代码', '特殊字符'],
  },
  format: {
    type: 'format',
    descriptionZh: '格式错误 - 违反指定格式的数据',
    descriptionEn: 'Format Errors - Data that violates the specified format',
    characteristics: ['缺少必需部分', '额外的意外字符', '错误的分隔符'],
  },
  semantic: {
    type: 'semantic',
    descriptionZh: '语义错误 - 格式正确但业务逻辑错误',
    descriptionEn: 'Semantic Errors - Valid format but incorrect business logic',
    characteristics: ['逻辑上不合理', '业务规则违反', '上下文不匹配'],
  },
};
