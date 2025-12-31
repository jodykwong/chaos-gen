// 灾难数据类型映射 (Story 2.3)
// 根据字段信息和语义标签，确定应该生成的灾难数据类型

import type { FieldInfo } from '../../shared/types/schema.types.js';
import type { ChaosDataType } from '../../shared/types/chaos.types.js';
import type { FieldSemantics, FieldSemanticLabel } from './types.js';

/**
 * 根据字段信息和语义标签，确定灾难数据类型
 *
 * @param field 字段信息
 * @param semantics 字段的语义识别结果
 * @returns 应该为此字段生成的灾难数据类型数组
 */
export function mapFieldToChaosTypes(
  field: FieldInfo,
  semantics: FieldSemantics,
  options?: { includeNullValues?: boolean }
): ChaosDataType[] {
  const includeNull = options?.includeNullValues !== false;

  // 根据字段类型分别处理
  switch (field.type) {
    case 'string':
      return mapStringFieldToChaosTypes(semantics.label, field, includeNull);

    case 'integer':
    case 'number':
      return mapNumericFieldToChaosTypes(field, includeNull);

    case 'boolean':
      return includeNull ? ['null'] : [];

    case 'array':
      return mapArrayFieldToChaosTypes(field, includeNull);

    case 'object':
      // 对象字段本身不生成灾难数据，由递归处理其字段
      return includeNull ? ['null'] : [];

    case 'null':
      return ['null'];

    default:
      return includeNull ? ['null'] : [];
  }
}

/**
 * 字符串字段的灾难数据类型映射
 */
function mapStringFieldToChaosTypes(
  semanticLabel: FieldSemanticLabel,
  field: FieldInfo,
  includeNull: boolean
): ChaosDataType[] {
  const types: ChaosDataType[] = [];

  // 所有字符串字段都包含 boundary 类型（长度边界）
  types.push('boundary');

  switch (semanticLabel) {
    case 'email':
      types.push('format', 'injection', 'semantic');
      break;

    case 'url':
      types.push('format', 'injection', 'semantic');
      break;

    case 'phone':
      types.push('format', 'injection');
      break;

    case 'date':
      types.push('format');
      break;

    case 'password':
      types.push('injection', 'format');
      break;

    case 'uuid':
      types.push('format');
      break;

    case 'ipv4':
    case 'ipv6':
      types.push('format');
      break;

    case 'age':
    case 'generic':
    default:
      types.push('format', 'injection');
      break;
  }

  // 检查是否有长度约束（有约束则边界测试更重要）
  if (
    field.constraints.minLength !== undefined ||
    field.constraints.maxLength !== undefined
  ) {
    // boundary 已包含，不需要额外处理
  }

  if (includeNull) {
    types.push('null');
  }

  return types;
}

/**
 * 数值字段的灾难数据类型映射
 */
function mapNumericFieldToChaosTypes(
  field: FieldInfo,
  includeNull: boolean
): ChaosDataType[] {
  const types: ChaosDataType[] = [];

  // 数值字段总是有 boundary 类型（最小值、最大值、边界）
  types.push('boundary');

  // 如果有范围约束（minimum、maximum），边界测试更重要
  if (
    field.constraints.minimum !== undefined ||
    field.constraints.maximum !== undefined ||
    field.constraints.exclusiveMinimum !== undefined ||
    field.constraints.exclusiveMaximum !== undefined ||
    field.constraints.multipleOf !== undefined
  ) {
    // boundary 已包含，不需要额外处理
  }

  if (includeNull) {
    types.push('null');
  }

  return types;
}

/**
 * 数组字段的灾难数据类型映射
 */
function mapArrayFieldToChaosTypes(
  field: FieldInfo,
  includeNull: boolean
): ChaosDataType[] {
  const types: ChaosDataType[] = [];

  // 数组字段检查 minItems/maxItems 边界
  if (
    field.constraints.minItems !== undefined ||
    field.constraints.maxItems !== undefined
  ) {
    types.push('boundary');
  }

  if (includeNull) {
    types.push('null');
  }

  // 如果没有边界约束且没有 null，返回 empty（空数组）
  if (types.length === 0) {
    types.push('null');
  }

  return types;
}

/**
 * 生成灾难数据类型的人类可读描述
 */
export function describeChaosType(
  type: ChaosDataType,
  language: 'zh' | 'en' = 'zh'
): string {
  const descriptions: Record<ChaosDataType, { zh: string; en: string }> = {
    null: {
      zh: '空值 (null、undefined、空字符串)',
      en: 'Null values (null, undefined, empty strings)',
    },
    boundary: {
      zh: '边界值 (最小值、最大值、长度限制)',
      en: 'Boundary values (min, max, length limits)',
    },
    injection: {
      zh: '注入攻击 (SQL、脚本、命令注入)',
      en: 'Injection attacks (SQL, script, command injection)',
    },
    format: {
      zh: '格式错误 (违反指定格式)',
      en: 'Format errors (violates specified format)',
    },
    semantic: {
      zh: '语义错误 (格式对但逻辑错)',
      en: 'Semantic errors (valid format but wrong logic)',
    },
  };

  return descriptions[type]?.[language] || type;
}
