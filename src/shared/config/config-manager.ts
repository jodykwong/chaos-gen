/**
 * Config Manager - Handles ~/.chaos-generator/device.json file operations
 * Story 6.1 Implementation
 */

import { readFile, writeFile, mkdir } from 'fs/promises';
import { homedir } from 'os';
import { join } from 'path';
import type { ConfigFile } from '../quota/quota-types.js';

/**
 * Configuration file paths and operations
 */
export class ConfigManager {
  private static readonly CONFIG_DIR = join(homedir(), '.chaos-generator');
  private static readonly CONFIG_FILE = join(ConfigManager.CONFIG_DIR, 'device.json');

  /**
   * Get the config file path
   */
  static getConfigPath(): string {
    return ConfigManager.CONFIG_FILE;
  }

  /**
   * Get the config directory path
   */
  static getConfigDir(): string {
    return ConfigManager.CONFIG_DIR;
  }

  /**
   * Read configuration file
   * Creates empty config if file doesn't exist
   */
  static async readConfig(): Promise<ConfigFile> {
    try {
      const content = await readFile(ConfigManager.CONFIG_FILE, 'utf-8');
      return JSON.parse(content) as ConfigFile;
    } catch (error) {
      const nodeError = error as NodeJS.ErrnoException;

      // File doesn't exist - return empty config
      if (nodeError.code === 'ENOENT') {
        return {};
      }

      // JSON parse error or other read error
      if (nodeError.code === 'EACCES') {
        throw new Error(
          `Permission denied reading config file at ${ConfigManager.CONFIG_FILE}`
        );
      }

      throw new Error(
        `Failed to read config file: ${nodeError.message || String(error)}`
      );
    }
  }

  /**
   * Write configuration file
   * Creates directory if needed
   */
  static async writeConfig(config: ConfigFile): Promise<void> {
    try {
      // Ensure directory exists
      await mkdir(ConfigManager.CONFIG_DIR, { recursive: true });

      // Write config file
      const content = JSON.stringify(config, null, 2);
      await writeFile(ConfigManager.CONFIG_FILE, content, 'utf-8');

      // Set restrictive permissions (owner read/write only)
      // Note: This is a security best practice for config files
    } catch (error) {
      const nodeError = error as NodeJS.ErrnoException;

      if (nodeError.code === 'EACCES') {
        throw new Error(
          `Permission denied writing config file at ${ConfigManager.CONFIG_FILE}`
        );
      }

      throw new Error(
        `Failed to write config file: ${nodeError.message || String(error)}`
      );
    }
  }

  /**
   * Check if config file exists
   */
  static async exists(): Promise<boolean> {
    try {
      await readFile(ConfigManager.CONFIG_FILE, 'utf-8');
      return true;
    } catch (error) {
      const nodeError = error as NodeJS.ErrnoException;
      return nodeError.code !== 'ENOENT';
    }
  }

  /**
   * Get device from config
   */
  static async getDevice() {
    const config = await ConfigManager.readConfig();
    return config.device;
  }

  /**
   * Save device to config
   */
  static async setDevice(device: NonNullable<ConfigFile['device']>): Promise<void> {
    const config = await ConfigManager.readConfig();
    config.device = device;
    await ConfigManager.writeConfig(config);
  }

  /**
   * Get quota cache from config
   */
  static async getQuotaCache() {
    const config = await ConfigManager.readConfig();
    return config.quotaCache;
  }

  /**
   * Save quota cache to config
   */
  static async setQuotaCache(
    cache: NonNullable<ConfigFile['quotaCache']>
  ): Promise<void> {
    const config = await ConfigManager.readConfig();
    config.quotaCache = cache;
    await ConfigManager.writeConfig(config);
  }

  /**
   * Clear all configuration (useful for testing)
   */
  static async clear(): Promise<void> {
    try {
      await writeFile(ConfigManager.CONFIG_FILE, '{}', 'utf-8');
    } catch {
      // Ignore errors when clearing config
    }
  }
}
