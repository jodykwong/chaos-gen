/**
 * OutputFormatter 单元测试 (Story 2.6)
 */

import { describe, it, expect } from 'vitest';
import { OutputFormatter } from '../../../../src/services/chaos-engine/output-formatter.js';
import type { ChaosData } from '../../../../src/shared/types/chaos.types.js';

// 帮助函数：创建测试灾难数据
function createTestChaosData(): ChaosData[] {
  return [
    {
      field: 'username',
      value: "' OR '1'='1",
      category: 'injection',
      severity: 'high',
      description: 'SQL 注入: 经典认证绕过',
      suggestion: '使用参数化查询',
      confidence: 0.95
    },
    {
      field: 'username',
      value: null,
      category: 'boundary',
      severity: 'medium',
      description: 'Null 值',
      suggestion: '处理 null 输入',
      confidence: 0.9
    },
    {
      field: 'email',
      value: '<script>alert(1)</script>',
      category: 'injection',
      severity: 'high',
      description: 'XSS 跨站脚本: 基础脚本注入',
      suggestion: '使用 HTML 转义',
      confidence: 0.92
    },
    {
      field: 'email',
      value: 123,
      category: 'format',
      severity: 'medium',
      description: '格式异常: 数字代替字符串',
      suggestion: '验证输入类型',
      confidence: 0.85
    }
  ];
}

