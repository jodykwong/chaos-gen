import type { FieldInfo } from '../../shared/types/schema.types.js';
import type { ChaosData } from '../../shared/types/chaos.types.js';
import type { Result } from '../../shared/types/result.types.js';
import { Ok, Err } from '../../shared/types/result.types.js';
import type { BoundaryGenerationError } from './types.js';
import { BoundaryGenerationErrorCode } from './types.js';

/**
 * 边界值和空值数据生成器
 * 基于 Schema 约束条件计算字段的边界值
 */
export class BoundaryDataGenerator {
  /**
   * 为给定字段生成边界值灾难数据
   * @param field 字段信息（包含类型和约束）
   * @returns 边界值灾难数据数组
   */
  static generateBoundaryData(field: FieldInfo): Result<ChaosData[], BoundaryGenerationError> {
    try {
      const { type } = field;

      switch (type) {
        case 'string':
          return Ok(this.generateStringBoundaries(field));
        case 'integer':
        case 'number':
          return Ok(this.generateNumericBoundaries(field));
        case 'array':
          return Ok(this.generateArrayBoundaries(field));
        case 'boolean':
          return Ok(this.generateBooleanBoundaries(field));
        case 'object':
          // 对象类型暂时返回空数组
          return Ok([]);
        case 'null':
          // null 类型返回 null
          return Ok([{
            field: field.path,
            value: null,
            category: 'boundary',
            severity: 'low',
            description: 'Null value',
            suggestion: '检查系统是否正确处理了 null 值',
            confidence: 1.0
          }]);
        default:
          return Err({
            code: BoundaryGenerationErrorCode.INVALID_FIELD_TYPE,
            message: `Unsupported field type: ${type}`,
            field: field.path
          });
      }
    } catch (error) {
      return Err({
        code: BoundaryGenerationErrorCode.UNKNOWN,
        message: `Error generating boundary data: ${error instanceof Error ? error.message : String(error)}`,
        field: field.path
      });
    }
  }

  /**
   * 生成字符串字段的边界值（空值、长度边界）
   * @param field 字符串字段
   * @returns 边界值数组
   */
  private static generateStringBoundaries(field: FieldInfo): ChaosData[] {
    const result: ChaosData[] = [];
    const { minLength, maxLength } = field.constraints;

    // 空值变体 (3 种)
    result.push({
      field: field.path,
      value: null,
      category: 'boundary',
      severity: 'high',
      description: 'Empty value: null',
      suggestion: '检查系统是否正确处理了 null 值',
      confidence: 1.0
    });

    result.push({
      field: field.path,
      value: '',
      category: 'boundary',
      severity: 'high',
      description: 'Empty value: empty string',
      suggestion: '检查系统是否正确处理了空字符串',
      confidence: 1.0
    });

    result.push({
      field: field.path,
      value: 'undefined',
      category: 'boundary',
      severity: 'medium',
      description: 'Empty value: undefined (as string)',
      suggestion: '检查系统是否错误地处理了字符串 "undefined"',
      confidence: 0.8
    });

    // 长度边界值（如果有约束）
    if (typeof maxLength === 'number') {
      // 长度下限外 (如果 maxLength > 0)
      if (maxLength > 0) {
        const str = 'a'.repeat(maxLength - 1);
        result.push({
          field: field.path,
          value: str,
          category: 'boundary',
          severity: 'medium',
          description: `String length = ${maxLength - 1} (below max)`,
          suggestion: `检查系统是否正确处理了长度为 ${maxLength - 1} 的字符串`,
          confidence: 0.9
        });
      }

      // 长度上限边界
      const str = 'a'.repeat(maxLength);
      result.push({
        field: field.path,
        value: str,
        category: 'boundary',
        severity: 'medium',
        description: `String length = ${maxLength} (at max)`,
        suggestion: `检查系统是否正确处理了长度为 ${maxLength} 的字符串`,
        confidence: 0.95
      });

      // 长度上限外
      const str2 = 'a'.repeat(maxLength + 1);
      result.push({
        field: field.path,
        value: str2,
        category: 'boundary',
        severity: 'high',
        description: `String length = ${maxLength + 1} (above max)`,
        suggestion: `检查系统是否拒绝或截断了长度为 ${maxLength + 1} 的字符串`,
        confidence: 0.95
      });

      // 极端长字符串（如果小于 1MB 限制）
      if (maxLength < 100000) {
        try {
          const str3 = 'a'.repeat(10000);
          result.push({
            field: field.path,
            value: str3,
            category: 'boundary',
            severity: 'high',
            description: 'String length = 10000 (extreme)',
            suggestion: '检查系统是否能处理极长字符串',
            confidence: 0.85
          });
        } catch {
          // 忽略生成极长字符串的失败
        }
      }
    }

    // 处理 minLength 约束
    if (typeof minLength === 'number' && minLength > 0) {
      // 长度下限外
      const str = 'a'.repeat(Math.max(0, minLength - 1));
      result.push({
        field: field.path,
        value: str,
        category: 'boundary',
        severity: 'high',
        description: `String length = ${minLength - 1} (below min)`,
        suggestion: `检查系统是否拒绝了长度为 ${minLength - 1} 的字符串`,
        confidence: 0.95
      });

      // 长度下限边界
      const str2 = 'a'.repeat(minLength);
      result.push({
        field: field.path,
        value: str2,
        category: 'boundary',
        severity: 'medium',
        description: `String length = ${minLength} (at min)`,
        suggestion: `检查系统是否正确处理了长度为 ${minLength} 的字符串`,
        confidence: 0.9
      });
    }

    return result;
  }

