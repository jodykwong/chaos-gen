// ConfigLoader - AI Provider 配置加载器 (Story 2.1)
// 从环境变量和配置文件加载 API 密钥

import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import type { AIError, LoadedConfig } from './types.js';
import { AIErrorCode } from './types.js';
import { Err, Ok } from '../../shared/types/index.js';
import type { Result } from '../../shared/types/index.js';

/**
 * 配置加载器
 * 支持从两个来源加载 API 密钥：
 * 1. 环境变量（优先级高）：DEEPSEEK_API_KEY, OPENAI_API_KEY 等
 * 2. 配置文件（优先级低）：~/.chaos-gen/config.json
 *
 * 优先级：环境变量 > 配置文件
 * 这样既支持 CI/CD（环境变量），也支持本地开发（配置文件）
 */
export class ConfigLoader {
  /**
   * 将提供商名称转换为环境变量名
   * 例：deepseek -> DEEPSEEK_API_KEY
   *
   * @param provider 提供商名称
   * @returns 环境变量名
   */
  private static getEnvKeyName(provider: string): string {
    return `${provider.toUpperCase()}_API_KEY`;
  }

  /**
   * 获取配置文件路径
   * 默认位置：~/.chaos-gen/config.json
   * 遵循 Unix 约定，密钥数据存储在用户主目录
   *
   * @param customPath 自定义路径（可选，用于测试）
   * @returns 配置文件完整路径
   */
  private static getConfigFilePath(customPath?: string): string {
    if (customPath) {
      return customPath;
    }
    const home = os.homedir();
    return path.join(home, '.chaos-gen', 'config.json');
  }

  /**
   * 从环境变量加载配置
   *
   * @param provider 提供商名称
   * @returns 如果环境变量存在则返回 {provider, apiKey}，否则 null
   */
  private static loadFromEnv(provider: string): LoadedConfig | null {
    const envKey = this.getEnvKeyName(provider);
    const apiKey = process.env[envKey];

    if (apiKey && apiKey.trim() !== '') {
      return {
        provider,
        apiKey: apiKey.trim(),
      };
    }

    return null;
  }

  /**
   * 从配置文件加载配置
   * 配置文件格式：
   * ```json
   * {
   *   "deepseek": { "apiKey": "sk-..." },
   *   "openai": { "apiKey": "sk-proj-..." }
   * }
   * ```
   *
   * @param provider 提供商名称
   * @param configPath 配置文件路径
   * @returns 如果配置文件存在且包含对应密钥则返回，否则 null
   */
  private static async loadFromFile(provider: string, configPath: string): Promise<LoadedConfig | null> {
    try {
      const content = await fs.readFile(configPath, 'utf-8');
      const config = JSON.parse(content);

      // 查找提供商配置
      const providerConfig = config[provider.toLowerCase()];
      if (providerConfig && providerConfig.apiKey && providerConfig.apiKey.trim() !== '') {
        return {
          provider,
          apiKey: providerConfig.apiKey.trim(),
        };
      }

      return null;
    } catch (error) {
      // 文件不存在或格式错误 - 这不是致命错误，返回 null
      return null;
    }
  }

  /**
   * 验证 DeepSeek API 密钥格式
   * DeepSeek 密钥格式：sk- 开头 + 至少 32 字符（总长 ≥ 35）
   * 示例：sk-1234567890abcdef1234567890abcdef
   *
   * @param apiKey API 密钥
   * @returns 格式是否有效
   */
  private static validateDeepSeekFormat(apiKey: string): boolean {
    // sk- 开头 + 至少 32 字符 = 总长 >= 35
    const pattern = /^sk-[a-zA-Z0-9]{32,}$/;
    return pattern.test(apiKey);
  }

  /**
   * 加载指定提供商的配置
   * 优先级：环境变量 > 配置文件
   *
   * 工作流程：
   * 1. 尝试从环境变量加载
   * 2. 如果存在，验证格式并返回
   * 3. 否则，尝试从配置文件加载
   * 4. 都不存在时返回 MISSING_API_KEY 错误
   * 5. 格式无效时返回 INVALID_API_KEY 错误
   *
   * @param provider 提供商名称（deepseek, openai 等）
   * @param configFilePath 配置文件路径（可选，默认 ~/.chaos-gen/config.json）
   * @returns 加载结果或错误
   *
   * @example
   * ```typescript
   * const result = await ConfigLoader.loadConfig('deepseek');
   * if (result.ok) {
   *   console.log('API Key:', result.value.apiKey);
   * } else {
   *   console.error('加载失败:', result.error.message);
   * }
   * ```
   */
  static async loadConfig(
    provider: string,
    configFilePath?: string
  ): Promise<Result<LoadedConfig, AIError>> {
    try {
      // 1. 尝试从环境变量加载（优先级高）
      const envConfig = this.loadFromEnv(provider);
      if (envConfig) {
        // 验证格式
        const isValid = this.validateDeepSeekFormat(envConfig.apiKey);
        if (!isValid) {
          const error: AIError = {
            code: AIErrorCode.INVALID_API_KEY,
            message: `${provider} API Key 格式无效（期望: sk- 开头 + 32字符）`,
            details: {
              provider,
              source: 'environment variable',
              envKey: this.getEnvKeyName(provider),
            },
          };
          return Err(error);
        }
        return Ok(envConfig);
      }

      // 2. 尝试从配置文件加载（优先级低）
      const configPath = this.getConfigFilePath(configFilePath);
      const fileConfig = await this.loadFromFile(provider, configPath);
      if (fileConfig) {
        // 验证格式
        const isValid = this.validateDeepSeekFormat(fileConfig.apiKey);
        if (!isValid) {
          const error: AIError = {
            code: AIErrorCode.INVALID_API_KEY,
            message: `${provider} API Key 格式无效（期望: sk- 开头 + 32字符）`,
            details: {
              provider,
              source: 'config file',
              configPath,
            },
          };
          return Err(error);
        }
        return Ok(fileConfig);
      }

      // 3. 两个来源都没有找到密钥
      const error: AIError = {
        code: AIErrorCode.MISSING_API_KEY,
        message: `${provider} API Key 未找到`,
        details: {
          provider,
          sources: [
            `环境变量: ${this.getEnvKeyName(provider)}`,
            `配置文件: ${this.getConfigFilePath(configFilePath)}`,
          ],
          howToFix: `
设置环境变量：export ${this.getEnvKeyName(provider)}="sk-..."
或编辑配置文件：~/.chaos-gen/config.json
{
  "${provider.toLowerCase()}": { "apiKey": "sk-..." }
}
          `.trim(),
        },
      };
      return Err(error);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      const AIError: AIError = {
        code: AIErrorCode.UNKNOWN,
        message: `加载 ${provider} 配置时出错: ${errorMessage}`,
      };
      return Err(AIError);
    }
  }
}
