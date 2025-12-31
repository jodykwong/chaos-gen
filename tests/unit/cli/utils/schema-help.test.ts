import { describe, it, expect } from 'vitest';
import {
  SchemaHelpFormatter,
  suggestExampleForError
} from '../../../../src/cli/utils/schema-help.js';
import { SchemaExamples } from '../../../../src/shared/utils/schema-examples.js';

describe('SchemaHelpFormatter', () => {
  describe('formatExamplesHelp', () => {
    it('should return formatted examples help', () => {
      const help = SchemaHelpFormatter.formatExamplesHelp();
      expect(help).toBeTruthy();
      expect(typeof help).toBe('string');
    });

    it('should include all example categories', () => {
      const help = SchemaHelpFormatter.formatExamplesHelp();
      expect(help).toContain('基础');
      expect(help).toContain('中级');
      expect(help).toContain('高级');
    });

    it('should include example names', () => {
      const help = SchemaHelpFormatter.formatExamplesHelp();
      const examples = SchemaExamples.getAll();
      for (const example of examples) {
        expect(help).toContain(example.name);
      }
    });

    it('should include usage examples', () => {
      const help = SchemaHelpFormatter.formatExamplesHelp();
      expect(help).toContain('chaos-gen examples');
    });

    it('should mention offline availability', () => {
      const help = SchemaHelpFormatter.formatExamplesHelp();
      expect(help).toContain('离线');
    });
  });

  describe('formatExampleDetail', () => {
    it('should return formatted example detail', () => {
      const detail = SchemaHelpFormatter.formatExampleDetail(
        SchemaExamples.BASIC_TYPES
      );
      expect(detail).toBeTruthy();
      expect(typeof detail).toBe('string');
    });

    it('should include example name', () => {
      const detail = SchemaHelpFormatter.formatExampleDetail(
        SchemaExamples.BASIC_TYPES
      );
      expect(detail).toContain('Basic Types');
    });

    it('should include example description', () => {
      const detail = SchemaHelpFormatter.formatExampleDetail(
        SchemaExamples.BASIC_TYPES
      );
      expect(detail).toContain(SchemaExamples.BASIC_TYPES.description);
    });

    it('should include JSON schema', () => {
      const detail = SchemaHelpFormatter.formatExampleDetail(
        SchemaExamples.BASIC_TYPES
      );
      expect(detail).toContain('properties');
    });

    it('should include difficulty indicator', () => {
      const detail = SchemaHelpFormatter.formatExampleDetail(
        SchemaExamples.BASIC_TYPES
      );
      expect(detail).toContain('基础');
    });

    it('should include usage tips', () => {
      const detail = SchemaHelpFormatter.formatExampleDetail(
        SchemaExamples.BASIC_TYPES
      );
      expect(detail).toContain('建议');
    });

    it('should handle different difficulty levels', () => {
      const basic = SchemaHelpFormatter.formatExampleDetail(
        SchemaExamples.BASIC_TYPES
      );
      const advanced = SchemaHelpFormatter.formatExampleDetail(
        SchemaExamples.ADVANCED
      );

      expect(basic).toContain('★☆☆');
      expect(advanced).toContain('★★★');
    });
  });

  describe('formatDocsHelp', () => {
    it('should return formatted docs help', () => {
      const help = SchemaHelpFormatter.formatDocsHelp();
      expect(help).toBeTruthy();
      expect(typeof help).toBe('string');
    });

    it('should include documentation URL', () => {
      const help = SchemaHelpFormatter.formatDocsHelp();
      expect(help).toContain('https://chaos-gen.dev/docs');
    });

    it('should include FAQ URL', () => {
      const help = SchemaHelpFormatter.formatDocsHelp();
      expect(help).toContain('faq');
    });

    it('should include GitHub links', () => {
      const help = SchemaHelpFormatter.formatDocsHelp();
      expect(help).toContain('github');
    });

    it('should include quick start guide', () => {
      const help = SchemaHelpFormatter.formatDocsHelp();
      expect(help).toContain('快速开始');
    });

    it('should include command references', () => {
      const help = SchemaHelpFormatter.formatDocsHelp();
      expect(help).toContain('chaos-gen validate');
      expect(help).toContain('chaos-gen generate');
      expect(help).toContain('chaos-gen examples');
    });
  });

  describe('formatErrorHint', () => {
    it('should return hint for invalid-schema error', () => {
      const hint = SchemaHelpFormatter.formatErrorHint('invalid-schema');
      expect(hint).toContain('示例');
      expect(hint).toContain('chaos-gen examples');
    });

    it('should return hint for schema-validation-error', () => {
      const hint = SchemaHelpFormatter.formatErrorHint(
        'schema-validation-error'
      );
      expect(hint).toContain('chaos-gen docs');
    });

    it('should return hint for json-parse-error', () => {
      const hint = SchemaHelpFormatter.formatErrorHint('json-parse-error');
      expect(hint).toContain('JSON');
      expect(hint).toContain('chaos-gen examples');
    });

    it('should return hint for file-not-found', () => {
      const hint = SchemaHelpFormatter.formatErrorHint('file-not-found');
      expect(hint).toContain('文件路径');
      expect(hint).toContain('stdin');
    });

    it('should return hint for network-error', () => {
      const hint = SchemaHelpFormatter.formatErrorHint('network-error');
      expect(hint).toContain('网络');
      expect(hint).toContain('chaos-gen examples');
    });

    it('should return empty string for unknown error', () => {
      const hint = SchemaHelpFormatter.formatErrorHint('unknown-error');
      expect(hint).toBe('');
    });

    it('should always provide actionable hints', () => {
      const errors = [
        'invalid-schema',
        'schema-validation-error',
        'json-parse-error',
        'file-not-found',
        'network-error'
      ];

      for (const error of errors) {
        const hint = SchemaHelpFormatter.formatErrorHint(error);
        expect(hint.length).toBeGreaterThan(0);
        expect(hint).toContain('chaos-gen');
      }
    });
  });

  describe('suggestExampleForError', () => {
    it('should suggest example for error', () => {
      const suggestion = suggestExampleForError('invalid-schema');
      expect(suggestion).toBeTruthy();
      expect(suggestion).toContain('chaos-gen examples');
    });

    it('should work with all error types', () => {
      const errors = [
        'invalid-schema',
        'schema-validation-error',
        'json-parse-error',
        'file-not-found',
        'network-error'
      ];

      for (const error of errors) {
        const suggestion = suggestExampleForError(error);
        expect(typeof suggestion).toBe('string');
      }
    });
  });

  describe('Story 5.4 Integration', () => {
    it('should provide examples help', () => {
      const help = SchemaHelpFormatter.formatExamplesHelp();
      expect(help).toContain('示例库');
      expect(help.length).toBeGreaterThan(100);
    });

    it('should provide documentation help', () => {
      const help = SchemaHelpFormatter.formatDocsHelp();
      expect(help).toContain('文档');
      expect(help.length).toBeGreaterThan(100);
    });

    it('should provide error hints for common errors', () => {
      const errors = [
        'invalid-schema',
        'schema-validation-error',
        'json-parse-error'
      ];

      for (const error of errors) {
        const hint = SchemaHelpFormatter.formatErrorHint(error);
        expect(hint).toContain('chaos-gen');
        expect(hint.length).toBeGreaterThan(10);
      }
    });

    it('should suggest relevant examples', () => {
      const suggestion = suggestExampleForError('invalid-schema');
      expect(suggestion).toContain('示例');
    });

    it('should display all example details', () => {
      const examples = SchemaExamples.getAll();
      for (const example of examples) {
        const detail = SchemaHelpFormatter.formatExampleDetail(example);
        expect(detail).toContain(example.name);
        expect(detail).toContain('Schema');
      }
    });

    it('should format output for terminal display', () => {
      const help = SchemaHelpFormatter.formatExamplesHelp();
      // Check for formatting indicators (newlines for readability)
      expect(help.split('\n').length).toBeGreaterThan(5);
    });
  });
});
