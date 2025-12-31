import { describe, it, expect, beforeAll } from 'vitest';
import { exec } from 'child_process';
import { promisify } from 'util';
import { writeFile, unlink, mkdir } from 'fs/promises';
import { join } from 'path';

const execAsync = promisify(exec);

describe('CLI validate 命令集成测试', () => {
  const tmpDir = join(process.cwd(), 'tmp-test-validate');
  const cliPath = join(process.cwd(), 'dist/chaos-gen.js');

  beforeAll(async () => {
    // 确保临时目录存在
    await mkdir(tmpDir, { recursive: true });
  });

  describe('AC1: 成功读取和验证有效 Schema', () => {
    it('应该成功验证有效的 Schema 文件', async () => {
      const schemaPath = join(tmpDir, 'valid-schema.json');
      const schema = {
        type: 'object',
        properties: {
          name: { type: 'string' },
          age: { type: 'integer' }
        }
      };

      await writeFile(schemaPath, JSON.stringify(schema, null, 2));

      try {
        const { stdout, stderr } = await execAsync(
          `node "${cliPath}" validate "${schemaPath}"`
        );

        expect(stdout).toContain('✓ Schema 有效');
        expect(stdout).toContain('Draft-07');
        expect(stdout).toContain('2 个字段');
        expect(stderr).toBe('');
      } finally {
        await unlink(schemaPath).catch(() => {});
      }
    });

    it('应该成功验证包含 $schema 的文件', async () => {
      const schemaPath = join(tmpDir, 'schema-with-version.json');
      const schema = {
        $schema: 'http://json-schema.org/draft-07/schema#',
        type: 'object',
        properties: {
          email: { type: 'string', format: 'email' }
        }
      };

      await writeFile(schemaPath, JSON.stringify(schema, null, 2));

      try {
        const { stdout } = await execAsync(
          `node "${cliPath}" validate "${schemaPath}"`
        );

        expect(stdout).toContain('✓ Schema 有效');
        expect(stdout).toContain('Draft-07');
      } finally {
        await unlink(schemaPath).catch(() => {});
      }
    });

    it('应该正确显示字段数量', async () => {
      const schemaPath = join(tmpDir, 'multi-field.json');
      const schema = {
        type: 'object',
        properties: {
          field1: { type: 'string' },
          field2: { type: 'number' },
          field3: { type: 'boolean' }
        }
      };

      await writeFile(schemaPath, JSON.stringify(schema, null, 2));

      try {
        const { stdout } = await execAsync(
          `node "${cliPath}" validate "${schemaPath}"`
        );

        expect(stdout).toContain('3 个字段');
      } finally {
        await unlink(schemaPath).catch(() => {});
      }
    });
  });

  describe('AC2: 文件不存在时的错误处理', () => {
    it('应该返回错误码 1 当文件不存在', async () => {
      const nonexistentPath = join(tmpDir, 'nonexistent.json');

      try {
        await execAsync(`node "${cliPath}" validate "${nonexistentPath}"`);
        // 如果成功执行，测试应该失败
        expect.fail('应该抛出错误');
      } catch (error: any) {
        expect(error.code).toBe(1);
        // Check for file-not-found error in RFC 7807 format
        expect(error.stderr).toContain('file-not-found');
        expect(error.stderr).toContain('找不到文件');
      }
    });

    it('应该显示友好的错误信息', async () => {
      try {
        await execAsync(`node "${cliPath}" validate "does-not-exist.json"`);
        expect.fail('应该抛出错误');
      } catch (error: any) {
        expect(error.stderr).toContain('找不到文件');
        expect(error.stderr).toMatch(/does-not-exist\.json/);
      }
    });

    it('应该输出 RFC 7807 格式的错误', async () => {
      try {
        await execAsync(`node "${cliPath}" validate "missing.json"`);
        expect.fail('应该抛出错误');
      } catch (error: any) {
        // RFC 7807 格式应该包含 type, title, detail
        expect(error.stderr).toContain('type');
        expect(error.stderr).toContain('detail');
      }
    });
  });

  describe('AC3: 无效 JSON 的错误处理', () => {
    it('应该返回错误码 1 当 JSON 无效', async () => {
      const invalidPath = join(tmpDir, 'invalid.json');
      await writeFile(invalidPath, '{ "type": "object", invalid }');

      try {
        await execAsync(`node "${cliPath}" validate "${invalidPath}"`);
        expect.fail('应该抛出错误');
      } catch (error: any) {
        expect(error.code).toBe(1);
        // Should contain RFC 7807 error type for JSON parse error
        expect(error.stderr).toContain('json-parse-error');
      } finally {
        await unlink(invalidPath).catch(() => {});
      }
    });

    it('应该显示 JSON 解析错误信息', async () => {
      const invalidPath = join(tmpDir, 'bad-syntax.json');
      await writeFile(invalidPath, '{name: "missing quotes"}');

      try {
        await execAsync(`node "${cliPath}" validate "${invalidPath}"`);
        expect.fail('应该抛出错误');
      } catch (error: any) {
        expect(error.stderr).toContain('JSON 语法错误');
      } finally {
        await unlink(invalidPath).catch(() => {});
      }
    });

    it('应该处理空文件', async () => {
      const emptyPath = join(tmpDir, 'empty.json');
      await writeFile(emptyPath, '');

      try {
        await execAsync(`node "${cliPath}" validate "${emptyPath}"`);
        expect.fail('应该抛出错误');
      } catch (error: any) {
        expect(error.code).toBe(1);
        expect(error.stderr).toContain('空');
      } finally {
        await unlink(emptyPath).catch(() => {});
      }
    });

    it('应该处理包含多余逗号的 JSON', async () => {
      const trailingCommaPath = join(tmpDir, 'trailing-comma.json');
      await writeFile(trailingCommaPath, '{"type": "object",}');

      try {
        await execAsync(`node "${cliPath}" validate "${trailingCommaPath}"`);
        expect.fail('应该抛出错误');
      } catch (error: any) {
        expect(error.code).toBe(1);
      } finally {
        await unlink(trailingCommaPath).catch(() => {});
      }
    });
  });

  describe('扩展功能测试', () => {
    it('应该识别不同的 Schema 版本（MVP：Draft-07最佳支持）', async () => {
      const draft07Path = join(tmpDir, 'draft-07.json');
      const schema = {
        $schema: 'http://json-schema.org/draft-07/schema#',
        type: 'object',
        properties: {
          name: { type: 'string' }
        }
      };

      await writeFile(draft07Path, JSON.stringify(schema));

      try {
        const { stdout } = await execAsync(
          `node "${cliPath}" validate "${draft07Path}"`
        );

        expect(stdout).toContain('Draft-07');
      } finally {
        await unlink(draft07Path).catch(() => {});
      }
    });

    it('应该处理包含嵌套对象的 Schema', async () => {
      const nestedPath = join(tmpDir, 'nested.json');
      const schema = {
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
      };

      await writeFile(nestedPath, JSON.stringify(schema));

      try {
        const { stdout } = await execAsync(
          `node "${cliPath}" validate "${nestedPath}"`
        );

        expect(stdout).toContain('✓ Schema 有效');
      } finally {
        await unlink(nestedPath).catch(() => {});
      }
    });

    it('应该处理包含中文的路径', async () => {
      const chinesePath = join(tmpDir, '测试-schema.json');
      const schema = {
        type: 'object',
        properties: {
          名称: { type: 'string' }
        }
      };

      await writeFile(chinesePath, JSON.stringify(schema));

      try {
        const { stdout } = await execAsync(
          `node "${cliPath}" validate "${chinesePath}"`
        );

        expect(stdout).toContain('✓ Schema 有效');
      } finally {
        await unlink(chinesePath).catch(() => {});
      }
    });
  });

  describe('Fixture 文件测试', () => {
    it('应该验证 simple-user.json fixture', async () => {
      const fixturePath = join(
        process.cwd(),
        'tests/fixtures/schemas/valid/simple-user.json'
      );

      const { stdout } = await execAsync(
        `node "${cliPath}" validate "${fixturePath}"`
      );

      expect(stdout).toContain('✓ Schema 有效');
      expect(stdout).toContain('3 个字段');
    });

    it('应该验证 nested-address.json fixture', async () => {
      const fixturePath = join(
        process.cwd(),
        'tests/fixtures/schemas/valid/nested-address.json'
      );

      const { stdout } = await execAsync(
        `node "${cliPath}" validate "${fixturePath}"`
      );

      expect(stdout).toContain('✓ Schema 有效');
    });

    it('应该拒绝 invalid-json.txt fixture', async () => {
      const fixturePath = join(
        process.cwd(),
        'tests/fixtures/schemas/invalid/invalid-json.txt'
      );

      try {
        await execAsync(`node "${cliPath}" validate "${fixturePath}"`);
        expect.fail('应该抛出错误');
      } catch (error: any) {
        expect(error.code).toBe(1);
        expect(error.stderr).toContain('JSON 语法错误');
      }
    });

    it('应该拒绝 empty-file.json fixture', async () => {
      const fixturePath = join(
        process.cwd(),
        'tests/fixtures/schemas/invalid/empty-file.json'
      );

      try {
        await execAsync(`node "${cliPath}" validate "${fixturePath}"`);
        expect.fail('应该抛出错误');
      } catch (error: any) {
        expect(error.code).toBe(1);
      }
    });
  });
});
