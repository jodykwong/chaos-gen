import { describe, it, expect } from 'vitest';
import {
  extractContext,
  generatePointer,
  ErrorFormatter,
  type SourceContext
} from '../../../../src/cli/utils/error-formatter.js';
import { SchemaError } from '../../../../src/shared/errors/schema-error.js';
import { FileError } from '../../../../src/shared/errors/file-error.js';

describe('ErrorFormatter', () => {
  describe('extractContext', () => {
    it('should extract context with 2 lines before and after error', () => {
      const content = 'line1\nline2\nline3\nline4\nline5';
      const context = extractContext(content, 3, 1);

      expect(context.line).toBe(3);
      expect(context.column).toBe(1);
      expect(context.contextLines.length).toBe(5);
      expect(context.startLineNumber).toBe(1);
      expect(context.errorLineIndex).toBe(2);
    });

    it('should handle error at line 1 (start of file)', () => {
      const content = 'line1\nline2\nline3';
      const context = extractContext(content, 1, 1);

      expect(context.line).toBe(1);
      expect(context.startLineNumber).toBe(1);
      expect(context.errorLineIndex).toBe(0);
      // Should have lines 1-3 (error line + 2 after)
      expect(context.contextLines.length).toBe(3);
    });

    it('should handle error at end of file', () => {
      const content = 'line1\nline2\nline3';
      const context = extractContext(content, 3, 5);

      expect(context.line).toBe(3);
      expect(context.startLineNumber).toBe(1);
      expect(context.errorLineIndex).toBe(2);
      // Should have lines 1-3 (error line + 2 before)
      expect(context.contextLines.length).toBe(3);
    });

    it('should handle single-line file', () => {
      const content = 'single line';
      const context = extractContext(content, 1, 5);

      expect(context.line).toBe(1);
      expect(context.contextLines.length).toBe(1);
      expect(context.contextLines[0]).toBe('single line');
    });

    it('should handle custom context line count', () => {
      const content = 'line1\nline2\nline3\nline4\nline5\nline6\nline7';
      const context = extractContext(content, 4, 1, 3);

      expect(context.contextLines.length).toBe(7);
      expect(context.startLineNumber).toBe(1);
      expect(context.errorLineIndex).toBe(3);
    });

    it('should correctly identify error line index in context', () => {
      const content = 'line1\nline2\nline3\nline4\nline5';
      const context = extractContext(content, 3, 1);

      expect(context.contextLines[context.errorLineIndex]).toBe('line3');
    });
  });

  describe('generatePointer', () => {
    it('should generate pointer at correct column', () => {
      const pointer = generatePointer(5, 100);

      expect(pointer).toContain('^');
      expect(pointer.indexOf('^')).toBeGreaterThan(0);
    });

    it('should handle column 1', () => {
      const pointer = generatePointer(1, 100);

      expect(pointer).toContain('^');
      // Should be near the start after the line number prefix
      expect(pointer.indexOf('^')).toBeLessThan(10);
    });

    it('should account for line number width in padding', () => {
      // Single-digit line number (width 1)
      const pointer1 = generatePointer(5, 9);
      // Three-digit line number (width 3)
      const pointer2 = generatePointer(5, 999);

      // pointer2 should have ^ earlier due to more padding for wider line numbers
      expect(pointer1.indexOf('^')).toBeLessThan(pointer2.indexOf('^'));
    });

    it('should handle very long columns', () => {
      const pointer = generatePointer(100, 9);

      expect(pointer).toContain('^');
      expect(pointer.length).toBeGreaterThan(100);
    });
  });

  describe('ErrorFormatter.formatParseError', () => {
    it('should format JSON parse error with context', () => {
      const content = '{\n  "name": invalid\n}';
      const error = SchemaError.jsonParseError(
        'JSON 语法错误: Unexpected token',
        'test.json',
        { line: 2, column: 12 },
        content
      );

      const formatted = ErrorFormatter.formatParseError(error, content);

      expect(formatted).toContain('JSON Parse Error');
      expect(formatted).toContain('JSON 语法错误');
      expect(formatted).toContain('^');
      expect(formatted).toContain('Suggestion');
    });

    it('should include RFC 7807 JSON by default', () => {
      const content = '{"invalid}';
      const error = SchemaError.jsonParseError(
        'JSON 语法错误: Unexpected end',
        'test.json',
        { line: 1, column: 10 },
        content
      );

      const formatted = ErrorFormatter.formatParseError(error, content);

      expect(formatted).toContain('urn:chaos-gen:error');
      expect(formatted).toContain('"type"');
    });

    it('should omit RFC 7807 when includeRfc7807 is false', () => {
      const content = '{"test}';
      const error = SchemaError.jsonParseError(
        'JSON 语法错误: Unexpected end',
        'test.json',
        { line: 1, column: 7 },
        content
      );

      const formatted = ErrorFormatter.formatParseError(error, content, {
        includeRfc7807: false
      });

      expect(formatted).not.toContain('"type"');
      expect(formatted).toContain('^');
    });

    it('should handle missing source content gracefully', () => {
      const error = SchemaError.jsonParseError(
        'JSON 语法错误: Unexpected token',
        'stdin',
        { line: 1, column: 5 }
      );

      const formatted = ErrorFormatter.formatParseError(error);

      expect(formatted).toContain('JSON Parse Error');
      // Should not crash, but won't have context
      expect(formatted).toBeDefined();
    });
  });

  describe('ErrorFormatter.formatValidationError', () => {
    it('should format validation error with single error', () => {
      const error = SchemaError.validationError(
        'Schema validation error',
        {
          allErrors: [
            {
              path: '#/properties/name',
              message: 'must have required property "type"',
              keyword: 'type'
            }
          ]
        }
      );

      const formatted = ErrorFormatter.formatValidationError(error);

      expect(formatted).toContain('Schema Validation Error');
      expect(formatted).toContain('#/properties/name');
      expect(formatted).toContain('must have required property');
    });

    it('should format validation error with multiple errors', () => {
      const error = SchemaError.validationError(
        'Schema validation failed (3 errors)',
        {
          allErrors: [
            {
              path: '#/properties/name',
              message: 'must have required property "type"'
            },
            {
              path: '#/properties/email',
              message: 'must match format "email"'
            },
            {
              path: '#/properties/age',
              message: 'must be >= 0'
            }
          ]
        }
      );

      const formatted = ErrorFormatter.formatValidationError(error);

      expect(formatted).toContain('Found 3 validation errors');
      expect(formatted).toContain('1.');
      expect(formatted).toContain('2.');
      expect(formatted).toContain('3.');
      expect(formatted).toContain('name');
      expect(formatted).toContain('email');
      expect(formatted).toContain('age');
    });

    it('should limit displayed errors when exceeding max', () => {
      const allErrors = Array.from({ length: 15 }, (_, i) => ({
        path: `#/field${i}`,
        message: `Error ${i}`
      }));

      const error = SchemaError.validationError(
        'Schema validation failed (15 errors)',
        { allErrors }
      );

      const formatted = ErrorFormatter.formatValidationError(error);

      expect(formatted).toContain('... and 5 more errors');
      // Should show exactly 10 errors
      expect(formatted).toContain('10.');
      expect(formatted).not.toContain('11.');
    });

    it('should include suggestion', () => {
      const error = SchemaError.validationError(
        'Schema validation error',
        {
          suggestion: '参考 JSON Schema 文档',
          allErrors: []
        }
      );

      const formatted = ErrorFormatter.formatValidationError(error);

      expect(formatted).toContain('参考 JSON Schema 文档');
    });
  });

  describe('ErrorFormatter.format', () => {
    it('should detect and format parse errors', () => {
      const content = '{"invalid}';
      const error = SchemaError.jsonParseError(
        'JSON 语法错误: Unexpected end',
        'test.json',
        { line: 1, column: 10 },
        content
      );

      const formatted = ErrorFormatter.format(error, content);

      expect(formatted).toContain('JSON Parse Error');
      expect(formatted).toContain('^');
    });

    it('should detect and format validation errors', () => {
      const error = SchemaError.validationError(
        'Schema validation error',
        {
          allErrors: [
            {
              path: '#/properties/name',
              message: 'must have required property "type"'
            }
          ]
        }
      );

      const formatted = ErrorFormatter.format(error);

      expect(formatted).toContain('Schema Validation Error');
      expect(formatted).toContain('name');
    });

    it('should handle FileError', () => {
      const error = FileError.notFound('missing.json');

      const formatted = ErrorFormatter.format(error);

      expect(formatted).toContain('Error');
      expect(formatted).toContain('missing.json');
    });

    it('should handle generic Error objects', () => {
      const error = new Error('Something went wrong');

      const formatted = ErrorFormatter.format(error);

      expect(formatted).toContain('Error');
      expect(formatted).toContain('Something went wrong');
    });

    it('should respect includeContext option', () => {
      const content = '{\n  "test": invalid\n}';
      const error = SchemaError.jsonParseError(
        'JSON 语法错误: Unexpected token',
        'test.json',
        { line: 2, column: 10 },
        content
      );

      const withContext = ErrorFormatter.format(error, content, {
        includeContext: true
      });
      const withoutContext = ErrorFormatter.format(error, content, {
        includeContext: false
      });

      expect(withContext).toContain('^');
      expect(withoutContext).not.toContain('^');
    });

    it('should respect colorize option', () => {
      const error = SchemaError.validationError('Test error', {});

      const colored = ErrorFormatter.format(error, undefined, {
        colorize: true
      });
      const nonColored = ErrorFormatter.format(error, undefined, {
        colorize: false
      });

      // Without colors, should have simple text instead of color codes
      expect(nonColored.length).toBeLessThanOrEqual(colored.length);
    });
  });

  describe('ErrorFormatter.toRfc7807Json', () => {
    it('should convert SchemaError to RFC 7807 JSON', () => {
      const error = SchemaError.jsonParseError(
        'JSON 语法错误',
        'test.json',
        { line: 1, column: 5 }
      );

      const json = ErrorFormatter.toRfc7807Json(error);
      const parsed = JSON.parse(json);

      expect(parsed.type).toContain('urn:chaos-gen:error');
      expect(parsed.title).toBeDefined();
      expect(parsed.detail).toBeDefined();
    });

    it('should convert FileError to RFC 7807 JSON', () => {
      const error = FileError.notFound('missing.json');

      const json = ErrorFormatter.toRfc7807Json(error);
      const parsed = JSON.parse(json);

      expect(parsed.type).toContain('urn:chaos-gen:error');
      expect(parsed.title).toBeDefined();
    });

    it('should handle generic Error objects', () => {
      const error = new Error('Generic error');

      const json = ErrorFormatter.toRfc7807Json(error);
      const parsed = JSON.parse(json);

      expect(parsed.type).toBe('urn:chaos-gen:error:unknown');
      expect(parsed.detail).toBe('Generic error');
    });
  });

  describe('RFC 7807 Compliance', () => {
    it('should include all required RFC 7807 fields', () => {
      const error = SchemaError.jsonParseError(
        'JSON 语法错误',
        'test.json'
      );

      const details = error.toProblemDetails();

      expect(details.type).toBeDefined();
      expect(details.title).toBeDefined();
      expect(details.detail).toBeDefined();
    });

    it('should produce valid JSON from formatted output', () => {
      const error = SchemaError.validationError('Test error', {});
      const formatted = ErrorFormatter.format(error);

      // Extract JSON part (last part after blank line)
      const jsonMatch = formatted.match(/\{[\s\S]*\}$/);
      expect(jsonMatch).toBeTruthy();

      if (jsonMatch) {
        expect(() => JSON.parse(jsonMatch[0])).not.toThrow();
      }
    });

    it('should allow extension fields in RFC 7807 output', () => {
      const error = SchemaError.jsonParseError(
        'JSON 语法错误',
        'test.json',
        { line: 1, column: 5 }
      );

      const details = error.toProblemDetails();

      // RFC 7807 allows extensions
      expect(details.line).toBe(1);
      expect(details.column).toBe(5);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty context', () => {
      const context: SourceContext = {
        line: 1,
        column: 1,
        contextLines: [],
        startLineNumber: 1,
        errorLineIndex: 0
      };

      // Should not crash with empty context
      expect(() => {
        ErrorFormatter.format(new Error('test'));
      }).not.toThrow();
    });

    it('should handle very long lines in context', () => {
      const longLine = 'x'.repeat(500);
      const content = `line1\n${longLine}\nline3`;
      const error = SchemaError.jsonParseError(
        'JSON 语法错误',
        'test.json',
        { line: 2, column: 250 },
        content
      );

      const formatted = ErrorFormatter.formatParseError(error, content);

      expect(formatted).toContain('...');
      // Formatted output should contain truncated line (max 100 chars) not the full 500 chars
      // But also includes RFC 7807 JSON which adds size
      expect(formatted.length).toBeLessThan(content.length * 3);
    });

    it('should handle tabs in error context', () => {
      const content = '{\n\t"name":\tinvalid\n}';
      const error = SchemaError.jsonParseError(
        'JSON 语法错误',
        'test.json',
        { line: 2, column: 15 },
        content
      );

      const formatted = ErrorFormatter.formatParseError(error, content);

      expect(formatted).toContain('^');
      expect(formatted).toBeDefined();
    });

    it('should handle multi-byte unicode characters', () => {
      const content = '{\n  "名前": "value",\n  "invalid": test\n}';
      const error = SchemaError.jsonParseError(
        'JSON 语法错误',
        'test.json',
        { line: 3, column: 18 },
        content
      );

      const formatted = ErrorFormatter.formatParseError(error, content);

      expect(formatted).toContain('^');
      expect(formatted).toBeDefined();
    });

    it('should handle errors with no line/column info', () => {
      const error = SchemaError.jsonParseError(
        'JSON 语法错误',
        'test.json'
      );

      const formatted = ErrorFormatter.formatParseError(error);

      expect(formatted).toContain('JSON Parse Error');
      expect(formatted).toBeDefined();
    });
  });

  describe('Story 5.2 - Suggestion and Documentation Fields', () => {
    it('should include suggestion field in formatParseError', () => {
      const content = '{"invalid}';
      const error = SchemaError.jsonParseError(
        'JSON 语法错误: Unexpected end',
        'test.json',
        { line: 1, column: 10 },
        content
      );

      const formatted = ErrorFormatter.formatParseError(error, content);

      // Should include suggestion section
      expect(formatted).toContain('Suggestion');
      expect(formatted).toContain('JSON 格式是否正确');
      expect(formatted).toContain('字符串必须使用双引号');
    });

    it('should include documentation link in formatParseError', () => {
      const content = '{"test}';
      const error = SchemaError.jsonParseError(
        'JSON 语法错误',
        'test.json',
        { line: 1, column: 7 },
        content
      );

      const formatted = ErrorFormatter.formatParseError(error, content);

      // Should include documentation link
      expect(formatted).toContain('Documentation');
      expect(formatted).toContain('https://chaos-gen.dev/docs/errors/json-parse-error');
    });

    it('should include suggestion in formatValidationError', () => {
      const error = SchemaError.validationError(
        'Schema validation error',
        {
          allErrors: [
            {
              path: '#/properties/name',
              message: 'must have required property "type"'
            }
          ]
        }
      );

      const formatted = ErrorFormatter.formatValidationError(error);

      expect(formatted).toContain('Suggestion');
      expect(formatted).toContain('必须有 "type" 字段定义对象类型');
    });

    it('should include documentation link in formatValidationError', () => {
      const error = SchemaError.validationError(
        'Schema validation error',
        {
          allErrors: [
            {
              path: '#/properties/name',
              message: 'must have required property "type"'
            }
          ]
        }
      );

      const formatted = ErrorFormatter.formatValidationError(error);

      expect(formatted).toContain('Documentation');
      expect(formatted).toContain('https://chaos-gen.dev/docs/errors/schema-validation-error');
    });

    it('should include suggestion and documentation in formatGenericError', () => {
      const error = FileError.notFound('missing.json');

      const formatted = ErrorFormatter.formatGenericError(error);

      expect(formatted).toContain('Suggestion');
      expect(formatted).toContain('Documentation');
      expect(formatted).toContain('https://chaos-gen.dev/docs/errors/file-not-found');
    });

    it('should include suggestion and documentation in RFC 7807 JSON output', () => {
      const error = SchemaError.invalidSchema('Invalid schema format');

      const details = error.toProblemDetails();

      expect(details.suggestion).toBeDefined();
      expect(details.documentation).toBeDefined();
      expect(details.documentation).toContain('https://chaos-gen.dev/docs/errors');
    });

    it('should provide specific suggestion for invalid-schema error', () => {
      const error = SchemaError.invalidSchema(
        'Schema root must be an object'
      );

      const details = error.toProblemDetails();
      const formatted = ErrorFormatter.format(error);

      // Should have root object requirement in suggestion
      expect(details.suggestion).toContain('"type": "object"');
      expect(formatted).toContain('Suggestion');
    });

    it('should include HTTP status code in error details', () => {
      const error = SchemaError.jsonParseError(
        'JSON 语法错误',
        'test.json'
      );

      const details = error.toProblemDetails();

      // json-parse-error should be 400 Bad Request
      expect(details.status).toBe(400);
    });

    it('should show documentation link in plain text when colorize is false', () => {
      const error = FileError.readError('file.json', 'Permission denied');

      const formatted = ErrorFormatter.formatGenericError(error, {
        colorize: false
      });

      expect(formatted).toContain('Documentation: https://chaos-gen.dev/docs/errors/file-read-error');
      // Should not contain ANSI color codes
      expect(formatted).not.toContain('\u001b[');
    });

    it('should handle error catalog lookup for all error types', () => {
      const errorTypes = [
        {
          create: () => SchemaError.jsonParseError('test', 'test.json'),
          expectedDoc: 'json-parse-error'
        },
        {
          create: () => SchemaError.emptySchema(),
          expectedDoc: 'schema-empty'
        },
        {
          create: () => FileError.notFound('test.json'),
          expectedDoc: 'file-not-found'
        }
      ];

      errorTypes.forEach(({ create, expectedDoc }) => {
        const error = create();
        const details = error.toProblemDetails();

        expect(details.documentation).toBeDefined();
        expect(details.documentation).toContain(expectedDoc);
        expect(details.suggestion).toBeDefined();
        expect(details.suggestion.length).toBeGreaterThan(0);
      });
    });
  });
});
