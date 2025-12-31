/**
 * CLI generate 命令单元测试 (Story 2.6)
 */

import { describe, it, expect } from 'vitest';
import { ChaosDataGenerator, OutputFormatter } from '../../../../src/services/chaos-engine/index.js';
import type { GenerateCommandOptions } from '../../../../src/services/chaos-engine/types.js';

describe('Generate Command Tests', () => {
  // ============================================================
  // 生成器集成测试
  // ============================================================
  describe('生成器集成', () => {
    it('应该成功生成灾难数据', () => {
      const schema = {
        type: 'object',
        version: '1.0',
        properties: {
          username: { type: 'string' },
          email: { type: 'string' }
        }
      };

      const result = ChaosDataGenerator.generateChaosData(schema);
      expect(result.ok).toBe(true);

      if (result.ok) {
        expect(result.value.data.length).toBeGreaterThan(0);
      }
    });

    it('应该支持输出为 JSON 格式', () => {
      const schema = {
        type: 'object',
        version: '1.0',
        properties: {
          username: { type: 'string' }
        }
      };

      const result = ChaosDataGenerator.generateChaosData(schema);
      expect(result.ok).toBe(true);

      if (result.ok) {
        const json = OutputFormatter.formatAsJSON(result.value.data);
        expect(() => JSON.parse(json)).not.toThrow();
      }
    });

    it('应该支持输出为 CSV 格式', () => {
      const schema = {
        type: 'object',
        version: '1.0',
        properties: {
          username: { type: 'string' }
        }
      };

      const result = ChaosDataGenerator.generateChaosData(schema);
      expect(result.ok).toBe(true);

      if (result.ok) {
        const csv = OutputFormatter.formatAsCSV(result.value.data);
        expect(csv).toContain('field');
        expect(csv).toContain('value');
      }
    });

    it('应该支持输出为 SQL 格式', () => {
      const schema = {
        type: 'object',
        version: '1.0',
        properties: {
          username: { type: 'string' }
        }
      };

      const result = ChaosDataGenerator.generateChaosData(schema);
      expect(result.ok).toBe(true);

      if (result.ok) {
        const sql = OutputFormatter.formatAsSQL(result.value.data);
        expect(sql).toContain('INSERT INTO');
      }
    });
  });

  // ============================================================
  // 过滤选项处理测试
  // ============================================================
  describe('过滤选项处理', () => {
    it('应该处理类别过滤', () => {
      const schema = {
        type: 'object',
        version: '1.0',
        properties: {
          username: { type: 'string' }
        }
      };

      const result = ChaosDataGenerator.generateChaosData(schema, {
        categories: ['injection']
      });

      expect(result.ok).toBe(true);

      if (result.ok) {
        expect(result.value.data.every(d => d.category === 'injection')).toBe(true);
      }
    });

    it('应该处理严重性过滤', () => {
      const schema = {
        type: 'object',
        version: '1.0',
        properties: {
          username: { type: 'string' }
        }
      };

      const result = ChaosDataGenerator.generateChaosData(schema, {
        severity: ['high']
      });

      expect(result.ok).toBe(true);

      if (result.ok) {
        expect(result.value.data.every(d => d.severity === 'high')).toBe(true);
      }
    });

    it('应该处理字段过滤', () => {
      const schema = {
        type: 'object',
        version: '1.0',
        properties: {
          username: { type: 'string' },
          email: { type: 'string' }
        }
      };

      const result = ChaosDataGenerator.generateChaosData(schema, {
        fields: ['username']
      });

      expect(result.ok).toBe(true);

      if (result.ok) {
        expect(result.value.data.every(d => d.field === 'username')).toBe(true);
      }
    });

    it('应该处理数据量限制', () => {
      const schema = {
        type: 'object',
        version: '1.0',
        properties: {
          username: { type: 'string' }
        }
      };

      const result = ChaosDataGenerator.generateChaosData(schema, {
        limit: 10
      });

      expect(result.ok).toBe(true);

      if (result.ok) {
        expect(result.value.data.length).toBeLessThanOrEqual(10);
      }
    });

    it('应该支持组合多个过滤条件', () => {
      const schema = {
        type: 'object',
        version: '1.0',
        properties: {
          username: { type: 'string' }
        }
      };

      const result = ChaosDataGenerator.generateChaosData(schema, {
        categories: ['injection'],
        severity: ['high'],
        fields: ['username'],
        limit: 5
      });

      expect(result.ok).toBe(true);

      if (result.ok) {
        expect(result.value.data.every(d =>
          d.category === 'injection' &&
          d.severity === 'high' &&
          d.field === 'username'
        )).toBe(true);
        expect(result.value.data.length).toBeLessThanOrEqual(5);
      }
    });
  });

  // ============================================================
  // 输出格式验证测试
  // ============================================================
  describe('输出格式验证', () => {
    it('JSON 输出应该包含完整的数据结构', () => {
      const schema = {
        type: 'object',
        version: '1.0',
        properties: {
          username: { type: 'string' }
        }
      };

      const result = ChaosDataGenerator.generateChaosData(schema);
      expect(result.ok).toBe(true);

      if (result.ok) {
        const json = OutputFormatter.formatAsJSON(result.value.data);
        const parsed = JSON.parse(json);

        expect(parsed.data).toBeInstanceOf(Array);
        expect(parsed.metadata).toBeDefined();
        expect(parsed.metadata.total).toBeGreaterThan(0);
      }
    });

    it('CSV 输出应该包含正确的列', () => {
      const schema = {
        type: 'object',
        version: '1.0',
        properties: {
          username: { type: 'string' }
        }
      };

      const result = ChaosDataGenerator.generateChaosData(schema);
      expect(result.ok).toBe(true);

      if (result.ok) {
        const csv = OutputFormatter.formatAsCSV(result.value.data);
        const lines = csv.split('\n');

        expect(lines[0]).toContain('field');
        expect(lines[0]).toContain('value');
        expect(lines[0]).toContain('category');
        expect(lines[0]).toContain('severity');
      }
    });

    it('SQL 输出应该包含有效的 INSERT 语句', () => {
      const schema = {
        type: 'object',
        version: '1.0',
        properties: {
          username: { type: 'string' }
        }
      };

      const result = ChaosDataGenerator.generateChaosData(schema);
      expect(result.ok).toBe(true);

      if (result.ok) {
        const sql = OutputFormatter.formatAsSQL(result.value.data);

        expect(sql).toContain('INSERT INTO');
        expect(sql).toContain('VALUES');
        expect(sql).toContain('chaos_test_data');
      }
    });

    it('SQL 输出应该支持自定义表名', () => {
      const schema = {
        type: 'object',
        version: '1.0',
        properties: {
          username: { type: 'string' }
        }
      };

      const result = ChaosDataGenerator.generateChaosData(schema);
      expect(result.ok).toBe(true);

      if (result.ok) {
        const sql = OutputFormatter.formatAsSQL(result.value.data, 'my_table');
        expect(sql).toContain('my_table');
      }
    });
  });

  // ============================================================
  // 数据质量验证
  // ============================================================
  describe('数据质量验证', () => {
    it('生成的数据应该包含所有必要字段', () => {
      const schema = {
        type: 'object',
        version: '1.0',
        properties: {
          username: { type: 'string' }
        }
      };

      const result = ChaosDataGenerator.generateChaosData(schema);
      expect(result.ok).toBe(true);

      if (result.ok) {
        expect(result.value.data.every(d =>
          d.field !== undefined &&
          d.value !== undefined &&
          d.category !== undefined &&
          d.severity !== undefined &&
          d.description !== undefined &&
          d.suggestion !== undefined &&
          typeof d.confidence === 'number'
        )).toBe(true);
      }
    });

    it('各字段的数据统计应该正确', () => {
      const schema = {
        type: 'object',
        version: '1.0',
        properties: {
          username: { type: 'string' },
          email: { type: 'string' }
        }
      };

      const result = ChaosDataGenerator.generateChaosData(schema);
      expect(result.ok).toBe(true);

      if (result.ok) {
        const { summary, data } = result.value;

        // 验证总数统计
        expect(summary.totalData).toBe(data.length);

        // 验证类别统计
        const boundaryCount = data.filter(d => d.category === 'boundary').length;
        const injectionCount = data.filter(d => d.category === 'injection').length;
        const formatCount = data.filter(d => d.category === 'format').length;

        expect(summary.categories.boundary).toBe(boundaryCount);
        expect(summary.categories.injection).toBe(injectionCount);
        expect(summary.categories.format).toBe(formatCount);
      }
    });

    it('应该为多个字段生成数据', () => {
      const schema = {
        type: 'object',
        version: '1.0',
        properties: {
          username: { type: 'string' },
          email: { type: 'string' },
          age: { type: 'integer' }
        }
      };

      const result = ChaosDataGenerator.generateChaosData(schema);
      expect(result.ok).toBe(true);

      if (result.ok) {
        const { data, summary } = result.value;

        expect(Object.keys(summary.byField).length).toBe(3);
        expect(data.some(d => d.field === 'username')).toBe(true);
        expect(data.some(d => d.field === 'email')).toBe(true);
        expect(data.some(d => d.field === 'age')).toBe(true);
      }
    });
  });
});