  /**
   * 生成数值字段的边界值（极端值、约束边界）
   * @param field 数值字段
   * @returns 边界值数组
   */
  private static generateNumericBoundaries(field: FieldInfo): ChaosData[] {
    const result: ChaosData[] = [];
    const { minimum, maximum, multipleOf } = field.constraints;

    // 计算边界值
    const boundaries = this.calculateNumericBoundaries(minimum, maximum, multipleOf);

    for (const boundaryValue of boundaries) {
      let description = '';
      let severity: 'high' | 'medium' | 'low' = 'medium';
      const confidence = 0.9;

      if (typeof minimum === 'number' && typeof maximum === 'number') {
        if (boundaryValue < minimum) {
          description = `Numeric boundary: ${boundaryValue} (below minimum ${minimum})`;
          severity = 'high';
        } else if (boundaryValue > maximum) {
          description = `Numeric boundary: ${boundaryValue} (above maximum ${maximum})`;
          severity = 'high';
        } else {
          description = `Numeric boundary: ${boundaryValue}`;
          severity = 'medium';
        }
      } else {
        description = `Numeric boundary: ${boundaryValue}`;
      }

      result.push({
        field: field.path,
        value: boundaryValue,
        category: 'boundary',
        severity,
        description,
        suggestion: `检查系统是否正确处理了数值 ${boundaryValue}`,
        confidence
      });
    }

    // 如果无约束，添加特殊数值
    if (typeof minimum === 'undefined' && typeof maximum === 'undefined') {
      result.push(
        {
          field: field.path,
          value: 'NaN',
          category: 'boundary',
          severity: 'high',
          description: 'Special numeric: NaN',
          suggestion: '检查系统是否正确处理了 NaN 值',
          confidence: 0.85
        },
        {
          field: field.path,
          value: 'Infinity',
          category: 'boundary',
          severity: 'high',
          description: 'Special numeric: Infinity',
          suggestion: '检查系统是否正确处理了 Infinity 值',
          confidence: 0.85
        },
        {
          field: field.path,
          value: '-Infinity',
          category: 'boundary',
          severity: 'high',
          description: 'Special numeric: -Infinity',
          suggestion: '检查系统是否正确处理了 -Infinity 值',
          confidence: 0.85
        }
      );
    }

    return result;
  }

