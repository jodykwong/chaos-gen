// DeepSeekProvider 测试 (Story 2.2)
// 测试 DeepSeek API 调用、重试机制、错误处理、数据验证

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { DeepSeekProvider } from '../../../../src/services/ai-provider/deepseek-provider.js';
import { AIErrorCode } from '../../../../src/services/ai-provider/types.js';

// Mock fetch 全局函数
global.fetch = vi.fn();

describe('DeepSeekProvider', () => {
  const validApiKey = 'sk-1234567890abcdef1234567890abcdef';
  const mockPrompt =
    '生成 10 条灾难数据，返回 JSON 数组 [{value: "...", type: "injection"}, ...]';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // ============================================================
  // Test 1: 成功场景 - 正常调用 DeepSeek API 并返回有效数据
  // ============================================================
  it('应该正常调用 DeepSeek API 并返回有效的灾难数据', async () => {
    const mockChaosData = [
      { value: "'; DROP TABLE users; --", type: 'injection' },
      { value: '9999', type: 'boundary' },
      { value: 'invalid@email', type: 'format' },
    ];

    const mockResponse: any = {
      ok: true,
      json: async () => ({
        id: 'chatcmpl-123',
        object: 'chat.completion',
        created: 1234567890,
        model: 'deepseek-chat',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: JSON.stringify(mockChaosData),
            },
            finish_reason: 'stop',
          },
        ],
        usage: {
          prompt_tokens: 100,
          completion_tokens: 50,
          total_tokens: 150,
        },
      }),
    };

    (global.fetch as any).mockResolvedValueOnce(mockResponse);

    const provider = new DeepSeekProvider('deepseek', validApiKey);
    const result = await provider.generateChaosData({}, { prompt: mockPrompt });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toHaveLength(3);
      expect(result.value[0].type).toBe('injection');
      expect(result.value[1].value).toBe('9999');
    }

    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('api.deepseek.com/v1/chat/completions'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: expect.stringContaining('Bearer sk-'),
        }),
      })
    );
  });

  // ============================================================
  // Test 2: 缺少 Prompt 参数时返回错误
  // ============================================================
  it('应该在没有 Prompt 时返回 API_CALL_FAILED 错误', async () => {
    const provider = new DeepSeekProvider('deepseek', validApiKey);
    const result = await provider.generateChaosData({}, {});

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.API_CALL_FAILED);
      expect(result.error.message).toContain('Prompt');
    }
  });

  // ============================================================
  // Test 3: 重试场景 1 - 超时后重试成功
  // ============================================================
  it('应该在超时时重试，最终成功', async () => {
    const mockChaosData = [{ value: 'test', type: 'boundary' }];

    // 第 1 次：模拟超时
    (global.fetch as any).mockRejectedValueOnce(
      new Error('The operation timed out')
    );

    // 第 2 次：成功
    const mockResponse: any = {
      ok: true,
      json: async () => ({
        id: 'chatcmpl-456',
        object: 'chat.completion',
        created: 1234567890,
        model: 'deepseek-chat',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: JSON.stringify(mockChaosData),
            },
            finish_reason: 'stop',
          },
        ],
        usage: {
          prompt_tokens: 100,
          completion_tokens: 50,
          total_tokens: 150,
        },
      }),
    };

    (global.fetch as any).mockResolvedValueOnce(mockResponse);

    const provider = new DeepSeekProvider('deepseek', validApiKey);
    const result = await provider.generateChaosData({}, { prompt: mockPrompt });

    expect(result.ok).toBe(true);
    // 应该被调用 2 次（1 次失败 + 1 次成功）
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  // ============================================================
  // Test 4: 重试场景 2 - 5xx 错误重试成功
  // ============================================================
  it('应该在 503 Service Unavailable 时重试并最终成功', async () => {
    const mockChaosData = [{ value: 'retry', type: 'boundary' }];

    // 第 1 次：503 错误
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      status: 503,
      json: async () => ({ error: { message: '服务不可用' } }),
    });

    // 第 2 次：成功
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 'chatcmpl-789',
        object: 'chat.completion',
        created: 1234567890,
        model: 'deepseek-chat',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: JSON.stringify(mockChaosData),
            },
            finish_reason: 'stop',
          },
        ],
        usage: {
          prompt_tokens: 100,
          completion_tokens: 50,
          total_tokens: 150,
        },
      }),
    });

    const provider = new DeepSeekProvider('deepseek', validApiKey);
    const result = await provider.generateChaosData({}, { prompt: mockPrompt });

    expect(result.ok).toBe(true);
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  // ============================================================
  // Test 5: 重试场景 3 - 所有重试都失败
  // ============================================================
  it('应该在 3 次重试都失败后返回错误', async () => {
    // 所有 3 次重试都失败（503 错误）
    (global.fetch as any).mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({ error: { message: '服务不可用' } }),
    });

    const provider = new DeepSeekProvider('deepseek', validApiKey);
    const result = await provider.generateChaosData({}, { prompt: mockPrompt });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.API_CALL_FAILED);
    }

    // 应该被调用 3 次（MAX_RETRIES）
    expect(global.fetch).toHaveBeenCalledTimes(3);
  });

  // ============================================================
  // Test 6: 不重试场景 1 - 401 Unauthorized（无效密钥）
  // ============================================================
  it('应该在 401 Unauthorized 时不重试，返回 INVALID_API_KEY', async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ error: { message: 'Unauthorized' } }),
    });

    const provider = new DeepSeekProvider('deepseek', validApiKey);
    const result = await provider.generateChaosData({}, { prompt: mockPrompt });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.INVALID_API_KEY);
    }

    // 应该只被调用 1 次（不重试）
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  // ============================================================
  // Test 7: 不重试场景 2 - 400 Bad Request
  // ============================================================
  it('应该在 400 Bad Request 时不重试，返回 API_CALL_FAILED', async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      status: 400,
      json: async () => ({ error: { message: '请求格式错误' } }),
    });

    const provider = new DeepSeekProvider('deepseek', validApiKey);
    const result = await provider.generateChaosData({}, { prompt: mockPrompt });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.API_CALL_FAILED);
    }

    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  // ============================================================
  // Test 8: 错误映射 1 - 429 Rate Limited（应该重试）
  // ============================================================
  it('应该在 429 Too Many Requests 时映射到 API_RATE_LIMITED 并重试', async () => {
    const mockChaosData = [{ value: 'rate_limited', type: 'boundary' }];

    // 第 1 次：429 错误
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      status: 429,
      json: async () => ({ error: { message: '超过速率限制' } }),
    });

    // 第 2 次：成功
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 'chatcmpl-429',
        object: 'chat.completion',
        created: 1234567890,
        model: 'deepseek-chat',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: JSON.stringify(mockChaosData),
            },
            finish_reason: 'stop',
          },
        ],
        usage: {
          prompt_tokens: 100,
          completion_tokens: 50,
          total_tokens: 150,
        },
      }),
    });

    const provider = new DeepSeekProvider('deepseek', validApiKey);
    const result = await provider.generateChaosData({}, { prompt: mockPrompt });

    expect(result.ok).toBe(true);
    // 应该重试
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  // ============================================================
  // Test 9: 错误映射 2 - 502 Bad Gateway（应该重试）
  // ============================================================
  it('应该在 502 Bad Gateway 时重试', async () => {
    const mockChaosData = [{ value: 'gateway', type: 'boundary' }];

    // 502 错误重试 1 次，第 2 次成功
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      status: 502,
      json: async () => ({ error: { message: 'Bad Gateway' } }),
    });

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 'chatcmpl-502',
        object: 'chat.completion',
        created: 1234567890,
        model: 'deepseek-chat',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: JSON.stringify(mockChaosData),
            },
            finish_reason: 'stop',
          },
        ],
        usage: {
          prompt_tokens: 100,
          completion_tokens: 50,
          total_tokens: 150,
        },
      }),
    });

    const provider = new DeepSeekProvider('deepseek', validApiKey);
    const result = await provider.generateChaosData({}, { prompt: mockPrompt });

    expect(result.ok).toBe(true);
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  // ============================================================
  // Test 10: 响应验证 1 - 无效 JSON 格式
  // ============================================================
  it('应该在 API 返回无效 JSON 时返回错误', async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 'chatcmpl-invalid',
        object: 'chat.completion',
        created: 1234567890,
        model: 'deepseek-chat',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: 'invalid json {',
            },
            finish_reason: 'stop',
          },
        ],
        usage: {
          prompt_tokens: 100,
          completion_tokens: 50,
          total_tokens: 150,
        },
      }),
    });

    const provider = new DeepSeekProvider('deepseek', validApiKey);
    const result = await provider.generateChaosData({}, { prompt: mockPrompt });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.API_CALL_FAILED);
      expect(result.error.message).toContain('无法解析');
    }
  });

  // ============================================================
  // Test 11: 响应验证 2 - 返回非数组格式
  // ============================================================
  it('应该在 API 返回非数组格式时返回错误', async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 'chatcmpl-obj',
        object: 'chat.completion',
        created: 1234567890,
        model: 'deepseek-chat',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: JSON.stringify({ value: 'test', type: 'boundary' }), // 对象而不是数组
            },
            finish_reason: 'stop',
          },
        ],
        usage: {
          prompt_tokens: 100,
          completion_tokens: 50,
          total_tokens: 150,
        },
      }),
    });

    const provider = new DeepSeekProvider('deepseek', validApiKey);
    const result = await provider.generateChaosData({}, { prompt: mockPrompt });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.API_CALL_FAILED);
      expect(result.error.message).toContain('期望数组');
    }
  });

  // ============================================================
  // Test 12: 响应验证 3 - 无效的 ChaosDataItem 结构
  // ============================================================
  it('应该在数组元素结构无效时返回错误', async () => {
    const invalidData = [
      { value: 'test', type: 'boundary' }, // 有效
      { value: 'missing_type' }, // 缺少 type 字段
    ];

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 'chatcmpl-invalid-item',
        object: 'chat.completion',
        created: 1234567890,
        model: 'deepseek-chat',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: JSON.stringify(invalidData),
            },
            finish_reason: 'stop',
          },
        ],
        usage: {
          prompt_tokens: 100,
          completion_tokens: 50,
          total_tokens: 150,
        },
      }),
    });

    const provider = new DeepSeekProvider('deepseek', validApiKey);
    const result = await provider.generateChaosData({}, { prompt: mockPrompt });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.API_CALL_FAILED);
      expect(result.error.message).toContain('ChaosDataItem');
    }
  });

  // ============================================================
  // Test 13: 响应验证 4 - 空响应（无 choices）
  // ============================================================
  it('应该在 API 返回空 choices 时返回错误', async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        id: 'chatcmpl-empty',
        object: 'chat.completion',
        created: 1234567890,
        model: 'deepseek-chat',
        choices: [], // 空数组
        usage: {
          prompt_tokens: 100,
          completion_tokens: 0,
          total_tokens: 100,
        },
      }),
    });

    const provider = new DeepSeekProvider('deepseek', validApiKey);
    const result = await provider.generateChaosData({}, { prompt: mockPrompt });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.API_CALL_FAILED);
      expect(result.error.message).toContain('空响应');
    }
  });

  // ============================================================
  // Test 14: API Key 格式验证
  // ============================================================
  it('应该验证 API Key 格式 (sk- + 32 字符)', async () => {
    const invalidKeyProvider = new DeepSeekProvider('deepseek', 'invalid-key');

    // 由于 API Key 验证发生在 factory 的 healthCheck 中，这里我们测试从 generateChaosData 抛出错误的情况
    // 通过检查工厂的创建流程来验证格式
    const result = await invalidKeyProvider.healthCheck();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe(AIErrorCode.INVALID_API_KEY);
    }
  });
});
