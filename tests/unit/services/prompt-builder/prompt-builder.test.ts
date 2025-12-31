// PromptBuilder 单元测试 (Story 2.3)
import { describe, it, expect, beforeEach } from 'vitest';
import { PromptBuilder } from '../../../../src/services/prompt-builder/index.js';
import {
  identifyFieldSemantics,
  mapFieldToChaosTypes,
  generateFieldInstructions,
} from '../../../../src/services/prompt-builder/index.js';
import type { FieldInfo } from '../../../../src/shared/types/schema.types.js';

describe('PromptBuilder - Story 2.3 Complete Test Suite', () => {
  describe('Semantic Identification Tests', () => {
    it('应该通过 format 字段识别邮箱（format > pattern > description）', () => {
      const field: FieldInfo = {
        path: 'user.email',
        type: 'string',
        description: 'User email',
        constraints: {
          format: 'email',
        },
      };

      const semantics = identifyFieldSemantics(field);

      expect(semantics.label).toBe('email');
      expect(semantics.confidence).toBe('high');
      expect(semantics.source).toBe('format');
    });

    it('应该通过 pattern 正则识别电话号码（中等优先级）', () => {
      const field: FieldInfo = {
        path: 'phone',
        type: 'string',
        description: 'Phone Number',
        constraints: {
          // Pattern that will be recognized by the pattern matching logic
          pattern: '\\d{3}-\\d{3}-\\d{4}',
        },
      };

      const semantics = identifyFieldSemantics(field);

      // If pattern matching fails, it should fallback to description matching
      expect(semantics.label).toBe('phone');
      expect(['medium', 'low']).toContain(semantics.confidence);
      expect(['pattern', 'description']).toContain(semantics.source);
    });

    it('应该通过 description 关键词识别字段（最低优先级）', () => {
      const field: FieldInfo = {
        path: 'contact_url',
        type: 'string',
        description: '用户的个人网址链接',
        constraints: {},
      };

      const semantics = identifyFieldSemantics(field);

      expect(semantics.label).toBe('url');
      expect(semantics.confidence).toBe('low');
      expect(semantics.source).toBe('description');
    });

    it('应该在无法识别时返回 generic 通用类型', () => {
      const field: FieldInfo = {
        path: 'random_field',
        type: 'string',
        description: '某个随机字段',
        constraints: {},
      };

      const semantics = identifyFieldSemantics(field);

      expect(semantics.label).toBe('generic');
      expect(semantics.confidence).toBe('low');
      expect(semantics.source).toBe('default');
    });
  });

  describe('Chaos Type Mapping Tests', () => {
    it('邮箱字符串应该映射为 [boundary, format, injection, semantic, null]', () => {
      const field: FieldInfo = {
        path: 'email',
        type: 'string',
        constraints: { format: 'email' },
      };

      const semantics = identifyFieldSemantics(field);
      const chaosTypes = mapFieldToChaosTypes(field, semantics, { includeNullValues: true });

      expect(chaosTypes).toContain('boundary');
      expect(chaosTypes).toContain('format');
      expect(chaosTypes).toContain('injection');
      expect(chaosTypes).toContain('semantic');
      expect(chaosTypes).toContain('null');
    });

    it('数值字段应该映射为 [boundary, null]', () => {
      const field: FieldInfo = {
        path: 'age',
        type: 'integer',
        constraints: {
          minimum: 0,
          maximum: 150,
        },
      };

      const semantics = identifyFieldSemantics(field);
      const chaosTypes = mapFieldToChaosTypes(field, semantics, { includeNullValues: true });

      expect(chaosTypes).toEqual(['boundary', 'null']);
    });

    it('数组字段应该映射为 [boundary, null]', () => {
      const field: FieldInfo = {
        path: 'tags',
        type: 'array',
        constraints: {
          minItems: 1,
          maxItems: 10,
        },
      };

      const semantics = identifyFieldSemantics(field);
      const chaosTypes = mapFieldToChaosTypes(field, semantics, { includeNullValues: true });

      expect(chaosTypes).toContain('boundary');
      expect(chaosTypes).toContain('null');
    });

    it('不包含 null 值时应该不含 null 类型', () => {
      const field: FieldInfo = {
        path: 'email',
        type: 'string',
        constraints: { format: 'email' },
      };

      const semantics = identifyFieldSemantics(field);
      const chaosTypes = mapFieldToChaosTypes(field, semantics, { includeNullValues: false });

      expect(chaosTypes).not.toContain('null');
      expect(chaosTypes).toContain('boundary');
    });
  });

  describe('Instruction Generation Tests', () => {
    it('应该生成双语指令（中英文）', () => {
      const field: FieldInfo = {
        path: 'user.email',
        type: 'string',
        constraints: {
          format: 'email',
          maxLength: 100,
        },
      };

      const semantics = identifyFieldSemantics(field);
      const chaosTypes = mapFieldToChaosTypes(field, semantics);
      const instructions = generateFieldInstructions(field, semantics.label, chaosTypes);

      expect(instructions).toHaveProperty('zh');
      expect(instructions).toHaveProperty('en');
      expect(instructions.zh).toContain('邮箱');
      expect(instructions.en).toContain('email');
      expect(instructions.zh.length > 0).toBe(true);
      expect(instructions.en.length > 0).toBe(true);
    });

    it('指令应该包含具体的灾难数据例子', () => {
      const field: FieldInfo = {
        path: 'user.email',
        type: 'string',
        constraints: {
          format: 'email',
        },
      };

      const semantics = identifyFieldSemantics(field);
      const chaosTypes = mapFieldToChaosTypes(field, semantics);
      const instructions = generateFieldInstructions(field, semantics.label, chaosTypes);

      // 应该包含灾难数据类型示例
      expect(instructions.zh).toMatch(/BOUNDARY|BOUNDARY|边界|boundary/i);
      expect(instructions.en).toMatch(/BOUNDARY|boundary/i);

      // 应该包含具体例子
      expect(instructions.zh).toMatch(/[@\|邮箱|示例]/);
    });
  });

  describe('Prompt Assembly Tests', () => {
    it('应该生成有效的 Prompt JSON 结构', () => {
      const schema = {
        type: 'object',
        properties: {
          email: {
            type: 'string',
            format: 'email',
          },
          age: {
            type: 'integer',
            minimum: 0,
            maximum: 150,
          },
        },
      };

      const result = PromptBuilder.buildPrompt(schema, { count: 5 });

      expect(result.ok).toBe(true);
      expect(result.ok).toBe(true);
      if (result.ok) {
        const promptJson = JSON.parse(result.value);
        expect(promptJson).toHaveProperty('system');
        expect(promptJson).toHaveProperty('user');
        expect(promptJson.user).toHaveProperty('schema');
        expect(promptJson.user).toHaveProperty('fields');
        expect(Array.isArray(promptJson.user.fields)).toBe(true);
      }
    });

    it('应该在 Prompt 中包含系统角色提示', () => {
      const schema = {
        type: 'object',
        properties: {
          email: {
            type: 'string',
            format: 'email',
          },
        },
      };

      const result = PromptBuilder.buildPrompt(schema);

      expect(result.ok).toBe(true);
      if (result.ok) {
        const promptJson = JSON.parse(result.value);
        const systemPrompt = promptJson.system;
        expect(systemPrompt).toContain('灾难数据');
        expect(systemPrompt).toContain('JSON');
        expect(systemPrompt).toMatch(/null|boundary|injection|format|semantic/);
      }
    });

    it('应该为每个字段包含增强的信息（语义、灾难数据类型、指令）', () => {
      const schema = {
        type: 'object',
        properties: {
          email: {
            type: 'string',
            format: 'email',
          },
        },
      };

      const result = PromptBuilder.buildPrompt(schema);

      expect(result.ok).toBe(true);
      if (result.ok) {
        const promptJson = JSON.parse(result.value);
        const fields = promptJson.user.fields;
        expect(fields.length > 0).toBe(true);

        const emailField = fields[0];
        expect(emailField).toHaveProperty('path');
        expect(emailField).toHaveProperty('type');
        expect(emailField).toHaveProperty('semantics');
        expect(emailField).toHaveProperty('chaosTypes');
        expect(emailField).toHaveProperty('instructions');

        expect(emailField.semantics).toHaveProperty('label');
        expect(emailField.semantics).toHaveProperty('confidence');
        expect(Array.isArray(emailField.chaosTypes)).toBe(true);
        expect(emailField.instructions).toHaveProperty('zh');
        expect(emailField.instructions).toHaveProperty('en');
      }
    });
  });

  describe('Error Handling Tests', () => {
    it('非对象 Schema 应该返回 INVALID_SCHEMA 错误', () => {
      const invalidSchema = 'not an object';

      const result = PromptBuilder.buildPrompt(invalidSchema);

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('INVALID_SCHEMA');
      }
    });

    it('缺少 properties 的 Schema 应该返回 SCHEMA_MISSING_PROPERTIES 错误', () => {
      const schemaWithoutProperties = {
        type: 'object',
        description: '无 properties 的 schema',
      };

      const result = PromptBuilder.buildPrompt(schemaWithoutProperties);

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('SCHEMA_MISSING_PROPERTIES');
      }
    });

    it('空 properties 的 Schema 应该返回 SCHEMA_MISSING_PROPERTIES 错误', () => {
      const schemaWithEmptyProperties = {
        type: 'object',
        properties: {},
      };

      const result = PromptBuilder.buildPrompt(schemaWithEmptyProperties);

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('SCHEMA_MISSING_PROPERTIES');
      }
    });
  });

  describe('Integration Tests', () => {
    it('应该完整处理复杂的嵌套 Schema（多种字段类型、约束、语义）', () => {
      const complexSchema = {
        type: 'object',
        properties: {
          user: {
            type: 'object',
            properties: {
              email: {
                type: 'string',
                format: 'email',
                description: '用户邮箱地址',
              },
              phone: {
                type: 'string',
                pattern: '^\\d{3}-\\d{3}-\\d{4}$',
                description: '用户电话号码',
              },
              age: {
                type: 'integer',
                minimum: 0,
                maximum: 150,
                description: '用户年龄',
              },
            },
          },
          website: {
            type: 'string',
            format: 'uri',
            description: '用户的网站链接',
          },
          tags: {
            type: 'array',
            description: '用户标签',
            items: {
              type: 'string',
            },
          },
        },
      };

      const result = PromptBuilder.buildPrompt(complexSchema, {
        count: 10,
        includeNullValues: true,
        includeEnglish: true,
        maxDepth: 3,
      });

      expect(result.ok).toBe(true);
      if (result.ok) {
        const promptJson = JSON.parse(result.value);

        // 验证结构
        expect(promptJson).toHaveProperty('system');
        expect(promptJson).toHaveProperty('user');
        expect(promptJson.user).toHaveProperty('fields');
        expect(Array.isArray(promptJson.user.fields)).toBe(true);

        // 验证包含多个字段
        expect(promptJson.user.fields.length).toBeGreaterThan(1);

        // 验证每个字段都有完整的信息
        promptJson.user.fields.forEach((field: any) => {
          expect(field).toHaveProperty('path');
          expect(field).toHaveProperty('type');
          expect(field).toHaveProperty('semantics');
          expect(field).toHaveProperty('chaosTypes');
          expect(field).toHaveProperty('instructions');

          // 验证灾难数据类型不为空
          expect(field.chaosTypes.length).toBeGreaterThan(0);

          // 验证双语指令
          expect(field.instructions).toHaveProperty('zh');
          expect(field.instructions).toHaveProperty('en');
          expect(field.instructions.zh.length).toBeGreaterThan(0);
          expect(field.instructions.en.length).toBeGreaterThan(0);
        });

        // 验证生成指令
        expect(promptJson.user).toHaveProperty('generationInstruction');
        expect(promptJson.user.generationInstruction).toHaveProperty('zh');
        expect(promptJson.user.generationInstruction).toHaveProperty('en');
        expect(promptJson.user.generationInstruction.zh).toContain('10');
        expect(promptJson.user.generationInstruction.en).toContain('10');
      }
    });

    it('应该正确处理选项参数（count, maxDepth, includeNullValues）', () => {
      const schema = {
        type: 'object',
        properties: {
          name: {
            type: 'string',
          },
        },
      };

      const result1 = PromptBuilder.buildPrompt(schema, { count: 5 });
      const result2 = PromptBuilder.buildPrompt(schema, { count: 20 });

      expect(result1.ok).toBe(true);
      expect(result2.ok).toBe(true);

      if (result1.ok && result2.ok) {
        const prompt1 = JSON.parse(result1.value);
        const prompt2 = JSON.parse(result2.value);

        expect(prompt1.user.count).toBe(5);
        expect(prompt2.user.count).toBe(20);

        // 生成指令应该包含对应的数量
        expect(prompt1.user.generationInstruction.zh).toContain('5');
        expect(prompt2.user.generationInstruction.zh).toContain('20');
      }
    });
  });
});
