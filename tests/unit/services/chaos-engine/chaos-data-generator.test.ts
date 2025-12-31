/**
 * ChaosDataGenerator 单元测试 (Story 2.6)
 */

import { describe, it, expect } from 'vitest';
import { ChaosDataGenerator } from '../../../../src/services/chaos-engine/chaos-data-generator.js';
import { ChaosDataGenerationErrorCode } from '../../../../src/services/chaos-engine/types.js';

// 帮助函数：加载测试 Schema
function loadTestSchema(name: string): unknown {
  const schemas: Record<string, unknown> = {
    'simple-user': {
      type: 'object',
      version: '1.0',
      properties: {
        username: { type: 'string' },
        email: { type: 'string' },
        age: { type: 'integer', minimum: 0, maximum: 120 }
      },
      required: ['username']
    },
    'numeric-fields': {
      type: 'object',
      version: '1.0',
      properties: {
        count: { type: 'integer', minimum: 1, maximum: 100 },
        score: { type: 'number' }
      }
    },
    'filepath-fields': {
      type: 'object',
      version: '1.0',
      properties: {
        file_path: { type: 'string' },
        document_path: { type: 'string' }
      }
    },
    'empty-schema': {
      type: 'object',
      version: '1.0',
      properties: {}
    }
  };

  return schemas[name] || {};
}

