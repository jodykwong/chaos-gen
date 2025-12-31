// Factory 创建逻辑测试 (Story 2.1)
// 测试 AIProviderFactory 的所有创建场景

import { describe, it, expect, beforeEach } from 'vitest';
import { AIProviderFactory } from '../../../../src/services/ai-provider/factory.js';
import { BaseAIProvider } from '../../../../src/services/ai-provider/base.js';
import { AIErrorCode } from '../../../../src/services/ai-provider/types.js';
import type { ChaosData, AIProviderOptions } from '../../../../src/services/ai-provider/types.js';
import type { Result } from '../../../../src/shared/types/index.js';

/**
 * Mock Provider 用于测试
 * 实现最小的 generateChaosData 方法以支持测试
 */
class MockProvider extends BaseAIProvider {
  async generateChaosData(schema: unknown, options?: Partial<AIProviderOptions>): Promise<Result<ChaosData, any>> {
    return { ok: true, value: [] };
  }

  protected validateApiKeyFormat(key: string): boolean {
    // DeepSeek 格式：sk- 开头 + 至少 32 字符
    return /^sk-[a-zA-Z0-9]{32,}$/.test(key);
  }
}

describe('AIProviderFactory', () => {
  beforeEach(() => {
    // 每个测试前，注册 Mock Provider
    AIProviderFactory.register('mock', MockProvider);
  });

  // ============================================================
  // Test 1: 正常创建提供商实例
  // ============================================================
  it('应该正常创建已注册的提供商实例', async () => {
    const result = await AIProviderFactory.create({
      provider: 'mock',
      apiKey: 'sk-1234567890abcdef1234567890abcdef',
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toBeInstanceOf(MockProvider);
    }
  });

  // ============================================================
  // Test 2: 提供商不存在时返回错误
  // ============================================================
  it('应该在提供商未注册时返回 PROVIDER_NOT_IMPLEMENTED 错误', async () => {
    const result = await AIProviderFactory.create({
      provider: 'nonexistent',
      apiKey: 'sk-1234567890abcdef1234567890abcdef',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.PROVIDER_NOT_IMPLEMENTED);
      expect(result.error.message).toContain('尚未实现或未注册');
    }
  });

  // ============================================================
  // Test 3: 缺失 API Key 时返回错误
  // ============================================================
  it('应该在 API Key 为空时返回 MISSING_API_KEY 错误', async () => {
    const result = await AIProviderFactory.create({
      provider: 'mock',
      apiKey: '',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.MISSING_API_KEY);
    }
  });

  // ============================================================
  // Test 4: API Key 未定义时返回错误
  // ============================================================
  it('应该在 API Key 未定义时返回 MISSING_API_KEY 错误', async () => {
    const result = await AIProviderFactory.create({
      provider: 'mock',
      apiKey: undefined,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.MISSING_API_KEY);
    }
  });

  // ============================================================
  // Test 5: API Key 格式无效时返回错误
  // ============================================================
  it('应该在 API Key 格式无效时返回 INVALID_API_KEY 错误', async () => {
    const result = await AIProviderFactory.create({
      provider: 'mock',
      apiKey: 'invalid-key-format',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.INVALID_API_KEY);
      expect(result.error.message).toContain('格式无效');
    }
  });

  // ============================================================
  // Test 6: API Key 长度不足时返回错误
  // ============================================================
  it('应该在 API Key 长度不足时返回 INVALID_API_KEY 错误', async () => {
    const result = await AIProviderFactory.create({
      provider: 'mock',
      apiKey: 'sk-tooshort',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.INVALID_API_KEY);
    }
  });

  // ============================================================
  // Test 7: 提供商名称大小写不敏感
  // ============================================================
  it('应该支持大小写不敏感的提供商名称', async () => {
    const result1 = await AIProviderFactory.create({
      provider: 'MOCK',
      apiKey: 'sk-1234567890abcdef1234567890abcdef',
    });

    const result2 = await AIProviderFactory.create({
      provider: 'Mock',
      apiKey: 'sk-1234567890abcdef1234567890abcdef',
    });

    expect(result1.ok).toBe(true);
    expect(result2.ok).toBe(true);
  });

  // ============================================================
  // Test 8: 提供商名称为空时返回错误
  // ============================================================
  it('应该在提供商名称为空时返回 INVALID_PROVIDER_NAME 错误', async () => {
    const result = await AIProviderFactory.create({
      provider: '',
      apiKey: 'sk-1234567890abcdef1234567890abcdef',
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.INVALID_PROVIDER_NAME);
    }
  });

  // ============================================================
  // Test 9: getAvailableProviders 返回已注册的提供商
  // ============================================================
  it('应该返回所有已注册的提供商列表', () => {
    const providers = AIProviderFactory.getAvailableProviders();
    expect(providers).toContain('mock');
    expect(Array.isArray(providers)).toBe(true);
  });

  // ============================================================
  // Test 10: isProviderAvailable 判断提供商是否已注册
  // ============================================================
  it('应该正确判断提供商是否已注册', () => {
    expect(AIProviderFactory.isProviderAvailable('mock')).toBe(true);
    expect(AIProviderFactory.isProviderAvailable('MOCK')).toBe(true);
    expect(AIProviderFactory.isProviderAvailable('nonexistent')).toBe(false);
  });

  // ============================================================
  // Test 11: healthCheck 成功时返回 true
  // ============================================================
  it('应该在健康检查通过时成功创建实例', async () => {
    const result = await AIProviderFactory.create({
      provider: 'mock',
      apiKey: 'sk-1234567890abcdef1234567890abcdef',
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      const healthResult = await result.value.healthCheck();
      expect(healthResult.ok).toBe(true);
      if (healthResult.ok) {
        expect(healthResult.value).toBe(true);
      }
    }
  });

  // ============================================================
  // Test 12: 多个提供商可独立存在
  // ============================================================
  it('应该支持多个不同的提供商同时注册', async () => {
    class MockProvider2 extends BaseAIProvider {
      async generateChaosData(schema: unknown): Promise<Result<ChaosData, any>> {
        return { ok: true, value: [] };
      }
    }

    AIProviderFactory.register('mock2', MockProvider2);

    const providers = AIProviderFactory.getAvailableProviders();
    expect(providers).toContain('mock');
    expect(providers).toContain('mock2');
  });
});
