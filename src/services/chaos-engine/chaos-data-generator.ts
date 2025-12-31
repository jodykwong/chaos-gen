import type { FieldInfo } from '../../shared/types/schema.types.js';
import type { ChaosData } from '../../shared/types/chaos.types.js';
import type { Result } from '../../shared/types/result.types.js';
import { Ok, Err } from '../../shared/types/result.types.js';
import { extractFields } from '../../core/schema/field-extractor.js';
import { validateSchema } from '../../core/schema/validator.js';
import { BoundaryDataGenerator } from '../boundary-generator/index.js';
import { InjectionDataGenerator } from '../injection-generator/index.js';
import { initGlobalRandom, resetGlobalRandom, getGlobalRandom } from '../../shared/utils/seeded-random.js';
import type {
  ChaosDataGenerationError,
  ChaosDataGenerationOptions,
  ChaosDataGenerationResult,
  ChaosDataFilters,
  GenerationSummary
} from './types.js';
import { ChaosDataGenerationErrorCode } from './types.js';

/**
 * 灾难数据生成引擎
 * 集成所有数据生成器（边界值、注入数据等）
 */
export class ChaosDataGenerator {
  /**
   * 生成灾难测试数据
   * @param schema JSON Schema 对象
   * @param options 生成选项
   * @returns 灾难数据生成结果
   */
  static generateChaosData(
    schema: unknown,
    options?: ChaosDataGenerationOptions
  ): Result<ChaosDataGenerationResult, ChaosDataGenerationError> {
    try {
      // 初始化随机数生成器（如果提供了 seed）
      if (options?.seed !== undefined) {
        initGlobalRandom(options.seed);
      } else {
        // 重置为随机 seed
        resetGlobalRandom();
        initGlobalRandom();
      }

      // 1. 验证 Schema
      const validateResult = validateSchema(schema);
      if (!validateResult.ok) {
        return Err({
          code: ChaosDataGenerationErrorCode.SCHEMA_INVALID,
          message: 'Schema 验证失败：' + validateResult.error.message,
          details: validateResult.error
        });
      }

      const { version, fieldCount } = validateResult.value;

      // 2. 提取字段信息
      const fields = extractFields(schema);

      if (fieldCount === 0) {
        return Ok({
          schema: { version, fieldCount },
          summary: {
            totalData: 0,
            categories: { boundary: 0, injection: 0, format: 0 },
            byField: {},
            seed: options?.seed
          },
          data: [],
          generatedAt: new Date().toISOString()
        });
      }

      // 3. 生成所有灾难数据
      const allData = this.generateAllChaosData(fields, options);

      // 4. 应用过滤条件
      const filters = this.buildFiltersFromOptions(options);
      const filteredData = this.applyFilters(allData, filters);

      // 5. 生成摘要统计
      const summary = this.generateSummary(filteredData, options?.seed);

      return Ok({
        schema: { version, fieldCount },
        summary,
        data: filteredData,
        generatedAt: new Date().toISOString()
      });
    } catch (error) {
      return Err({
        code: ChaosDataGenerationErrorCode.UNKNOWN,
        message: `灾难数据生成出错: ${error instanceof Error ? error.message : String(error)}`
      });
    }
  }

  /**
   * 为所有字段生成灾难数据
   * @private
   */
  private static generateAllChaosData(
    fields: FieldInfo[],
    _options?: ChaosDataGenerationOptions
  ): ChaosData[] {
    const result: ChaosData[] = [];

    for (const field of fields) {
      // 1. 生成边界值数据（非对象、非数组类型）
      if (field.type !== 'object') {
        const boundaryResult = BoundaryDataGenerator.generateBoundaryData(field);
        if (boundaryResult.ok) {
          result.push(...boundaryResult.value);
        }
      }

      // 2. 生成注入数据（仅字符串字段）
      if (field.type === 'string') {
        const injectionResult = InjectionDataGenerator.generateInjectionData(field, {
          includeFormatAnomalies: true
        });
        if (injectionResult.ok) {
          result.push(...injectionResult.value);
        }
      }
    }

    return result;
  }

  /**
   * 从选项构建过滤条件
   * @private
   */
  private static buildFiltersFromOptions(
    options?: ChaosDataGenerationOptions
  ): ChaosDataFilters {
    return {
      categories: options?.categories,
      severity: options?.severity,
      fields: options?.fields,
      limit: options?.limit
    };
  }

  /**
   * 应用过滤条件
   * @private
   */
  static applyFilters(
    data: ChaosData[],
    filters: ChaosDataFilters
  ): ChaosData[] {
    let result = data;

    // 按类别过滤
    if (filters.categories && filters.categories.length > 0) {
      result = result.filter(d => filters.categories!.includes(d.category as any));
    }

    // 按严重性过滤
    if (filters.severity && filters.severity.length > 0) {
      result = result.filter(d => filters.severity!.includes(d.severity));
    }

    // 按字段过滤
    if (filters.fields && filters.fields.length > 0) {
      result = result.filter(d => filters.fields!.includes(d.field));
    }

    // 限制数量 - 使用 SeededRandom 打乱后取前 N 个
    if (filters.limit && filters.limit > 0) {
      const random = getGlobalRandom();
      result = random.shuffle(result).slice(0, filters.limit);
    }

    return result;
  }

  /**
   * 生成摘要统计
   * @private
   */
  private static generateSummary(data: ChaosData[], seed?: number): GenerationSummary {
    const summary: GenerationSummary = {
      totalData: data.length,
      categories: {
        boundary: 0,
        injection: 0,
        format: 0
      },
      byField: {},
      seed  // 记录使用的 seed
    };

    // 统计各类别
    for (const item of data) {
      // 统计类别（兼容 'injection' 和 'format' 分别计数）
      if (item.category === 'boundary') {
        summary.categories.boundary++;
      } else if (item.category === 'injection') {
        summary.categories.injection++;
      } else if (item.category === 'format') {
        summary.categories.format++;
      }

      // 统计字段
      if (!summary.byField[item.field]) {
        summary.byField[item.field] = 0;
      }
      summary.byField[item.field]++;
    }

    return summary;
  }
}