  /**
   * 生成数组字段的边界值（空数组、大小边界）
   * @param field 数组字段
   * @returns 边界值数组
   */
  private static generateArrayBoundaries(field: FieldInfo): ChaosData[] {
    const result: ChaosData[] = [];
    const { minItems, maxItems } = field.constraints;

    // 空数组
    result.push({
      field: field.path,
      value: [],
      category: 'boundary',
      severity: 'high',
      description: 'Empty array',
      suggestion: '检查系统是否正确处理了空数组',
      confidence: 1.0
    });

    // 最小项数边界
    if (typeof minItems === 'number' && minItems > 0) {
      if (minItems > 1) {
        result.push({
          field: field.path,
          value: Array(minItems - 1).fill(null),
          category: 'boundary',
          severity: 'high',
          description: `Array with ${minItems - 1} items (below min)`,
          suggestion: `检查系统是否拒绝了包含 ${minItems - 1} 项的数组`,
          confidence: 0.95
        });
      }

      result.push({
        field: field.path,
        value: Array(minItems).fill(null),
        category: 'boundary',
        severity: 'medium',
        description: `Array with ${minItems} items (at min)`,
        suggestion: `检查系统是否正确处理了包含 ${minItems} 项的数组`,
        confidence: 0.9
      });
    }

    // 最大项数边界
    if (typeof maxItems === 'number') {
      result.push({
        field: field.path,
        value: Array(maxItems).fill(null),
        category: 'boundary',
        severity: 'medium',
        description: `Array with ${maxItems} items (at max)`,
        suggestion: `检查系统是否正确处理了包含 ${maxItems} 项的数组`,
        confidence: 0.9
      });

      result.push({
        field: field.path,
        value: Array(maxItems + 1).fill(null),
        category: 'boundary',
        severity: 'high',
        description: `Array with ${maxItems + 1} items (above max)`,
        suggestion: `检查系统是否拒绝或截断了包含 ${maxItems + 1} 项的数组`,
        confidence: 0.95
      });
    } else {
      // 无上限约束，生成一个较大的数组
      result.push({
        field: field.path,
        value: Array(100).fill(null),
        category: 'boundary',
        severity: 'medium',
        description: 'Array with 100 items (large)',
        suggestion: '检查系统是否能处理较大的数组',
        confidence: 0.8
      });
    }

    return result;
  }

  /**
   * 生成 boolean 字段的边界值
   * @param field boolean 字段
   * @returns 边界值数组
   */
  private static generateBooleanBoundaries(field: FieldInfo): ChaosData[] {
    return [{
      field: field.path,
      value: null,
      category: 'boundary',
      severity: 'medium',
      description: 'Null value for boolean field',
      suggestion: '检查系统是否正确处理了 boolean 字段的 null 值',
      confidence: 0.9
    }];
  }

  /**
   * 根据约束条件计算数值的边界值
   * @param minimum minimum 约束
   * @param maximum maximum 约束
   * @param multipleOf multipleOf 约束
   * @returns 应该测试的数值列表
   */
  private static calculateNumericBoundaries(
    minimum?: number,
    maximum?: number,
    multipleOf?: number
  ): number[] {
    const boundaries: number[] = [];

    // 检查约束冲突
    if (typeof minimum === 'number' && typeof maximum === 'number' && minimum > maximum) {
      // 约束冲突，但我们仍然返回边界值，让系统决定如何处理
    }

    if (typeof minimum === 'number' && typeof maximum === 'number') {
      // 有明确的范围约束
      boundaries.push(minimum - 1);        // 下限外
      boundaries.push(minimum);             // 下限边界
      boundaries.push(maximum);             // 上限边界
      boundaries.push(maximum + 1);         // 上限外

      // 如果有中间值，添加
      if (maximum - minimum > 1) {
        boundaries.push(Math.floor((minimum + maximum) / 2));
      }

      // 如果有 multipleOf 约束，添加违反倍数的值
      if (typeof multipleOf === 'number' && multipleOf > 0) {
        const firstViolation = minimum + 1;
        if (firstViolation % multipleOf !== 0 && firstViolation <= maximum) {
          boundaries.push(firstViolation);
        }
      }
    } else if (typeof minimum === 'number') {
      // 仅有下限
      boundaries.push(minimum - 1);
      boundaries.push(minimum);
      boundaries.push(minimum + 1);
      boundaries.push(minimum + 1000);
    } else if (typeof maximum === 'number') {
      // 仅有上限
      boundaries.push(0);
      boundaries.push(maximum - 1);
      boundaries.push(maximum);
      boundaries.push(maximum + 1);
    } else {
      // 无约束
      boundaries.push(-1);
      boundaries.push(0);
      boundaries.push(1);
      boundaries.push(Number.MAX_SAFE_INTEGER);
      boundaries.push(-Number.MAX_SAFE_INTEGER);
    }

    // 去重和排序
    return [...new Set(boundaries)].sort((a, b) => a - b);
  }
}
