/**
 * CSV 格式化器测试
 * 验证 RFC 4180 合规性
 */

import { describe, it, expect } from 'vitest';
import { OutputFormatter } from '../../../src/services/chaos-engine/output-formatter.js';
import type { ChaosData } from '../../../src/shared/types/chaos.types.js';

describe('OutputFormatter - CSV (RFC 4180)', () => {
  describe('escapeCsvField', () => {
    it('应该正确转义包含逗号的字段', () => {
      const data: ChaosData[] = [
        {
          field: 'test,field',
          value: 'value,with,commas',
          category: 'boundary',
          severity: 'high',
          description: 'Test, with, commas',
          suggestion: 'Fix it',
          confidence: 0.9
        }
      ];

      const csv = OutputFormatter.format(data, { format: 'csv', quiet: false });
      const lines = csv.split('\n');

      expect(lines[1]).toContain('"test,field"');
      expect(lines[1]).toContain('"value,with,commas"');
      expect(lines[1]).toContain('"Test, with, commas"');
    });

    it('应该正确转义包含双引号的字段', () => {
      const data: ChaosData[] = [
        {
          field: 'test',
          value: 'value "with" quotes',
          category: 'injection',
          severity: 'high',
          description: 'Description "with" quotes',
          suggestion: 'Use ""double quotes""',
          confidence: 1
        }
      ];

      const csv = OutputFormatter.format(data, { format: 'csv', quiet: false });
      const lines = csv.split('\n');

      // 双引号应该被转义为两个双引号，并且整个字段被引号包裹
      expect(lines[1]).toContain('"value ""with"" quotes"');
      expect(lines[1]).toContain('"Description ""with"" quotes"');
    });

    it('应该正确转义包含换行符的字段', () => {
      const data: ChaosData[] = [
        {
          field: 'multiline',
          value: 'line1\nline2\nline3',
          category: 'format',
          severity: 'medium',
          description: 'Multi\nline\ndescription',
          suggestion: 'Handle newlines',
          confidence: 0.8
        }
      ];

      const csv = OutputFormatter.format(data, { format: 'csv', quiet: false });

      // 包含换行符的字段应该被引号包裹
      expect(csv).toContain('"line1\nline2\nline3"');
      expect(csv).toContain('"Multi\nline\ndescription"');
    });

    it('应该正确处理复杂对象值', () => {
      const data: ChaosData[] = [
        {
          field: 'complex',
          value: { key: 'value', nested: { deep: true } },
          category: 'format',
          severity: 'low',
          description: 'Complex object',
          suggestion: 'Serialize properly',
          confidence: 0.95
        }
      ];

      const csv = OutputFormatter.format(data, { format: 'csv', quiet: false });

      // 对象应该被 JSON.stringify，JSON 中的双引号会被转义为 ""
      // 最终格式: "{""key"":""value"",""nested"":{""deep"":true}}"
      expect(csv).toContain('"{""key"":""value""');
      expect(csv).toContain('""nested"":{""deep"":true}}"');
    });

    it('应该正确处理 null 和 undefined', () => {
      const data: ChaosData[] = [
        {
          field: 'test',
          value: null,
          category: 'boundary',
          severity: 'high',
          description: 'Null value test',
          suggestion: 'Handle nulls',
          confidence: 1
        }
      ];

      const csv = OutputFormatter.format(data, { format: 'csv', quiet: false });
      const lines = csv.split('\n');

      // null 应该被转换为字符串 "null"
      expect(lines[1]).toContain('null');
    });

    it('应该生成可被 Excel/pandas 解析的 CSV', () => {
      const data: ChaosData[] = [
        {
          field: 'name',
          value: '<script>alert("XSS")</script>',
          category: 'injection',
          severity: 'high',
          description: 'XSS attempt with quotes, commas, and special chars',
          suggestion: 'Sanitize input',
          confidence: 1
        },
        {
          field: 'email',
          value: 'test@example.com',
          category: 'boundary',
          severity: 'low',
          description: 'Normal email',
          suggestion: 'No action needed',
          confidence: 0.5
        }
      ];

      const csv = OutputFormatter.format(data, { format: 'csv', quiet: false });
      const lines = csv.split('\n');

      // 验证结构
      expect(lines[0]).toBe('field,value,category,severity,description,suggestion,confidence');
      expect(lines.length).toBe(3); // header + 2 data rows

      // 验证每行都是有效的 CSV
      for (let i = 1; i < lines.length; i++) {
        // 简单验证：逗号分隔的字段数量应该正确
        const fields = lines[i].split(',').length;
        expect(fields).toBeGreaterThanOrEqual(7); // 至少7个字段
      }
    });

    it('quiet 模式应该只包含4个字段', () => {
      const data: ChaosData[] = [
        {
          field: 'test',
          value: 'value',
          category: 'boundary',
          severity: 'high',
          description: 'Should not appear',
          suggestion: 'Should not appear',
          confidence: 0.9
        }
      ];

      const csv = OutputFormatter.format(data, { format: 'csv', quiet: true });
      const lines = csv.split('\n');

      expect(lines[0]).toBe('field,value,category,severity');
      expect(lines[1]).not.toContain('Should not appear');
    });

    it('应该正确处理回车符 (CRLF)', () => {
      const data: ChaosData[] = [
        {
          field: 'windows',
          value: 'line1\r\nline2',
          category: 'format',
          severity: 'medium',
          description: 'Windows newline',
          suggestion: 'Handle CRLF',
          confidence: 0.9
        }
      ];

      const csv = OutputFormatter.format(data, { format: 'csv', quiet: false });

      // CRLF 应该触发引号包裹
      expect(csv).toContain('"line1\r\nline2"');
    });
  });
});
