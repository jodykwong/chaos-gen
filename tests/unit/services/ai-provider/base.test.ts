// BaseAIProvider 基类测试 (Story 2.1)
// 测试基类提供的通用功能：healthCheck、错误处理、日志脱敏等

import { describe, it, expect } from 'vitest';
import { BaseAIProvider } from '../../../../src/services/ai-provider/base.js';
import { AIErrorCode } from '../../../../src/services/ai-provider/types.js';
import type { ChaosData, AIProviderOptions } from '../../../../src/services/ai-provider/types.js';
import type { Result } from '../../../../src/shared/types/index.js';

/**
 * 测试用的具体 Provider 实现
 * 用于验证 BaseAIProvider 的功能
 */
class TestProvider extends BaseAIProvider {
  async generateChaosData(schema: unknown, options?: Partial<AIProviderOptions>): Promise<Result<ChaosData, any>> {
    // 简单的测试实现
    return { ok: true, value: [] };
  }

  protected validateApiKeyFormat(key: string): boolean {
    // DeepSeek 格式验证：sk- 开头 + 至少 32 字符
    return /^sk-[a-zA-Z0-9]{32,}$/.test(key);
  }
}

describe('BaseAIProvider', () => {
  // ============================================================
  // Test 1: healthCheck 成功场景
  // ============================================================
  it('应该在 API Key 有效时 healthCheck 返回 true', async () => {
    const provider = new TestProvider('test', 'sk-1234567890abcdef1234567890abcdef');
    const result = await provider.healthCheck();

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toBe(true);
    }
  });

  // ============================================================
  // Test 2: healthCheck 失败 - 密钥为空
  // ============================================================
  it('应该在 API Key 为空时 healthCheck 返回 MISSING_API_KEY 错误', async () => {
    const provider = new TestProvider('test', '');
    const result = await provider.healthCheck();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.MISSING_API_KEY);
    }
  });

  // ============================================================
  // Test 3: healthCheck 失败 - 密钥格式无效
  // ============================================================
  it('应该在 API Key 格式无效时 healthCheck 返回 INVALID_API_KEY 错误', async () => {
    const provider = new TestProvider('test', 'invalid-key-format');
    const result = await provider.healthCheck();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.INVALID_API_KEY);
    }
  });

  // ============================================================
  // Test 4: 日志脱敏 - 完整密钥显示格式
  // ============================================================
  it('应该正确脱敏 API 密钥显示', () => {
    const provider = new TestProvider('test', 'sk-1234567890abcdef1234567890abcdef');
    // 使用 any 访问 protected 方法用于测试
    const masked = (provider as any).maskApiKey('sk-1234567890abcdef1234567890abcdef');

    // 应该显示格式：sk-12...bcdef（首 5 字符 + ... + 末 5 字符）
    // sk-1234567890abcdef1234567890abcdef 的最后 5 字符是 bcdef
    expect(masked).toBe('sk-12...bcdef');
    expect(masked).not.toContain('3456');
    expect(masked).not.toContain('abcde');
  });

  // ============================================================
  // Test 5: 日志脱敏 - 短密钥
  // ============================================================
  it('应该对短密钥返回 ****', () => {
    const provider = new TestProvider('test', 'sk-short');
    const masked = (provider as any).maskApiKey('sk-short');

    expect(masked).toBe('****');
  });

  // ============================================================
  // Test 6: createError 创建正确的错误对象
  // ============================================================
  it('应该创建标准化的 AIError 对象', () => {
    const provider = new TestProvider('test', 'sk-test');
    const error = (provider as any).createError(
      AIErrorCode.MISSING_API_KEY,
      '测试错误信息',
      { foo: 'bar', nested: { baz: 'qux' } }
    );

    expect(error.code).toBe(AIErrorCode.MISSING_API_KEY);
    expect(error.message).toBe('测试错误信息');
    expect(error.details).toEqual({ foo: 'bar', nested: { baz: 'qux' } });
  });

  // ============================================================
  // Test 7: createError 可以不提供 details
  // ============================================================
  it('应该在不提供 details 时创建不含 details 的错误', () => {
    const provider = new TestProvider('test', 'sk-test');
    const error = (provider as any).createError(AIErrorCode.API_TIMEOUT, '超时了');

    expect(error.code).toBe(AIErrorCode.API_TIMEOUT);
    expect(error.message).toBe('超时了');
    expect(error.details).toBeUndefined();
  });

  // ============================================================
  // Test 8: validateApiKeyFormat 的子类覆盖
  // ============================================================
  it('应该允许子类覆盖 validateApiKeyFormat 方法', async () => {
    // TestProvider 覆盖了 validateApiKeyFormat，使用 sk- 格式验证
    const validProvider = new TestProvider('test', 'sk-' + 'a'.repeat(32));
    const invalidProvider = new TestProvider('test', 'invalid-key');

    const result1 = await validProvider.healthCheck();
    const result2 = await invalidProvider.healthCheck();

    expect(result1.ok).toBe(true);
    expect(result2.ok).toBe(false);
  });

  // ============================================================
  // Test 9: healthCheck 错误处理 - 捕获异常
  // ============================================================
  it('应该捕获并返回 healthCheck 过程中的异常', async () => {
    // 创建一个会在 validateApiKeyFormat 中抛出异常的 Provider
    class ErrorThrowingProvider extends BaseAIProvider {
      async generateChaosData(): Promise<Result<ChaosData, any>> {
        return { ok: true, value: [] };
      }

      protected validateApiKeyFormat(key: string): boolean {
        throw new Error('意外的验证错误');
      }
    }

    const provider = new ErrorThrowingProvider('test', 'sk-test');
    const result = await provider.healthCheck();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.UNKNOWN);
      expect(result.error.message).toContain('healthCheck 执行失败');
      expect(result.error.message).toContain('意外的验证错误');
    }
  });

  // ============================================================
  // Test 10: healthCheck 脱敏错误信息中的密钥
  // ============================================================
  it('应该在错误信息中脱敏 API 密钥', async () => {
    const provider = new TestProvider('test', 'invalid-key-very-long-to-not-be-masked-to-****');
    const result = await provider.healthCheck();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.message).not.toContain('invalid-key-very-long');
      expect(result.error.message).toContain('...');
    }
  });

  // ============================================================
  // Test 11: Provider 属性初始化
  // ============================================================
  it('应该正确初始化 provider 和 apiKey 属性', () => {
    const provider = new TestProvider('deepseek', 'sk-test-key-1234567890abcdef1234567890');

    // 验证私有属性（通过 healthCheck 或其他方法间接验证）
    expect((provider as any).provider).toBe('deepseek');
    expect((provider as any).apiKey).toBe('sk-test-key-1234567890abcdef1234567890');
  });

  // ============================================================
  // Test 12: 多个 Provider 实例独立
  // ============================================================
  it('多个 Provider 实例应该独立管理各自的状态', async () => {
    const provider1 = new TestProvider('test1', 'sk-1234567890abcdef1234567890abcdef');
    const provider2 = new TestProvider('test2', 'invalid-key');

    const result1 = await provider1.healthCheck();
    const result2 = await provider2.healthCheck();

    expect(result1.ok).toBe(true);
    expect(result2.ok).toBe(false);
  });
});
