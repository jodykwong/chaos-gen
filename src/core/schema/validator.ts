import Ajv from 'ajv';
import { SchemaError } from '../../shared/errors/schema-error.js';
import type { Result } from '../../shared/types/result.types.js';
import type { FieldInfo } from '../../shared/types/schema.types.js';
import { extractFields } from './field-extractor.js';
import { getWarningCollector, WarningLevel } from '../../shared/utils/warnings.js';

/**
 * Schema 验证结果
 */
export interface ValidateResult {
  version: string;
  fieldCount: number;
  fields?: FieldInfo[];
}

/**
 * Ajv 实例配置
 * 支持多版本 JSON Schema 验证
 * 使用自定义 logger 捕获警告到 WarningCollector
 */
const ajv = new Ajv({
  strict: false,        // 允许非严格模式的 Schema
  allErrors: true,      // 收集所有错误
  verbose: true,        // 详细错误信息
  validateSchema: true, // 验证 Schema 本身的格式
  logger: {
    // 自定义 logger 捕获 Ajv 警告
    warn: (message: string) => {
      const collector = getWarningCollector();
      collector.add(message, WarningLevel.WARN);
    },
    error: (message: string) => {
      // 错误不通过 logger，Ajv 会抛出异常
      console.error(message);
    },
    log: () => {
      // 忽略普通日志
    }
  }
});

/**
 * 验证 JSON Schema
 * @param schema - 待验证的 Schema 对象
 * @returns Result 包含验证结果或错误
 */
export function validateSchema(
  schema: unknown
): Result<ValidateResult, SchemaError> {
  // 1. 基本格式检查 - 数组不是有效的 Schema 根对象
  if (Array.isArray(schema)) {
    return {
      ok: false,
      error: SchemaError.validationError('Schema 必须是一个 JSON 对象', {
        suggestion: '确保 Schema 是一个有效的 JSON 对象，而不是数组或基本类型'
      })
    };
  }

  if (typeof schema !== 'object' || schema === null) {
    return {
      ok: false,
      error: SchemaError.validationError('Schema 必须是一个 JSON 对象', {
        suggestion: '确保 Schema 是一个有效的 JSON 对象，而不是数组或基本类型'
      })
    };
  }

  // 2. 检测 Schema 版本
  const version = detectSchemaVersion(schema);

  // 3. 使用 Ajv 验证 Schema
  try {
    // Ajv.validateSchema 可能不验证，只是编译检查
    // 我们需要用 compile 来确保 Schema 是可用的
    try {
      ajv.compile(schema);
    } catch (compileError: unknown) {
      // Extract all Ajv errors if available
      const ajvErrors = (compileError as any).errors || [];

      const allErrors = ajvErrors.length > 0
        ? ajvErrors.map((err: any) => ({
            path: err.instancePath || err.schemaPath || '',
            message: err.message || 'Unknown error',
            keyword: err.keyword,
            params: err.params
          }))
        : [];

      const message =
        allErrors.length > 0
          ? `Schema 验证失败 (${allErrors.length} 个错误)`
          : `Schema 格式错误: ${(compileError as Error).message}`;

      return {
        ok: false,
        error: SchemaError.validationError(message, {
          allErrors: allErrors.length > 0 ? allErrors : undefined,
          suggestion: '请参考 JSON Schema 文档: https://json-schema.org/'
        })
      };
    }
  } catch (error) {
    return {
      ok: false,
      error: SchemaError.validationError(
        `Schema 验证失败: ${(error as Error).message}`,
        {}
      )
    };
  }

  // 4. 检测空 Schema（无字段定义）
  const schemaObj = schema as Record<string, unknown>;
  const hasProperties = schemaObj.properties &&
    typeof schemaObj.properties === 'object' &&
    !Array.isArray(schemaObj.properties) &&
    Object.keys(schemaObj.properties).length > 0;

  if (!hasProperties) {
    return {
      ok: false,
      error: new SchemaError(
        'EMPTY_SCHEMA',
        'Schema 为空，无法生成测试数据',
        {
          type: 'https://chaos-gen.dev/errors/empty-schema',
          title: '空 Schema',
          detail: 'Schema 未定义任何 properties 字段，无法提取字段信息或生成测试数据',
          suggestion: '请在 Schema 中添加至少一个字段定义。参考: https://json-schema.org/'
        }
      )
    };
  }

  // 5. 统计字段数量并提取字段信息
  const fields = extractFields(schemaObj);
  const fieldCount = fields.length;

  return {
    ok: true,
    value: { version, fieldCount, fields }
  };
}

/**
 * 检测 JSON Schema 版本
 */
function detectSchemaVersion(schema: unknown): string {
  if (typeof schema !== 'object' || schema === null) {
    return 'unknown';
  }

  const schemaObj = schema as Record<string, unknown>;

  // 检查 $schema 字段
  if (schemaObj.$schema) {
    const schemaUri = String(schemaObj.$schema);

    if (schemaUri.includes('draft-07') || schemaUri.includes('draft/7')) {
      return 'Draft-07';
    }
    if (schemaUri.includes('draft-06') || schemaUri.includes('draft/6')) {
      return 'Draft-06';
    }
    if (schemaUri.includes('draft-04') || schemaUri.includes('draft/4')) {
      return 'Draft-04';
    }
    if (schemaUri.includes('2019-09')) {
      return 'Draft 2019-09';
    }
    if (schemaUri.includes('2020-12')) {
      return 'Draft 2020-12';
    }
  }

  // 默认假设 Draft-07（最常用）
  return 'Draft-07';
}
