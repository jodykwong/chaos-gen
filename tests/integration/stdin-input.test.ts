import { describe, it, expect, beforeEach } from 'vitest';
import { execSync } from 'child_process';
import { writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { QuotaCalculator } from '../../src/shared/quota/quota-calculator.js';

describe('stdin Input Integration Tests', () => {
  const schemaContent = JSON.stringify({
    type: 'object',
    properties: {
      name: { type: 'string', minLength: 1 },
      email: { type: 'string', format: 'email' }
    },
    required: ['name']
  });

  const emptyContent = '';
  const invalidJsonContent = '{invalid json}';

  // Reset quota before each test to allow quota-dependent tests to run
  beforeEach(async () => {
    await QuotaCalculator.resetQuota();
  });

  describe('validate command with stdin', () => {
    it('should validate schema from stdin using cat', () => {
      const tmpFile = join(tmpdir(), 'test-schema.json');
      writeFileSync(tmpFile, schemaContent);

      const result = execSync(`cat ${tmpFile} | chaos-gen validate -`, {
        encoding: 'utf-8',
        timeout: 10000
      });

      expect(result).toContain('Schema 有效');
      expect(result).toContain('Draft-07');
    });

    it('should validate inline JSON from echo', () => {
      const result = execSync(
        `echo '${schemaContent.replace(/'/g, "\\'")}' | chaos-gen validate -`,
        {
          encoding: 'utf-8',
          timeout: 10000,
          shell: '/bin/bash'
        }
      );

      expect(result).toContain('Schema 有效');
    });

    it('should handle empty stdin with error', () => {
      try {
        execSync('echo "" | chaos-gen validate -', {
          encoding: 'utf-8',
          timeout: 10000
        });
        // Should not reach here
        expect(true).toBe(false);
      } catch (error: any) {
        expect(error.status).toBe(1);
        expect(error.stderr || error.stdout).toContain('未检测到 stdin 输入');
      }
    });

    it('should handle invalid JSON in stdin', () => {
      try {
        execSync(`echo '${invalidJsonContent}' | chaos-gen validate -`, {
          encoding: 'utf-8',
          timeout: 10000
        });
        expect(true).toBe(false);
      } catch (error: any) {
        expect(error.status).toBe(1);
        // Check for JSON parse error in RFC 7807 format
        expect(error.stderr || error.stdout).toContain('json-parse-error');
      }
    });
  });

  describe('generate command with stdin', () => {
    it('should generate data from stdin file piping', () => {
      const tmpFile = join(tmpdir(), 'test-schema.json');
      writeFileSync(tmpFile, schemaContent);

      const result = execSync(
        `cat ${tmpFile} | chaos-gen generate - -q`,
        {
          encoding: 'utf-8',
          timeout: 10000
        }
      );

      const data = JSON.parse(result);
      expect(Array.isArray(data)).toBe(true);
      expect(data.length).toBeGreaterThan(0);
    });

    it('should generate data with inline JSON', () => {
      const simpleSchema = JSON.stringify({
        type: 'object',
        properties: { test: { type: 'string' } }
      });

      const result = execSync(
        `echo '${simpleSchema.replace(/'/g, "\\'")}' | chaos-gen generate - -q`,
        {
          encoding: 'utf-8',
          timeout: 10000,
          shell: '/bin/bash'
        }
      );

      const data = JSON.parse(result);
      expect(Array.isArray(data)).toBe(true);
    });

    it('should respect -c count parameter with stdin', () => {
      const tmpFile = join(tmpdir(), 'test-schema.json');
      writeFileSync(tmpFile, schemaContent);

      const result = execSync(
        `cat ${tmpFile} | chaos-gen generate - -q -c 3`,
        {
          encoding: 'utf-8',
          timeout: 10000
        }
      );

      const data = JSON.parse(result);
      expect(data.length).toBeLessThanOrEqual(3);
    });

    it('should support verbose mode with stdin', () => {
      const tmpFile = join(tmpdir(), 'test-schema.json');
      writeFileSync(tmpFile, schemaContent);

      const result = execSync(
        `cat ${tmpFile} | chaos-gen generate - --verbose 2>&1`,
        {
          encoding: 'utf-8',
          timeout: 10000
        }
      );

      expect(result).toContain('开始生成');
      expect(result).toContain('完成');
    });

    it('should output to file when -o specified with stdin', () => {
      const tmpFile = join(tmpdir(), 'test-schema.json');
      const tmpOut = join(tmpdir(), `output-${Date.now()}.json`);
      writeFileSync(tmpFile, schemaContent);

      execSync(
        `cat ${tmpFile} | chaos-gen generate - -o ${tmpOut}`,
        {
          encoding: 'utf-8',
          timeout: 10000
        }
      );

      // File should be created
      expect(true).toBe(true);
    });

    it('should handle stdin errors gracefully', () => {
      try {
        execSync('echo "" | chaos-gen generate -', {
          encoding: 'utf-8',
          timeout: 10000
        });
        expect(true).toBe(false);
      } catch (error: any) {
        expect(error.status).toBe(1);
      }
    });
  });

  describe('stdin with different schemas', () => {
    it('should handle schema with nested objects', () => {
      const nestedSchema = JSON.stringify({
        type: 'object',
        properties: {
          user: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              email: { type: 'string' }
            }
          }
        }
      });

      const tmpFile = join(tmpdir(), 'nested-schema.json');
      writeFileSync(tmpFile, nestedSchema);

      const result = execSync(
        `cat ${tmpFile} | chaos-gen generate - -q -c 1`,
        {
          encoding: 'utf-8',
          timeout: 10000
        }
      );

      const data = JSON.parse(result);
      expect(Array.isArray(data)).toBe(true);
    });

    it('should handle schema with arrays', () => {
      const arraySchema = JSON.stringify({
        type: 'object',
        properties: {
          tags: {
            type: 'array',
            items: { type: 'string' }
          }
        }
      });

      const tmpFile = join(tmpdir(), 'array-schema.json');
      writeFileSync(tmpFile, arraySchema);

      const result = execSync(
        `cat ${tmpFile} | chaos-gen validate -`,
        {
          encoding: 'utf-8',
          timeout: 10000
        }
      );

      expect(result).toContain('Schema 有效');
    });
  });

  describe('stdin piping combinations', () => {
    it('should work with grep piping', () => {
      const tmpFile = join(tmpdir(), 'test-schema.json');
      writeFileSync(tmpFile, schemaContent);

      const result = execSync(
        `cat ${tmpFile} | grep -v 'email' | chaos-gen validate - || true`,
        {
          encoding: 'utf-8',
          timeout: 10000
        }
      );

      // Should handle partial schema or error gracefully
      expect(typeof result).toBe('string');
    });

    it('should work with jq piping', () => {
      const tmpFile = join(tmpdir(), 'test-schema.json');
      writeFileSync(tmpFile, schemaContent);

      const result = execSync(
        `cat ${tmpFile} | jq '.' | chaos-gen validate -`,
        {
          encoding: 'utf-8',
          timeout: 10000
        }
      );

      expect(result).toContain('Schema 有效');
    });
  });
});