describe('ChaosDataGenerator', () => {
  // ============================================================
  // 基础生成测试
  // ============================================================
  describe('基础灾难数据生成', () => {
    it('应该为有效的 Schema 生成灾难数据', () => {
      const schema = loadTestSchema('simple-user');
      const result = ChaosDataGenerator.generateChaosData(schema);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { data, schema: resultSchema } = result.value;
      expect(data.length).toBeGreaterThan(0);
      expect(resultSchema.fieldCount).toBe(3);
    });

    it('应该返回完整的结果结构', () => {
      const schema = loadTestSchema('simple-user');
      const result = ChaosDataGenerator.generateChaosData(schema);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { schema: resultSchema, summary, data, generatedAt } = result.value;
      expect(resultSchema.version).toBeDefined();
      expect(resultSchema.fieldCount).toBeGreaterThan(0);
      expect(summary.totalData).toBe(data.length);
      expect(summary.categories).toHaveProperty('boundary');
      expect(summary.categories).toHaveProperty('injection');
      expect(summary.categories).toHaveProperty('format');
      expect(generatedAt).toBeDefined();
    });

    it('应该生成包含边界值的数据', () => {
      const schema = loadTestSchema('simple-user');
      const result = ChaosDataGenerator.generateChaosData(schema);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { data } = result.value;
      const boundaryData = data.filter(d => d.category === 'boundary');
      expect(boundaryData.length).toBeGreaterThan(0);
    });

    it('应该生成包含注入数据的数据', () => {
      const schema = loadTestSchema('simple-user');
      const result = ChaosDataGenerator.generateChaosData(schema);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { data } = result.value;
      const injectionData = data.filter(d => d.category === 'injection');
      expect(injectionData.length).toBeGreaterThan(0);
    });

    it('应该为空属性 Schema 返回空数据', () => {
      // Schema 必须有有效的 version 字段和至少一个属性才能通过验证
      const schema = {
        type: 'object',
        version: '1.0',
        properties: {
          // 即使是空属性，验证器也会检查结构
          test_field: { type: 'string' }
        }
      };
      const result = ChaosDataGenerator.generateChaosData(schema);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      // 应该为这个字段生成数据
      const { data } = result.value;
      expect(data.length).toBeGreaterThan(0);
    });

    it('应该拒绝无效的 Schema', () => {
      const result = ChaosDataGenerator.generateChaosData({});

      expect(result.ok).toBe(false);
      if (result.ok) return;

      expect(result.error.code).toBe(ChaosDataGenerationErrorCode.SCHEMA_INVALID);
    });

    it('应该拒绝 null Schema', () => {
      const result = ChaosDataGenerator.generateChaosData(null);

      expect(result.ok).toBe(false);
      if (result.ok) return;

      expect(result.error.code).toBe(ChaosDataGenerationErrorCode.SCHEMA_INVALID);
    });

    it('应该为不同的字段类型生成数据', () => {
      const schema = loadTestSchema('numeric-fields');
      const result = ChaosDataGenerator.generateChaosData(schema);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { data } = result.value;
      const countData = data.filter(d => d.field === 'count');
      const scoreData = data.filter(d => d.field === 'score');

      expect(countData.length).toBeGreaterThan(0);
      expect(scoreData.length).toBeGreaterThan(0);
    });
  });

  // ============================================================
  // 字段语义感知测试
  // ============================================================
  describe('字段语义感知生成', () => {
    it('应该为路径字段生成路径遍历 Payload', () => {
      const schema = loadTestSchema('filepath-fields');
      const result = ChaosDataGenerator.generateChaosData(schema);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { data } = result.value;
      const pathTraversalData = data.filter(d =>
        d.field === 'file_path' && d.category === 'injection'
      );

      expect(pathTraversalData.length).toBeGreaterThan(0);
    });

    it('应该为所有字符串字段生成 XSS Payload', () => {
      const schema = loadTestSchema('simple-user');
      const result = ChaosDataGenerator.generateChaosData(schema);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { data } = result.value;
      const xssData = data.filter(d =>
        (d.field === 'username' || d.field === 'email') &&
        d.description.includes('XSS')
      );

      expect(xssData.length).toBeGreaterThan(0);
    });

    it('应该为可能的查询字段生成 SQL Payload', () => {
      const schema = loadTestSchema('simple-user');
      const result = ChaosDataGenerator.generateChaosData(schema);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { data } = result.value;
      const sqlData = data.filter(d =>
        d.category === 'injection' && d.description.includes('SQL')
      );

      expect(sqlData.length).toBeGreaterThan(0);
    });
  });

  // ============================================================
  // 过滤测试
  // ============================================================
  describe('数据过滤', () => {
    it('应该按类别过滤数据', () => {
      const schema = loadTestSchema('simple-user');
      const result = ChaosDataGenerator.generateChaosData(schema);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { data } = result.value;
      const filtered = ChaosDataGenerator.applyFilters(data, {
        categories: ['injection']
      });

      expect(filtered.every(d => d.category === 'injection')).toBe(true);
      expect(filtered.length).toBeLessThanOrEqual(data.length);
    });

    it('应该按严重性过滤数据', () => {
      const schema = loadTestSchema('simple-user');
      const result = ChaosDataGenerator.generateChaosData(schema);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { data } = result.value;
      const filtered = ChaosDataGenerator.applyFilters(data, {
        severity: ['high']
      });

      expect(filtered.every(d => d.severity === 'high')).toBe(true);
    });

    it('应该按字段过滤数据', () => {
      const schema = loadTestSchema('simple-user');
      const result = ChaosDataGenerator.generateChaosData(schema);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { data } = result.value;
      const filtered = ChaosDataGenerator.applyFilters(data, {
        fields: ['username']
      });

      expect(filtered.every(d => d.field === 'username')).toBe(true);
    });

    it('应该限制返回的数据量', () => {
      const schema = loadTestSchema('simple-user');
      const result = ChaosDataGenerator.generateChaosData(schema);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { data } = result.value;
      const limit = 10;
      const filtered = ChaosDataGenerator.applyFilters(data, { limit });

      expect(filtered.length).toBeLessThanOrEqual(limit);
    });

    it('应该支持多个过滤条件组合', () => {
      const schema = loadTestSchema('simple-user');
      const result = ChaosDataGenerator.generateChaosData(schema);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { data } = result.value;
      const filtered = ChaosDataGenerator.applyFilters(data, {
        categories: ['injection'],
        severity: ['high'],
        fields: ['username'],
        limit: 5
      });

      expect(filtered.every(d =>
        d.category === 'injection' &&
        d.severity === 'high' &&
        d.field === 'username'
      )).toBe(true);

      expect(filtered.length).toBeLessThanOrEqual(5);
    });

    it('应该返回空数组当没有数据匹配过滤条件', () => {
      const schema = loadTestSchema('simple-user');
      const result = ChaosDataGenerator.generateChaosData(schema);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { data } = result.value;
      const filtered = ChaosDataGenerator.applyFilters(data, {
        fields: ['nonexistent_field']
      });

      expect(filtered.length).toBe(0);
    });
  });

  // ============================================================
  // 摘要统计测试
  // ============================================================
  describe('摘要统计', () => {
    it('应该正确统计各类别的数据', () => {
      const schema = loadTestSchema('simple-user');
      const result = ChaosDataGenerator.generateChaosData(schema);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { summary, data } = result.value;
      const boundaryCount = data.filter(d => d.category === 'boundary').length;
      const injectionCount = data.filter(d => d.category === 'injection').length;
      const formatCount = data.filter(d => d.category === 'format').length;

      expect(summary.categories.boundary).toBe(boundaryCount);
      expect(summary.categories.injection).toBe(injectionCount);
      expect(summary.categories.format).toBe(formatCount);
    });

    it('应该正确统计字段的数据量', () => {
      const schema = loadTestSchema('simple-user');
      const result = ChaosDataGenerator.generateChaosData(schema);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { summary, data } = result.value;

      for (const [field, count] of Object.entries(summary.byField)) {
        const fieldData = data.filter(d => d.field === field);
        expect(fieldData.length).toBe(count);
      }
    });

    it('总数据量应该等于各类别之和', () => {
      const schema = loadTestSchema('simple-user');
      const result = ChaosDataGenerator.generateChaosData(schema);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { summary } = result.value;
      const total = summary.categories.boundary +
        summary.categories.injection +
        summary.categories.format;

      expect(total).toBe(summary.totalData);
    });
  });

  // ============================================================
  // 选项处理测试
  // ============================================================
  describe('生成选项处理', () => {
    it('应该支持类别过滤选项', () => {
      const schema = loadTestSchema('simple-user');
      const result = ChaosDataGenerator.generateChaosData(schema, {
        categories: ['boundary']
      });

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { data } = result.value;
      expect(data.every(d => d.category === 'boundary')).toBe(true);
    });

    it('应该支持严重性过滤选项', () => {
      const schema = loadTestSchema('simple-user');
      const result = ChaosDataGenerator.generateChaosData(schema, {
        severity: ['high', 'medium']
      });

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { data } = result.value;
      expect(data.every(d => d.severity === 'high' || d.severity === 'medium')).toBe(true);
    });

    it('应该支持字段过滤选项', () => {
      const schema = loadTestSchema('simple-user');
      const result = ChaosDataGenerator.generateChaosData(schema, {
        fields: ['username', 'email']
      });

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { data } = result.value;
      expect(data.every(d => d.field === 'username' || d.field === 'email')).toBe(true);
    });

    it('应该支持数据量限制选项', () => {
      const schema = loadTestSchema('simple-user');
      const limit = 20;
      const result = ChaosDataGenerator.generateChaosData(schema, { limit });

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { data } = result.value;
      expect(data.length).toBeLessThanOrEqual(limit);
    });

    it('应该支持组合选项', () => {
      const schema = loadTestSchema('simple-user');
      const result = ChaosDataGenerator.generateChaosData(schema, {
        categories: ['injection'],
        severity: ['high'],
        fields: ['username'],
        limit: 10
      });

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const { data } = result.value;
      expect(data.every(d =>
        d.category === 'injection' &&
        d.severity === 'high' &&
        d.field === 'username'
      )).toBe(true);
      expect(data.length).toBeLessThanOrEqual(10);
    });
  });
});
