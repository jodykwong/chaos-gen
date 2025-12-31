// ConfigLoader 配置加载测试 (Story 2.1)
// 测试从环境变量和配置文件加载配置的所有场景

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import path from 'path';
import fs from 'fs';
import fsPromises from 'fs/promises';
import os from 'os';
import { ConfigLoader } from '../../../../src/services/ai-provider/config-loader.js';
import { AIErrorCode } from '../../../../src/services/ai-provider/types.js';

describe('ConfigLoader', () => {
  let testConfigDir: string;

  beforeEach(() => {
    // 为每个测试创建临时测试目录
    testConfigDir = path.join(os.tmpdir(), `chaos-gen-test-${Date.now()}-${Math.random()}`);

    // 清除相关环境变量
    delete process.env.DEEPSEEK_API_KEY;
    delete process.env.OPENAI_API_KEY;
  });

  afterEach(async () => {
    // 清理临时文件
    if (fs.existsSync(testConfigDir)) {
      await fsPromises.rm(testConfigDir, { recursive: true, force: true });
    }

    // 清除测试中设置的环境变量
    delete process.env.DEEPSEEK_API_KEY;
  });

  // ============================================================
  // Test 1: 从环境变量读取配置
  // ============================================================
  it('应该从 DEEPSEEK_API_KEY 环境变量读取 API Key', async () => {
    const testKey = 'sk-1234567890abcdef1234567890abcdef';
    process.env.DEEPSEEK_API_KEY = testKey;

    const result = await ConfigLoader.loadConfig('deepseek');

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.apiKey).toBe(testKey);
      expect(result.value.provider).toBe('deepseek');
    }
  });

  // ============================================================
  // Test 2: 从配置文件读取配置
  // ============================================================
  it('应该从配置文件读取 API Key', async () => {
    const configPath = path.join(testConfigDir, 'config.json');
    const testKey = 'sk-1234567890abcdef1234567890abcdef';

    await fsPromises.mkdir(testConfigDir, { recursive: true });
    await fsPromises.writeFile(
      configPath,
      JSON.stringify({
        deepseek: { apiKey: testKey },
      })
    );

    const result = await ConfigLoader.loadConfig('deepseek', configPath);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.apiKey).toBe(testKey);
    }
  });

  // ============================================================
  // Test 3: 环境变量优先于配置文件
  // ============================================================
  it('应该优先使用环境变量而忽略配置文件', async () => {
    const envKey = 'sk-env11111111111111111111111111111';  // sk- + 32 字符 = 35 字符
    const fileKey = 'sk-file2222222222222222222222222222';  // sk- + 32 字符 = 35 字符

    process.env.DEEPSEEK_API_KEY = envKey;

    const configPath = path.join(testConfigDir, 'config.json');
    await fsPromises.mkdir(testConfigDir, { recursive: true });
    await fsPromises.writeFile(
      configPath,
      JSON.stringify({
        deepseek: { apiKey: fileKey },
      })
    );

    const result = await ConfigLoader.loadConfig('deepseek', configPath);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.apiKey).toBe(envKey);
      expect(result.value.apiKey).not.toBe(fileKey);
    }
  });

  // ============================================================
  // Test 4: 两者都缺失时返回错误
  // ============================================================
  it('应该在环境变量和配置文件都缺失时返回 MISSING_API_KEY 错误', async () => {
    const result = await ConfigLoader.loadConfig(
      'deepseek',
      path.join(testConfigDir, 'nonexistent.json')
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.MISSING_API_KEY);
    }
  });

  // ============================================================
  // Test 5: 密钥格式验证 - 有效格式
  // ============================================================
  it('应该接受格式正确的 DeepSeek API Key', async () => {
    const validKey = 'sk-1234567890abcdef1234567890abcdef';
    process.env.DEEPSEEK_API_KEY = validKey;

    const result = await ConfigLoader.loadConfig('deepseek');

    expect(result.ok).toBe(true);
  });

  // ============================================================
  // Test 6: 密钥格式验证 - 无效前缀
  // ============================================================
  it('应该在 API Key 不以 sk- 开头时返回 INVALID_API_KEY 错误', async () => {
    process.env.DEEPSEEK_API_KEY = 'invalid-1234567890abcdef1234567890abcdef';

    const result = await ConfigLoader.loadConfig('deepseek');

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.INVALID_API_KEY);
    }
  });

  // ============================================================
  // Test 7: 密钥格式验证 - 太短
  // ============================================================
  it('应该在 API Key 长度不足时返回 INVALID_API_KEY 错误', async () => {
    process.env.DEEPSEEK_API_KEY = 'sk-short';

    const result = await ConfigLoader.loadConfig('deepseek');

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.INVALID_API_KEY);
    }
  });

  // ============================================================
  // Test 8: 环境变量中的空格被修剪
  // ============================================================
  it('应该修剪环境变量中的空格', async () => {
    const keyWithSpaces = '  sk-1234567890abcdef1234567890abcdef  ';
    const expectedKey = 'sk-1234567890abcdef1234567890abcdef';
    process.env.DEEPSEEK_API_KEY = keyWithSpaces;

    const result = await ConfigLoader.loadConfig('deepseek');

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.apiKey).toBe(expectedKey);
    }
  });

  // ============================================================
  // Test 9: 配置文件格式错误时回退到错误处理
  // ============================================================
  it('应该在配置文件 JSON 格式错误时返回 MISSING_API_KEY', async () => {
    const configPath = path.join(testConfigDir, 'config.json');
    await fsPromises.mkdir(testConfigDir, { recursive: true });
    await fsPromises.writeFile(configPath, 'invalid json {');

    const result = await ConfigLoader.loadConfig('deepseek', configPath);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.MISSING_API_KEY);
    }
  });

  // ============================================================
  // Test 10: 配置文件中提供商不存在时
  // ============================================================
  it('应该在配置文件中找不到该提供商时返回 MISSING_API_KEY', async () => {
    const configPath = path.join(testConfigDir, 'config.json');
    await fsPromises.mkdir(testConfigDir, { recursive: true });
    await fsPromises.writeFile(
      configPath,
      JSON.stringify({
        openai: { apiKey: 'sk-...' },
      })
    );

    const result = await ConfigLoader.loadConfig('deepseek', configPath);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.MISSING_API_KEY);
    }
  });

  // ============================================================
  // Test 11: 配置文件中密钥为空时
  // ============================================================
  it('应该在配置文件中密钥为空时返回 MISSING_API_KEY', async () => {
    const configPath = path.join(testConfigDir, 'config.json');
    await fsPromises.mkdir(testConfigDir, { recursive: true });
    await fsPromises.writeFile(
      configPath,
      JSON.stringify({
        deepseek: { apiKey: '' },
      })
    );

    const result = await ConfigLoader.loadConfig('deepseek', configPath);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.MISSING_API_KEY);
    }
  });

  // ============================================================
  // Test 12: 不同提供商的独立配置
  // ============================================================
  it('应该为不同提供商加载不同的 API Key', async () => {
    const deepseekKey = 'sk-deepseek111111111111111111111111';  // sk- + 32 字符
    const openaiKey = 'sk-openai2222222222222222222222222222';  // sk- + 32 字符

    process.env.DEEPSEEK_API_KEY = deepseekKey;
    process.env.OPENAI_API_KEY = openaiKey;

    const result1 = await ConfigLoader.loadConfig('deepseek');
    const result2 = await ConfigLoader.loadConfig('openai');

    expect(result1.ok).toBe(true);
    expect(result2.ok).toBe(true);

    if (result1.ok && result2.ok) {
      expect(result1.value.apiKey).toBe(deepseekKey);
      expect(result2.value.apiKey).toBe(openaiKey);
      expect(result1.value.apiKey).not.toBe(result2.value.apiKey);
    }
  });
});
