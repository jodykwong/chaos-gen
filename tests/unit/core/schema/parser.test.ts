import { describe, it, expect } from 'vitest';
import { parseJson } from '../../../../src/core/schema/parser.js';

describe('Schema Parser', () => {
  describe('有效 JSON', () => {
    it('应该成功解析简单的 JSON 对象', () => {
      const json = '{"name": "test", "value": 123}';
      const result = parseJson(json, 'test.json');

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value).toEqual({ name: 'test', value: 123 });
      }
    });

    it('应该成功解析包含数组的 JSON', () => {
      const json = '{"items": [1, 2, 3], "nested": {"key": "value"}}';
      const result = parseJson(json, 'test.json');

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value).toEqual({
          items: [1, 2, 3],
          nested: { key: 'value' }
        });
      }
    });

    it('应该成功解析空对象', () => {
      const json = '{}';
      const result = parseJson(json, 'test.json');

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value).toEqual({});
      }
    });
  });

  describe('无效 JSON', () => {
    it('应该拒绝空字符串', () => {
      const result = parseJson('', 'test.json');

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.message).toContain('空');
        expect(result.error.name).toBe('SchemaError');
      }
    });

    it('应该拒绝只有空格的字符串', () => {
      const result = parseJson('   \n  ', 'test.json');

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.message).toContain('空');
      }
    });

    it('应该返回语法错误信息', () => {
      const json = '{ "name": "test", invalid }';
      const result = parseJson(json, 'test.json');

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.message).toContain('JSON 语法错误');
        expect(result.error.name).toBe('SchemaError');
      }
    });

    it('应该提供错误位置信息', () => {
      const json = '{\n  "name": "test",\n  invalid\n}';
      const result = parseJson(json, 'test.json');

      expect(result.ok).toBe(false);
      if (!result.ok) {
        const details = result.error.toProblemDetails();
        // 错误应该在第 3 行
        expect(details).toHaveProperty('line');
      }
    });

    it('应该处理缺少引号的错误', () => {
      const json = '{name: "test"}';
      const result = parseJson(json, 'test.json');

      expect(result.ok).toBe(false);
    });

    it('应该处理多余逗号的错误', () => {
      const json = '{"name": "test",}';
      const result = parseJson(json, 'test.json');

      expect(result.ok).toBe(false);
    });
  });

  describe('边界情况', () => {
    it('应该处理包含 Unicode 字符的 JSON', () => {
      const json = '{"name": "测试", "emoji": "🎉"}';
      const result = parseJson(json, 'test.json');

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value).toEqual({ name: '测试', emoji: '🎉' });
      }
    });

    it('应该处理深层嵌套的 JSON', () => {
      const json = '{"a": {"b": {"c": {"d": "deep"}}}}';
      const result = parseJson(json, 'test.json');

      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value).toHaveProperty('a.b.c.d', 'deep');
      }
    });

    it('应该保留 source 信息在错误中', () => {
      const result = parseJson('invalid', 'my-schema.json');

      expect(result.ok).toBe(false);
      if (!result.ok) {
        const details = result.error.toProblemDetails();
        expect(details.source).toBe('my-schema.json');
      }
    });
  });
});
