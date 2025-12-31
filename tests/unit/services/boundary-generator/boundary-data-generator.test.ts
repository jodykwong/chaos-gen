/**
 * BoundaryDataGenerator 单元测试 (Story 2.4)
 * 测试边界值数据生成的所有场景：字符串、数值、数组、boolean 等
 */

import { describe, it, expect } from 'vitest';
import { BoundaryDataGenerator } from '../../../../src/services/boundary-generator/index.js';
import { BoundaryGenerationErrorCode } from '../../../../src/services/boundary-generator/types.js';
import type { FieldInfo } from '../../../../src/shared/types/schema.types.js';

/**
 * 测试辅助函数：创建字段信息
 */
function createField(overrides: Partial<FieldInfo> = {}): FieldInfo {
  return {
    path: overrides.path || 'test_field',
    type: overrides.type || 'string',
    constraints: overrides.constraints || {},
    required: overrides.required || false,
    description: overrides.description || '',
    ...overrides
  };
}

describe('BoundaryDataGenerator', () => {
  // ============================================================
  // AC1: 字符串字段空值测试
  // ============================================================
  describe('AC1: 字符串字段空值', () => {
    it('应该为字符串生成空值变体 (null, "", "undefined")', () => {
      const field = createField({ name: 'email', type: 'string' });
      const result = BoundaryDataGenerator.generateBoundaryData(field);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const values = result.value.map(d => d.value);
      expect(values).toContain(null);
      expect(values).toContain('');
      expect(values).toContain('undefined');

      // 验证每条数据都有正确的类型和描述
      expect(result.value.every(d => d.category === 'boundary')).toBe(true);
      expect(result.value.length).toBeGreaterThanOrEqual(3);
    });

    it('应该为空字符串字段生成边界值', () => {
      const field = createField({ type: 'string' });
      const result = BoundaryDataGenerator.generateBoundaryData(field);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const data = result.value;
      expect(data.some(d => d.value === null)).toBe(true);
      expect(data.some(d => d.value === '')).toBe(true);
      expect(data.some(d => d.value === 'undefined')).toBe(true);
    });
  });

  // ============================================================
  // AC2: 字符串长度边界值 - maxLength
  // ============================================================
  describe('AC2: 字符串长度边界值 - maxLength', () => {
    it('应该为字符串生成 maxLength 相关的边界值', () => {
      const field = createField({
        type: 'string',
        constraints: { maxLength: 100 }
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const data = result.value;
      const lengths = data
        .filter(d => typeof d.value === 'string')
        .map(d => (d.value as string).length);

      // 验证包含边界值
      expect(lengths).toContain(99);   // 下限外
      expect(lengths).toContain(100);  // 边界
      expect(lengths).toContain(101);  // 上限外

      // 验证所有的数据都有描述
      expect(data.every(d => d.description)).toBe(true);

      // 验证长度边界值有相应的描述
      const lengthBoundaryData = data.filter(d => typeof d.value === 'string' && (d.value as string).length >= 99 && (d.value as string).length <= 101);
      expect(lengthBoundaryData.every(d => d.description.includes('String length'))).toBe(true);
    });

    it('应该为字符串生成超长字符串', () => {
      const field = createField({
        type: 'string',
        constraints: { maxLength: 100 }
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const data = result.value;
      const hasExtreme = data.some(d => typeof d.value === 'string' && (d.value as string).length === 10000);
      expect(hasExtreme).toBe(true);
    });
  });

  // ============================================================
  // AC3: 字符串长度边界值 - minLength
  // ============================================================
  describe('AC3: 字符串长度边界值 - minLength', () => {
    it('应该为字符串生成 minLength 相关的边界值', () => {
      const field = createField({
        type: 'string',
        constraints: { minLength: 5 }
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const data = result.value;
      const lengths = data
        .filter(d => typeof d.value === 'string')
        .map(d => (d.value as string).length);

      expect(lengths).toContain(4);  // 下限外
      expect(lengths).toContain(5);  // 边界
    });

    it('应该为字符串生成 min 和 max 长度边界值', () => {
      const field = createField({
        type: 'string',
        constraints: { minLength: 5, maxLength: 20 }
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const data = result.value;
      const lengths = data
        .filter(d => typeof d.value === 'string')
        .map(d => (d.value as string).length);

      expect(lengths).toContain(4);   // minLength - 1
      expect(lengths).toContain(5);   // minLength
      expect(lengths).toContain(20);  // maxLength
      expect(lengths).toContain(21);  // maxLength + 1
    });
  });

  // ============================================================
  // AC2: 数值字段边界值测试
  // ============================================================
  describe('AC2: 数值字段边界值', () => {
    it('应该为有约束的整数生成边界值', () => {
      const field = createField({
        type: 'integer',
        constraints: { minimum: 0, maximum: 150 }
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const values = result.value
        .filter(d => typeof d.value === 'number')
        .map(d => d.value as number);

      expect(values).toContain(-1);    // 下限外
      expect(values).toContain(0);     // 下限边界
      expect(values).toContain(150);   // 上限边界
      expect(values).toContain(151);   // 上限外
    });

    it('应该为无约束的数值生成特殊值', () => {
      const field = createField({
        type: 'number'
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const values = result.value.map(d => d.value);

      // 应该包含数值边界
      expect(values.some(v => typeof v === 'number' && v === 0)).toBe(true);
      expect(values.some(v => typeof v === 'number' && v === -1)).toBe(true);
      expect(values.some(v => typeof v === 'number' && v === Number.MAX_SAFE_INTEGER)).toBe(true);

      // 应该包含特殊字符串值
      expect(values).toContain('NaN');
      expect(values).toContain('Infinity');
      expect(values).toContain('-Infinity');
    });

    it('应该为仅有最小值的数值生成边界', () => {
      const field = createField({
        type: 'integer',
        constraints: { minimum: 1 }
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const values = result.value
        .filter(d => typeof d.value === 'number')
        .map(d => d.value as number);

      expect(values).toContain(0);    // 下限外
      expect(values).toContain(1);    // 下限边界
    });

    it('应该为仅有最大值的数值生成边界', () => {
      const field = createField({
        type: 'integer',
        constraints: { maximum: 100 }
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const values = result.value
        .filter(d => typeof d.value === 'number')
        .map(d => d.value as number);

      expect(values).toContain(100);  // 上限边界
      expect(values).toContain(101);  // 上限外
    });

    it('应该处理 multipleOf 约束', () => {
      const field = createField({
        type: 'integer',
        constraints: { minimum: 0, maximum: 100, multipleOf: 5 }
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const values = result.value
        .filter(d => typeof d.value === 'number')
        .map(d => d.value as number);

      // 应该包含倍数边界
      expect(values).toContain(0);    // 倍数
      expect(values).toContain(100);  // 倍数

      // 应该包含一些违反倍数的值
      const hasViolation = values.some(v => v % 5 !== 0);
      expect(hasViolation).toBe(true);
    });
  });

  // ============================================================
  // AC4: 数组字段边界值测试
  // ============================================================
  describe('AC4: 数组字段边界值', () => {
    it('应该为数组生成空数组和大小边界', () => {
      const field = createField({
        type: 'array',
        constraints: { maxItems: 10 }
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const data = result.value;
      const arrayData = data.filter(d => Array.isArray(d.value));
      const lengths = arrayData.map(d => (d.value as unknown[]).length);

      expect(lengths).toContain(0);   // 空数组
      expect(lengths).toContain(10);  // maxItems
      expect(lengths).toContain(11);  // maxItems + 1
    });

    it('应该处理 minItems 和 maxItems 约束', () => {
      const field = createField({
        type: 'array',
        constraints: { minItems: 1, maxItems: 5 }
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const data = result.value;
      const arrayData = data.filter(d => Array.isArray(d.value));
      const lengths = arrayData.map(d => (d.value as unknown[]).length);

      expect(lengths).toContain(0);   // 下限外
      expect(lengths).toContain(1);   // 下限边界
      expect(lengths).toContain(5);   // 上限边界
      expect(lengths).toContain(6);   // 上限外
    });

    it('应该为无约束的数组生成较大的边界数组', () => {
      const field = createField({
        type: 'array'
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const data = result.value;
      const arrayData = data.filter(d => Array.isArray(d.value));
      const lengths = arrayData.map(d => (d.value as unknown[]).length);

      expect(lengths).toContain(0);
      expect(Math.max(...lengths)).toBeGreaterThanOrEqual(100);
    });

    it('应该为仅有 minItems 的数组生成边界', () => {
      const field = createField({
        type: 'array',
        constraints: { minItems: 3 }
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const data = result.value;
      const arrayData = data.filter(d => Array.isArray(d.value));
      const lengths = arrayData.map(d => (d.value as unknown[]).length);

      expect(lengths).toContain(2);   // 下限外
      expect(lengths).toContain(3);   // 下限边界
    });
  });

  // ============================================================
  // AC5: Boolean 和其他类型
  // ============================================================
  describe('AC5: Boolean 和其他类型', () => {
    it('应该为 boolean 字段返回 null 作为唯一边界值', () => {
      const field = createField({
        type: 'boolean'
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const values = result.value.map(d => d.value);
      expect(values).toEqual([null]);
    });

    it('应该为 null 类型返回 null', () => {
      const field = createField({
        type: 'null'
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const values = result.value.map(d => d.value);
      expect(values).toContain(null);
    });

    it('应该为 object 类型返回空数组', () => {
      const field = createField({
        type: 'object'
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value).toEqual([]);
    });
  });

  // ============================================================
  // 数据质量验证
  // ============================================================
  describe('数据质量验证', () => {
    it('所有返回的数据都应有正确的字段结构', () => {
      const field = createField({
        type: 'string',
        constraints: { maxLength: 50 }
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const data = result.value;
      expect(data.every(d => d.field === field.path)).toBe(true);
      expect(data.every(d => typeof d.description === 'string')).toBe(true);
      expect(data.every(d => typeof d.suggestion === 'string')).toBe(true);
      expect(data.every(d => d.category === 'boundary')).toBe(true);
      expect(data.every(d => ['high', 'medium', 'low'].includes(d.severity))).toBe(true);
      expect(data.every(d => typeof d.confidence === 'number' && d.confidence >= 0 && d.confidence <= 1)).toBe(true);
    });

    it('所有返回的数据都应有不同的值（除非是相同类型的空值）', () => {
      const field = createField({
        type: 'integer',
        constraints: { minimum: 0, maximum: 10 }
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const data = result.value;
      const values = data.map(d => JSON.stringify(d.value));
      const uniqueValues = new Set(values);

      // 数值边界应该大多是唯一的
      expect(uniqueValues.size).toBeGreaterThanOrEqual(Math.floor(data.length * 0.7));
    });
  });

  // ============================================================
  // 边界情况和错误处理
  // ============================================================
  describe('边界情况和错误处理', () => {
    it('应该处理极小的 minLength', () => {
      const field = createField({
        type: 'string',
        constraints: { minLength: 1 }
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const data = result.value;
      const lengths = data
        .filter(d => typeof d.value === 'string')
        .map(d => (d.value as string).length);

      expect(lengths).toContain(0);  // 下限外
      expect(lengths).toContain(1);  // 边界
    });

    it('应该处理很大的 maxLength', () => {
      const field = createField({
        type: 'string',
        constraints: { maxLength: 100000 }
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const data = result.value;
      // 不应该生成 10000 长度的字符串，因为 maxLength 太大
      const has10000 = data.some(d => typeof d.value === 'string' && (d.value as string).length === 10000);
      expect(has10000).toBe(false);
    });

    it('应该为零值 maxLength 处理', () => {
      const field = createField({
        type: 'string',
        constraints: { maxLength: 0 }
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const data = result.value;
      const lengths = data
        .filter(d => typeof d.value === 'string')
        .map(d => (d.value as string).length);

      expect(lengths).toContain(0);  // 边界
      expect(lengths).toContain(1);  // 上限外
    });

    it('应该为负数 minimum 处理', () => {
      const field = createField({
        type: 'integer',
        constraints: { minimum: -100, maximum: 0 }
      });

      const result = BoundaryDataGenerator.generateBoundaryData(field);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const values = result.value
        .filter(d => typeof d.value === 'number')
        .map(d => d.value as number);

      expect(values).toContain(-101);  // 下限外
      expect(values).toContain(-100);  // 下限边界
      expect(values).toContain(0);     // 上限边界
      expect(values).toContain(1);     // 上限外
    });
  });

  // ============================================================
  // 集成测试
  // ============================================================
  describe('集成测试', () => {
    it('应该为复杂对象的所有字段生成边界值', () => {
      const fields = [
        createField({ path: 'name', type: 'string', constraints: { maxLength: 50 } }),
        createField({ path: 'age', type: 'integer', constraints: { minimum: 0, maximum: 150 } }),
        createField({ path: 'email', type: 'string', constraints: { format: 'email' } }),
        createField({ path: 'tags', type: 'array', constraints: { maxItems: 5 } })
      ];

      for (const field of fields) {
        const result = BoundaryDataGenerator.generateBoundaryData(field);
        expect(result.ok).toBe(true);
        if (!result.ok) return;

        const data = result.value;
        expect(data.length).toBeGreaterThan(0);
        expect(data.every(d => d.category === 'boundary')).toBe(true);
      }
    });

    it('应该为不同类型的字段生成不同数量的边界值', () => {
      const stringField = createField({ type: 'string', constraints: { maxLength: 100 } });
      const intField = createField({ type: 'integer', constraints: { minimum: 0, maximum: 100 } });
      const boolField = createField({ type: 'boolean' });

      const stringResult = BoundaryDataGenerator.generateBoundaryData(stringField);
      const intResult = BoundaryDataGenerator.generateBoundaryData(intField);
      const boolResult = BoundaryDataGenerator.generateBoundaryData(boolField);

      expect(stringResult.ok && stringResult.value.length > 5).toBe(true);
      expect(intResult.ok && intResult.value.length > 3).toBe(true);
      expect(boolResult.ok && boolResult.value.length === 1).toBe(true);
    });
  });
});