describe('OutputFormatter', () => {
  // ============================================================
  // JSON 格式化测试
  // ============================================================
  describe('JSON 格式化', () => {
    it('应该生成有效的 JSON', () => {
      const data = createTestChaosData();
      const json = OutputFormatter.formatAsJSON(data);

      expect(() => JSON.parse(json)).not.toThrow();
    });

    it('应该包含数据数组', () => {
      const data = createTestChaosData();
      const json = OutputFormatter.formatAsJSON(data);
      const parsed = JSON.parse(json);

      expect(parsed.data).toBeInstanceOf(Array);
      expect(parsed.data.length).toBe(data.length);
    });

    it('应该包含元数据', () => {
      const data = createTestChaosData();
      const json = OutputFormatter.formatAsJSON(data);
      const parsed = JSON.parse(json);

      expect(parsed.metadata).toBeDefined();
      expect(parsed.metadata.total).toBe(data.length);
      expect(parsed.metadata.generated).toBeDefined();
    });

    it('应该支持自定义元数据', () => {
      const data = createTestChaosData();
      const metadata = { version: '1.0', source: 'test' };
      const json = OutputFormatter.formatAsJSON(data, metadata);
      const parsed = JSON.parse(json);

      expect(parsed.metadata.version).toBe('1.0');
      expect(parsed.metadata.source).toBe('test');
    });

    it('JSON 输出应该包含所有字段', () => {
      const data = createTestChaosData();
      const json = OutputFormatter.formatAsJSON(data);
      const parsed = JSON.parse(json);

      const firstItem = parsed.data[0];
      expect(firstItem).toHaveProperty('field');
      expect(firstItem).toHaveProperty('value');
      expect(firstItem).toHaveProperty('category');
      expect(firstItem).toHaveProperty('severity');
      expect(firstItem).toHaveProperty('description');
      expect(firstItem).toHaveProperty('suggestion');
      expect(firstItem).toHaveProperty('confidence');
    });
  });

  // ============================================================
  // CSV 格式化测试
  // ============================================================
  describe('CSV 格式化', () => {
    it('应该生成有效的 CSV', () => {
      const data = createTestChaosData();
      const csv = OutputFormatter.formatAsCSV(data);

      const lines = csv.split('\n');
      expect(lines.length).toBe(data.length + 1);
    });

    it('应该包含 CSV 头', () => {
      const data = createTestChaosData();
      const csv = OutputFormatter.formatAsCSV(data);
      const lines = csv.split('\n');

      expect(lines[0]).toContain('field');
      expect(lines[0]).toContain('value');
      expect(lines[0]).toContain('category');
      expect(lines[0]).toContain('severity');
    });

    it('应该正确处理特殊字符', () => {
      const data: ChaosData[] = [
        {
          field: 'test',
          value: "'; DROP TABLE users, --",  // 包含逗号，需要引号包围
          category: 'injection',
          severity: 'high',
          description: 'SQL with quotes',
          suggestion: 'Use parameterized queries',
          confidence: 0.95
        }
      ];

      const csv = OutputFormatter.formatAsCSV(data);
      expect(csv).toContain('"');  // 应该包含引号因为值中有逗号
    });

    it('应该正确转义逗号', () => {
      const data: ChaosData[] = [
        {
          field: 'test',
          value: 'value,with,commas',
          category: 'boundary',
          severity: 'low',
          description: 'Contains, commas',
          suggestion: 'Handle commas',
          confidence: 0.8
        }
      ];

      const csv = OutputFormatter.formatAsCSV(data);
      const lines = csv.split('\n');
      expect(lines[1]).toContain('"value,with,commas"');
    });

    it('应该正确处理换行符', () => {
      const data: ChaosData[] = [
        {
          field: 'test',
          value: 'value\nwith\nnewlines',
          category: 'boundary',
          severity: 'low',
          description: 'Has newlines',
          suggestion: 'Handle newlines',
          confidence: 0.8
        }
      ];

      const csv = OutputFormatter.formatAsCSV(data);
      // 输出中应该包含引号括起的值（因为包含换行符）
      expect(csv).toContain('"');
      expect(csv).toContain('value');
    });
  });

  // ============================================================
  // SQL 格式化测试
  // ============================================================
  describe('SQL 格式化', () => {
    it('应该生成有效的 SQL INSERT 语句', () => {
      const data = createTestChaosData();
      const sql = OutputFormatter.formatAsSQL(data);

      expect(sql).toContain('INSERT INTO');
      expect(sql).toContain('VALUES');
      expect(sql).toContain('(');
      expect(sql).toContain(')');
    });

    it('应该包含正确数量的 INSERT 语句', () => {
      const data = createTestChaosData();
      const sql = OutputFormatter.formatAsSQL(data);

      const insertCount = (sql.match(/INSERT INTO/g) || []).length;
      expect(insertCount).toBe(data.length);
    });

    it('应该使用默认表名', () => {
      const data = createTestChaosData();
      const sql = OutputFormatter.formatAsSQL(data);

      expect(sql).toContain('chaos_test_data');
    });

    it('应该支持自定义表名', () => {
      const data = createTestChaosData();
      const tableName = 'my_custom_table';
      const sql = OutputFormatter.formatAsSQL(data, tableName);

      expect(sql).toContain(tableName);
      expect(sql).not.toContain('chaos_test_data');
    });

    it('应该正确转义单引号', () => {
      const data: ChaosData[] = [
        {
          field: 'test',
          value: "'; DROP TABLE users; --",
          category: 'injection',
          severity: 'high',
          description: 'SQL injection test',
          suggestion: 'Use prepared statements',
          confidence: 0.95
        }
      ];

      const sql = OutputFormatter.formatAsSQL(data);
      // 转义后应该是两个单引号
      expect(sql).toContain("''");
    });

    it('应该包含注释头', () => {
      const data = createTestChaosData();
      const sql = OutputFormatter.formatAsSQL(data);

      expect(sql).toContain('--');
      expect(sql).toContain('Generated chaos test data');
      expect(sql).toContain('Total records');
    });

    it('应该包含所有必要的列', () => {
      const data = createTestChaosData();
      const sql = OutputFormatter.formatAsSQL(data);

      expect(sql).toContain('field');
      expect(sql).toContain('value');
      expect(sql).toContain('category');
      expect(sql).toContain('severity');
      expect(sql).toContain('description');
      expect(sql).toContain('suggestion');
      expect(sql).toContain('confidence');
    });
  });

  // ============================================================
  // 格式选择测试
  // ============================================================
  describe('格式选择', () => {
    it('应该支持 JSON 格式选择', () => {
      const data = createTestChaosData();
      const output = OutputFormatter.format(data, { format: 'json' });

      expect(() => JSON.parse(output)).not.toThrow();
    });

    it('应该支持 CSV 格式选择', () => {
      const data = createTestChaosData();
      const output = OutputFormatter.format(data, { format: 'csv' });

      const lines = output.split('\n');
      expect(lines[0]).toContain('field');
    });

    it('应该支持 SQL 格式选择', () => {
      const data = createTestChaosData();
      const output = OutputFormatter.format(data, { format: 'sql' });

      expect(output).toContain('INSERT INTO');
    });

    it('应该支持自定义 SQL 表名', () => {
      const data = createTestChaosData();
      const output = OutputFormatter.format(data, {
        format: 'sql',
        tableName: 'custom_table'
      });

      expect(output).toContain('custom_table');
    });

    it('未知格式应该默认为 JSON', () => {
      const data = createTestChaosData();
      const output = OutputFormatter.format(data, { format: 'unknown' as any });

      expect(() => JSON.parse(output)).not.toThrow();
    });
  });

  // ============================================================
  // 边界情况测试
  // ============================================================
  describe('边界情况处理', () => {
    it('应该处理空数据数组', () => {
      const data: ChaosData[] = [];

      const json = OutputFormatter.formatAsJSON(data);
      expect(() => JSON.parse(json)).not.toThrow();

      const csv = OutputFormatter.formatAsCSV(data);
      expect(csv.split('\n').length).toBe(1);

      const sql = OutputFormatter.formatAsSQL(data);
      expect(sql).toContain('-- Total records: 0');
    });

    it('应该处理包含特殊值的数据', () => {
      const data: ChaosData[] = [
        {
          field: 'test',
          value: null,
          category: 'boundary',
          severity: 'medium',
          description: 'Null value',
          suggestion: 'Handle null',
          confidence: 0.9
        },
        {
          field: 'test',
          value: undefined as any,
          category: 'boundary',
          severity: 'medium',
          description: 'Undefined value',
          suggestion: 'Handle undefined',
          confidence: 0.9
        }
      ];

      const json = OutputFormatter.formatAsJSON(data);
      expect(() => JSON.parse(json)).not.toThrow();
    });

    it('应该处理包含对象的数据', () => {
      const data: ChaosData[] = [
        {
          field: 'test',
          value: { key: 'value' },
          category: 'format',
          severity: 'medium',
          description: 'Object value',
          suggestion: 'Handle objects',
          confidence: 0.8
        }
      ];

      const json = OutputFormatter.formatAsJSON(data);
      expect(() => JSON.parse(json)).not.toThrow();

      const csv = OutputFormatter.formatAsCSV(data);
      // 对象被序列化为 JSON 字符串，在 CSV 中应该被引号括起（因为包含引号）
      expect(csv).toContain('key');
      expect(csv).toContain('value');
    });

    it('应该处理包含数组的数据', () => {
      const data: ChaosData[] = [
        {
          field: 'test',
          value: [1, 2, 3],
          category: 'format',
          severity: 'low',
          description: 'Array value',
          suggestion: 'Handle arrays',
          confidence: 0.8
        }
      ];

      const json = OutputFormatter.formatAsJSON(data);
      expect(() => JSON.parse(json)).not.toThrow();
    });
  });

  // ============================================================
  // 静默模式测试 (Story 3.4)
  // ============================================================
  describe('静默模式', () => {
    describe('JSON 静默模式', () => {
      it('应该只输出数据数组', () => {
        const data = createTestChaosData();
        const json = OutputFormatter.formatAsJSONQuiet(data);
        const parsed = JSON.parse(json);

        // 静默模式只输出数组，不包含 metadata
        expect(parsed).toBeInstanceOf(Array);
        expect(parsed.length).toBe(data.length);
      });

      it('应该不包含 description、suggestion、confidence', () => {
        const data = createTestChaosData();
        const json = OutputFormatter.formatAsJSONQuiet(data);
        const parsed = JSON.parse(json);

        const firstItem = parsed[0];
        expect(firstItem).toHaveProperty('field');
        expect(firstItem).toHaveProperty('value');
        expect(firstItem).toHaveProperty('category');
        expect(firstItem).toHaveProperty('severity');
        expect(firstItem).not.toHaveProperty('description');
        expect(firstItem).not.toHaveProperty('suggestion');
        expect(firstItem).not.toHaveProperty('confidence');
      });

      it('应该通过 format() 方法的 quiet 选项启用', () => {
        const data = createTestChaosData();
        const output = OutputFormatter.format(data, { format: 'json', quiet: true });
        const parsed = JSON.parse(output);

        expect(parsed).toBeInstanceOf(Array);
        expect(parsed[0]).not.toHaveProperty('description');
      });
    });

    describe('CSV 静默模式', () => {
      it('应该只包含基础列', () => {
        const data = createTestChaosData();
        const csv = OutputFormatter.formatAsCSVQuiet(data);
        const lines = csv.split('\n');
        const header = lines[0];

        expect(header).toContain('field');
        expect(header).toContain('value');
        expect(header).toContain('category');
        expect(header).toContain('severity');
        expect(header).not.toContain('description');
        expect(header).not.toContain('suggestion');
        expect(header).not.toContain('confidence');
      });

      it('应该通过 format() 方法的 quiet 选项启用', () => {
        const data = createTestChaosData();
        const output = OutputFormatter.format(data, { format: 'csv', quiet: true });
        const lines = output.split('\n');

        expect(lines[0]).not.toContain('description');
      });
    });

    describe('SQL 静默模式', () => {
      it('应该不包含注释头', () => {
        const data = createTestChaosData();
        const sql = OutputFormatter.formatAsSQLQuiet(data);

        expect(sql).not.toContain('-- Generated chaos test data');
        expect(sql).not.toContain('-- Total records');
      });

      it('应该只包含基础列', () => {
        const data = createTestChaosData();
        const sql = OutputFormatter.formatAsSQLQuiet(data);

        expect(sql).toContain('field');
        expect(sql).toContain('value');
        expect(sql).toContain('category');
        expect(sql).toContain('severity');
        expect(sql).not.toContain('description,');
        expect(sql).not.toContain('suggestion,');
        expect(sql).not.toContain('confidence)');
      });

      it('应该通过 format() 方法的 quiet 选项启用', () => {
        const data = createTestChaosData();
        const output = OutputFormatter.format(data, { format: 'sql', quiet: true });

        expect(output).not.toContain('-- Generated');
      });

      it('应该支持自定义表名', () => {
        const data = createTestChaosData();
        const output = OutputFormatter.format(data, {
          format: 'sql',
          quiet: true,
          tableName: 'custom_quiet_table'
        });

        expect(output).toContain('custom_quiet_table');
      });
    });

    describe('format() 方法 quiet 选项', () => {
      it('默认应该不启用静默模式', () => {
        const data = createTestChaosData();
        const output = OutputFormatter.format(data, { format: 'json' });
        const parsed = JSON.parse(output);

        // 非静默模式应该有 metadata
        expect(parsed).toHaveProperty('data');
        expect(parsed).toHaveProperty('metadata');
      });

      it('quiet: false 应该与默认行为一致', () => {
        const data = createTestChaosData();
        const output = OutputFormatter.format(data, { format: 'json', quiet: false });
        const parsed = JSON.parse(output);

        expect(parsed).toHaveProperty('data');
        expect(parsed).toHaveProperty('metadata');
      });
    });
  });
});
