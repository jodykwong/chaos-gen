/**
 * API Key Manager - Load API key from CLI, environment, or config file
 * Story 6.2 Implementation
 */

import chalk from 'chalk';
import type { ApiKeyConfig } from './api-key-types.js';
import { ConfigManager } from '../config/config-manager.js';

/**
 * API Key manager with priority-based loading
 * Priority: CLI (1) > Environment Variable (2) > Config File (3)
 */
export class ApiKeyManager {
  /**
   * Environment variable name for API key
   */
  private static readonly ENV_VAR_NAME = 'CHAOS_API_KEY';

  /**
   * Load API key from all sources with priority order
   *
   * Priority:
   * 1. CLI flag (highest priority) - passed as parameter
   * 2. Environment variable CHAOS_API_KEY
   * 3. Config file ~/.chaos-generator/device.json
   *
   * @param cliKey - API key from CLI --api-key flag
   * @returns ApiKeyConfig if found, null if not found
   */
  static async loadApiKey(cliKey?: string): Promise<ApiKeyConfig | null> {
    // Priority 1: CLI flag (highest priority)
    if (cliKey && cliKey.trim().length > 0) {
      this.displayCliKeyWarning();
      return {
        key: cliKey.trim(),
        source: 'cli'
      };
    }

    // Priority 2: Environment variable
    const envKey = this.getFromEnv();
    if (envKey) {
      return {
        key: envKey,
        source: 'env'
      };
    }

    // Priority 3: Config file
    const fileKey = await this.getFromConfig();
    if (fileKey) {
      return {
        key: fileKey,
        source: 'file'
      };
    }

    // No API key found
    return null;
  }

  /**
   * Get API key from environment variable
   * Returns null if not set or empty
   */
  static getFromEnv(): string | null {
    const apiKey = process.env[this.ENV_VAR_NAME];

    if (!apiKey || apiKey.trim().length === 0) {
      return null;
    }

    return apiKey.trim();
  }

  /**
   * Get API key from config file
   * Uses ConfigManager to read ~/.chaos-generator/device.json
   *
   * @returns API key string if found, null if not found
   */
  static async getFromConfig(): Promise<string | null> {
    try {
      const config = await ConfigManager.readConfig();

      if (!config.apiKey || config.apiKey.trim().length === 0) {
        return null;
      }

      return config.apiKey.trim();
    } catch (error) {
      // If config read fails, return null (API key is optional)
      return null;
    }
  }

  /**
   * Save API key to config file
   * Stores in ~/.chaos-generator/device.json
   *
   * @param key - API key to save
   * @throws Error if config write fails
   */
  static async saveToConfig(key: string): Promise<void> {
    try {
      const config = await ConfigManager.readConfig();
      config.apiKey = key.trim();
      await ConfigManager.writeConfig(config);
    } catch (error) {
      throw new Error(
        `Failed to save API key to config file: ${(error as Error).message}`
      );
    }
  }

  /**
   * Display security warning when API key is provided via CLI
   * CLI is not recommended for production use
   */
  static displayCliKeyWarning(): void {
    console.error('');
    console.error(
      chalk.yellow(
        '⚠  警告: API Key 通过命令行参数传递并不安全\n' +
          '请改用环境变量来保护您的凭证：\n' +
          '  export CHAOS_API_KEY=your_api_key\n' +
          '  chaos-gen generate <schema.json>'
      )
    );
    console.error('');
  }

  /**
   * Get environment variable name for documentation
   */
  static getEnvVarName(): string {
    return this.ENV_VAR_NAME;
  }
}
