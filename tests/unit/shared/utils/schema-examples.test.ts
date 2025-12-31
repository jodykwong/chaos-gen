import { describe, it, expect } from 'vitest';
import { SchemaExamples, type SchemaExample } from '../../../../src/shared/utils/schema-examples.js';

describe('SchemaExamples', () => {
  describe('static examples', () => {
    it('should have BASIC_TYPES example', () => {
      expect(SchemaExamples.BASIC_TYPES).toBeDefined();
      expect(SchemaExamples.BASIC_TYPES.name).toBe('Basic Types');
      expect(SchemaExamples.BASIC_TYPES.difficulty).toBe('basic');
    });

    it('should have WITH_CONSTRAINTS example', () => {
      expect(SchemaExamples.WITH_CONSTRAINTS).toBeDefined();
      expect(SchemaExamples.WITH_CONSTRAINTS.name).toBe('With Constraints');
      expect(SchemaExamples.WITH_CONSTRAINTS.difficulty).toBe('basic');
    });

    it('should have NESTED_OBJECTS example', () => {
      expect(SchemaExamples.NESTED_OBJECTS).toBeDefined();
      expect(SchemaExamples.NESTED_OBJECTS.name).toBe('Nested Objects');
      expect(SchemaExamples.NESTED_OBJECTS.difficulty).toBe('intermediate');
    });

    it('should have CONDITIONAL example', () => {
      expect(SchemaExamples.CONDITIONAL).toBeDefined();
      expect(SchemaExamples.CONDITIONAL.name).toBe('Conditional & Enums');
      expect(SchemaExamples.CONDITIONAL.difficulty).toBe('intermediate');
    });

    it('should have ARRAYS example', () => {
      expect(SchemaExamples.ARRAYS).toBeDefined();
      expect(SchemaExamples.ARRAYS.name).toBe('Arrays');
      expect(SchemaExamples.ARRAYS.difficulty).toBe('intermediate');
    });

    it('should have ADVANCED example', () => {
      expect(SchemaExamples.ADVANCED).toBeDefined();
      expect(SchemaExamples.ADVANCED.name).toBe('Advanced');
      expect(SchemaExamples.ADVANCED.difficulty).toBe('advanced');
    });
  });

  describe('getAll', () => {
    it('should return all examples', () => {
      const all = SchemaExamples.getAll();
      expect(all).toHaveLength(6);
    });

    it('should return examples in consistent order', () => {
      const all1 = SchemaExamples.getAll();
      const all2 = SchemaExamples.getAll();
      expect(all1.map((e) => e.name)).toEqual(
        all2.map((e) => e.name)
      );
    });

    it('should all examples be valid', () => {
      const all = SchemaExamples.getAll();
      for (const example of all) {
        expect(SchemaExamples.isValid(example)).toBe(true);
      }
    });
  });

  describe('getByDifficulty', () => {
    it('should return basic difficulty examples', () => {
      const basic = SchemaExamples.getByDifficulty('basic');
      expect(basic.length).toBeGreaterThan(0);
      for (const example of basic) {
        expect(example.difficulty).toBe('basic');
      }
    });

    it('should return intermediate difficulty examples', () => {
      const intermediate = SchemaExamples.getByDifficulty('intermediate');
      expect(intermediate.length).toBeGreaterThan(0);
      for (const example of intermediate) {
        expect(example.difficulty).toBe('intermediate');
      }
    });

    it('should return advanced difficulty examples', () => {
      const advanced = SchemaExamples.getByDifficulty('advanced');
      expect(advanced.length).toBeGreaterThan(0);
      for (const example of advanced) {
        expect(example.difficulty).toBe('advanced');
      }
    });

    it('should have correct distribution', () => {
      const basic = SchemaExamples.getByDifficulty('basic');
      const intermediate = SchemaExamples.getByDifficulty('intermediate');
      const advanced = SchemaExamples.getByDifficulty('advanced');
      const all = SchemaExamples.getAll();

      expect(basic.length + intermediate.length + advanced.length).toBe(
        all.length
      );
    });
  });

  describe('getExample', () => {
    it('should find example by exact name', () => {
      const example = SchemaExamples.getExample('Basic Types');
      expect(example).toBeDefined();
      expect(example?.name).toBe('Basic Types');
    });

    it('should find example by lowercase name', () => {
      const example = SchemaExamples.getExample('basic types');
      expect(example).toBeDefined();
      expect(example?.name).toBe('Basic Types');
    });

    it('should find example by mixed case', () => {
      const example = SchemaExamples.getExample('BASIC TYPES');
      expect(example).toBeDefined();
      expect(example?.name).toBe('Basic Types');
    });

    it('should return undefined for non-existent example', () => {
      const example = SchemaExamples.getExample('Non Existent');
      expect(example).toBeUndefined();
    });

    it('should find all examples', () => {
      const names = [
        'Basic Types',
        'With Constraints',
        'Nested Objects',
        'Conditional & Enums',
        'Arrays',
        'Advanced'
      ];

      for (const name of names) {
        const example = SchemaExamples.getExample(name);
        expect(example).toBeDefined();
        expect(example?.name).toBe(name);
      }
    });
  });

  describe('getOfflineExamples', () => {
    it('should return offline available examples', () => {
      const offline = SchemaExamples.getOfflineExamples();
      expect(offline.length).toBeGreaterThan(0);
      for (const example of offline) {
        expect(example.offlineAvailable).toBe(true);
      }
    });

    it('should include all basic examples (all offline)', () => {
      const offline = SchemaExamples.getOfflineExamples();
      const all = SchemaExamples.getAll();
      expect(offline.length).toBe(all.length);
    });
  });

  describe('isValid', () => {
    it('should validate correct example', () => {
      const valid = SchemaExamples.isValid(SchemaExamples.BASIC_TYPES);
      expect(valid).toBe(true);
    });

    it('should reject example without schema', () => {
      const invalid: SchemaExample = {
        name: 'Test',
        description: 'Test',
        schema: null as any,
        useCase: 'Test',
        offlineAvailable: true,
        difficulty: 'basic'
      };
      expect(SchemaExamples.isValid(invalid)).toBe(false);
    });

    it('should reject example without name', () => {
      const invalid: SchemaExample = {
        name: '',
        description: 'Test',
        schema: {},
        useCase: 'Test',
        offlineAvailable: true,
        difficulty: 'basic'
      };
      expect(SchemaExamples.isValid(invalid)).toBe(false);
    });

    it('should reject example without description', () => {
      const invalid: SchemaExample = {
        name: 'Test',
        description: '',
        schema: {},
        useCase: 'Test',
        offlineAvailable: true,
        difficulty: 'basic'
      };
      expect(SchemaExamples.isValid(invalid)).toBe(false);
    });
  });

  describe('example schema structure', () => {
    it('BASIC_TYPES should have type and properties', () => {
      const schema = SchemaExamples.BASIC_TYPES.schema as any;
      expect(schema.type).toBe('object');
      expect(schema.properties).toBeDefined();
    });

    it('NESTED_OBJECTS should have nested structure', () => {
      const schema = SchemaExamples.NESTED_OBJECTS.schema as any;
      expect(schema.properties.user.properties).toBeDefined();
    });

    it('CONDITIONAL should have enum values', () => {
      const schema = SchemaExamples.CONDITIONAL.schema as any;
      expect(schema.properties.userType.enum).toBeDefined();
      expect(Array.isArray(schema.properties.userType.enum)).toBe(true);
    });

    it('ARRAYS should have items definition', () => {
      const schema = SchemaExamples.ARRAYS.schema as any;
      expect(schema.properties.items.items).toBeDefined();
    });

    it('WITH_CONSTRAINTS should have min/max constraints', () => {
      const schema = SchemaExamples.WITH_CONSTRAINTS.schema as any;
      expect(schema.properties.username.minLength).toBeDefined();
      expect(schema.properties.username.maxLength).toBeDefined();
    });

    it('ADVANCED should have allOf conditions', () => {
      const schema = SchemaExamples.ADVANCED.schema as any;
      expect(schema.allOf).toBeDefined();
      expect(Array.isArray(schema.allOf)).toBe(true);
    });
  });

  describe('example properties', () => {
    it('all examples should have required fields', () => {
      const all = SchemaExamples.getAll();
      for (const example of all) {
        expect(example.name).toBeTruthy();
        expect(example.description).toBeTruthy();
        expect(example.schema).toBeDefined();
        expect(example.useCase).toBeTruthy();
        expect(typeof example.offlineAvailable).toBe('boolean');
        expect(['basic', 'intermediate', 'advanced']).toContain(
          example.difficulty
        );
      }
    });

    it('all examples should have unique names', () => {
      const all = SchemaExamples.getAll();
      const names = all.map((e) => e.name);
      const uniqueNames = new Set(names);
      expect(uniqueNames.size).toBe(names.length);
    });

    it('all examples should be offline available', () => {
      const all = SchemaExamples.getAll();
      for (const example of all) {
        expect(example.offlineAvailable).toBe(true);
      }
    });
  });

  describe('Story 5.4 Integration', () => {
    it('should provide examples for all difficulty levels', () => {
      const basic = SchemaExamples.getByDifficulty('basic');
      const intermediate = SchemaExamples.getByDifficulty('intermediate');
      const advanced = SchemaExamples.getByDifficulty('advanced');

      expect(basic.length).toBeGreaterThanOrEqual(1);
      expect(intermediate.length).toBeGreaterThanOrEqual(1);
      expect(advanced.length).toBeGreaterThanOrEqual(1);
    });

    it('should allow offline access to all examples', () => {
      const all = SchemaExamples.getAll();
      const offline = SchemaExamples.getOfflineExamples();
      expect(offline.length).toBe(all.length);
    });

    it('should provide actionable use cases', () => {
      const all = SchemaExamples.getAll();
      for (const example of all) {
        expect(example.useCase.length).toBeGreaterThan(10);
        expect(example.useCase).not.toContain('TODO');
      }
    });

    it('should support basic type examples', () => {
      const basicTypes = SchemaExamples.getExample('Basic Types');
      expect(basicTypes).toBeDefined();
      expect(basicTypes?.description).toContain('基本数据类型');
    });

    it('should support constraint examples', () => {
      const constraints = SchemaExamples.getExample('With Constraints');
      expect(constraints).toBeDefined();
      expect(constraints?.description).toContain('约束');
    });

    it('should support nested structure examples', () => {
      const nested = SchemaExamples.getExample('Nested Objects');
      expect(nested).toBeDefined();
      expect(nested?.description).toContain('嵌套');
    });
  });
});
