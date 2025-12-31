import type { FieldInfo, FieldType, SchemaConstraints } from '../../shared/types/schema.types.js';
import { getWarningCollector, WarningLevel } from '../../shared/utils/warnings.js';

/**
 * 从 JSON Schema 中提取所有字段信息
 * @param schema - JSON Schema 对象
 * @param maxDepth - 最大递归深度（默认 10）
 * @returns 字段信息数组
 */
export function extractFields(
  schema: unknown,
  maxDepth: number = 10
): FieldInfo[] {
  const fields: FieldInfo[] = [];
  const requiredFields = new Set<string>();

  if (typeof schema !== 'object' || schema === null) {
    return fields;
  }

  const schemaObj = schema as Record<string, unknown>;

  // 收集必需字段
  if (Array.isArray(schemaObj.required)) {
    schemaObj.required.forEach((field: unknown) => {
      if (typeof field === 'string') {
        requiredFields.add(field);
      }
    });
  }

  // 遍历 properties
  if (schemaObj.properties && typeof schemaObj.properties === 'object') {
    traverseProperties(
      schemaObj.properties as Record<string, unknown>,
      '',
      fields,
      requiredFields,
      0,
      maxDepth
    );
  }

  return fields;
}

/**
 * 递归遍历 properties
 */
function traverseProperties(
  properties: Record<string, unknown>,
  parentPath: string,
  fields: FieldInfo[],
  requiredFields: Set<string>,
  currentDepth: number,
  maxDepth: number
): void {
  const collector = getWarningCollector();

  // 深度警告检查（只在第一次到达深度5时警告）
  if (currentDepth === 5) {
    collector.add(
      'Schema 嵌套深度超过 5 层，可能影响生成性能',
      WarningLevel.WARN,
      { currentDepth, maxDepth }
    );
  }

  if (currentDepth >= maxDepth) {
    collector.add(
      `已达到最大递归深度 ${maxDepth}，停止解析更深层级`,
      WarningLevel.WARN,
      { maxDepth }
    );
    return; // 防止无限递归
  }

  for (const [key, value] of Object.entries(properties)) {
    const path = parentPath ? `${parentPath}.${key}` : key;
    const fieldSchema = value as Record<string, unknown>;

    // 提取字段信息
    const fieldInfo: FieldInfo = {
      path,
      type: extractFieldType(fieldSchema, path),
      constraints: extractConstraints(fieldSchema),
      required: requiredFields.has(key),
      description: typeof fieldSchema.description === 'string'
        ? fieldSchema.description
        : undefined
    };

    fields.push(fieldInfo);

    // 递归处理嵌套对象
    if (fieldInfo.type === 'object' && fieldSchema.properties) {
      const nestedRequired = new Set<string>();
      if (Array.isArray(fieldSchema.required)) {
        fieldSchema.required.forEach((field: unknown) => {
          if (typeof field === 'string') nestedRequired.add(field);
        });
      }

      traverseProperties(
        fieldSchema.properties as Record<string, unknown>,
        path,
        fields,
        nestedRequired,
        currentDepth + 1,
        maxDepth
      );
    }

    // 递归处理数组项
    if (fieldInfo.type === 'array' && fieldSchema.items) {
      const items = fieldSchema.items as Record<string, unknown>;
      if (items.type === 'object' && items.properties) {
        traverseProperties(
          items.properties as Record<string, unknown>,
          `${path}[]`,
          fields,
          new Set(),
          currentDepth + 1,
          maxDepth
        );
      }
    }
  }
}

/**
 * 提取字段类型
 * @param fieldSchema - 字段 Schema 对象
 * @param fieldPath - 字段路径（用于警告消息）
 */
function extractFieldType(fieldSchema: Record<string, unknown>, fieldPath: string): FieldType {
  const type = fieldSchema.type;
  const collector = getWarningCollector();

  // 处理类型缺失的情况
  if (type === undefined) {
    collector.add(
      `字段 "${fieldPath}" 缺失 type 定义，默认为 string`,
      WarningLevel.WARN,
      { field: fieldPath, defaultType: 'string' }
    );
    return 'string';  // 默认类型
  }

  if (typeof type === 'string') {
    switch (type) {
      case 'string': return 'string';
      case 'integer': return 'integer';
      case 'number': return 'number';
      case 'boolean': return 'boolean';
      case 'array': return 'array';
      case 'object': return 'object';
      case 'null': return 'null';
      default:
        // 未知类型产生警告
        collector.add(
          `字段 "${fieldPath}" 类型 "${type}" 未识别，默认为 unknown`,
          WarningLevel.WARN,
          { field: fieldPath, unknownType: type }
        );
        return 'unknown';
    }
  }

  // 处理多类型（如 ["string", "null"]）
  if (Array.isArray(type) && type.length > 0) {
    return extractFieldType({ type: type[0] }, fieldPath);
  }

  return 'unknown';
}

/**
 * 提取字段约束
 */
function extractConstraints(fieldSchema: Record<string, unknown>): SchemaConstraints {
  const constraints: SchemaConstraints = {};

  // 字符串约束
  if (typeof fieldSchema.minLength === 'number') {
    constraints.minLength = fieldSchema.minLength;
  }
  if (typeof fieldSchema.maxLength === 'number') {
    constraints.maxLength = fieldSchema.maxLength;
  }
  if (typeof fieldSchema.pattern === 'string') {
    constraints.pattern = fieldSchema.pattern;
  }
  if (typeof fieldSchema.format === 'string') {
    constraints.format = fieldSchema.format;
  }
  if (Array.isArray(fieldSchema.enum)) {
    constraints.enum = fieldSchema.enum;
  }

  // 数值约束
  if (typeof fieldSchema.minimum === 'number') {
    constraints.minimum = fieldSchema.minimum;
  }
  if (typeof fieldSchema.maximum === 'number') {
    constraints.maximum = fieldSchema.maximum;
  }
  if (typeof fieldSchema.exclusiveMinimum === 'number') {
    constraints.exclusiveMinimum = fieldSchema.exclusiveMinimum;
  }
  if (typeof fieldSchema.exclusiveMaximum === 'number') {
    constraints.exclusiveMaximum = fieldSchema.exclusiveMaximum;
  }
  if (typeof fieldSchema.multipleOf === 'number') {
    constraints.multipleOf = fieldSchema.multipleOf;
  }

  // 数组约束
  if (typeof fieldSchema.minItems === 'number') {
    constraints.minItems = fieldSchema.minItems;
  }
  if (typeof fieldSchema.maxItems === 'number') {
    constraints.maxItems = fieldSchema.maxItems;
  }
  if (typeof fieldSchema.uniqueItems === 'boolean') {
    constraints.uniqueItems = fieldSchema.uniqueItems;
  }

  // 对象约束
  if (typeof fieldSchema.minProperties === 'number') {
    constraints.minProperties = fieldSchema.minProperties;
  }
  if (typeof fieldSchema.maxProperties === 'number') {
    constraints.maxProperties = fieldSchema.maxProperties;
  }

  return constraints;
}
