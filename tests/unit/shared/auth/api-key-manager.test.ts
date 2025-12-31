/**
 * API Key Manager Tests - Story 6.2
 * Tests for priority-based API key loading from CLI, environment, and config file
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ApiKeyManager } from '../../../../src/shared/auth/api-key-manager.js';
import { ConfigManager } from '../../../../src/shared/config/config-manager.js';

// Mock ConfigManager
vi.mock('../../../../src/shared/config/config-manager.js', () => ({
  ConfigManager: {
    readConfig: vi.fn(),
    writeConfig: vi.fn()
  }
}));

describe('ApiKeyManager', () => {
  const mockConsoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

  beforeEach(() => {
    // Clear environment variables
    delete process.env.CHAOS_API_KEY;
    vi.clearAllMocks();
    mockConsoleError.mockClear();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('loadApiKey', () => {
    it('should load from CLI flag with highest priority', async () => {
      const cliKey = 'ck_cli_flag_key_123456789abcdefgh';

      const result = await ApiKeyManager.loadApiKey(cliKey);

      expect(result).toBeDefined();
      expect(result?.key).toBe(cliKey);
      expect(result?.source).toBe('cli');
    });

    it('should prefer CLI key over environment variable', async () => {
      process.env.CHAOS_API_KEY = 'ck_env_variable_key_123456789abcdef';
      const cliKey = 'ck_cli_flag_key_123456789abcdefgh';

      const result = await ApiKeyManager.loadApiKey(cliKey);

      expect(result?.key).toBe(cliKey);
      expect(result?.source).toBe('cli');
    });

    it('should prefer CLI key over config file', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValue({
        apiKey: 'ck_config_file_key_123456789abcdef'
      } as any);

      const cliKey = 'ck_cli_flag_key_123456789abcdefgh';
      const result = await ApiKeyManager.loadApiKey(cliKey);

      expect(result?.key).toBe(cliKey);
      expect(result?.source).toBe('cli');
    });

    it('should load from environment variable when no CLI key', async () => {
      process.env.CHAOS_API_KEY = 'ck_env_variable_key_123456789abcdef';

      const result = await ApiKeyManager.loadApiKey();

      expect(result).toBeDefined();
      expect(result?.key).toBe('ck_env_variable_key_123456789abcdef');
      expect(result?.source).toBe('env');
    });

    it('should prefer environment variable over config file', async () => {
      process.env.CHAOS_API_KEY = 'ck_env_variable_key_123456789abcdef';
      vi.mocked(ConfigManager.readConfig).mockResolvedValue({
        apiKey: 'ck_config_file_key_123456789abcdef'
      } as any);

      const result = await ApiKeyManager.loadApiKey();

      expect(result?.key).toBe('ck_env_variable_key_123456789abcdef');
      expect(result?.source).toBe('env');
    });

    it('should load from config file when no CLI or env key', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValue({
        apiKey: 'ck_config_file_key_123456789abcdef'
      } as any);

      const result = await ApiKeyManager.loadApiKey();

      expect(result).toBeDefined();
      expect(result?.key).toBe('ck_config_file_key_123456789abcdef');
      expect(result?.source).toBe('file');
    });

    it('should return null when no API key found', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValue({} as any);

      const result = await ApiKeyManager.loadApiKey();

      expect(result).toBeNull();
    });

    it('should trim whitespace from CLI key', async () => {
      const cliKey = '  ck_cli_flag_key_123456789abcdefgh  ';

      const result = await ApiKeyManager.loadApiKey(cliKey);

      expect(result?.key).toBe('ck_cli_flag_key_123456789abcdefgh');
    });

    it('should trim whitespace from environment variable', async () => {
      process.env.CHAOS_API_KEY = '  ck_env_variable_key_123456789abcdef  ';

      const result = await ApiKeyManager.loadApiKey();

      expect(result?.key).toBe('ck_env_variable_key_123456789abcdef');
    });

    it('should ignore empty string CLI key', async () => {
      process.env.CHAOS_API_KEY = 'ck_env_variable_key_123456789abcdef';
      const emptyCliKey = '   ';

      const result = await ApiKeyManager.loadApiKey(emptyCliKey);

      expect(result?.key).toBe('ck_env_variable_key_123456789abcdef');
      expect(result?.source).toBe('env');
    });

    it('should display warning when CLI key is provided', async () => {
      const cliKey = 'ck_cli_flag_key_123456789abcdefgh';

      await ApiKeyManager.loadApiKey(cliKey);

      expect(mockConsoleError).toHaveBeenCalled();
      const calls = mockConsoleError.mock.calls;
      const hasWarning = calls.some(call =>
        typeof call[0] === 'string' && call[0].includes('⚠')
      );
      expect(hasWarning).toBe(true);
    });

    it('should not display warning for environment variable', async () => {
      process.env.CHAOS_API_KEY = 'ck_env_variable_key_123456789abcdef';
      mockConsoleError.mockClear();

      await ApiKeyManager.loadApiKey();

      // Should not be called (or at least not with the warning)
      expect(mockConsoleError).not.toHaveBeenCalled();
    });

    it('should not display warning when config file is used', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValue({
        apiKey: 'ck_config_file_key_123456789abcdef'
      } as any);
      mockConsoleError.mockClear();

      await ApiKeyManager.loadApiKey();

      expect(mockConsoleError).not.toHaveBeenCalled();
    });
  });

  describe('getFromEnv', () => {
    it('should return API key from CHAOS_API_KEY environment variable', () => {
      process.env.CHAOS_API_KEY = 'ck_env_key_12345678901234567890abc';

      const key = ApiKeyManager.getFromEnv();

      expect(key).toBe('ck_env_key_12345678901234567890abc');
    });

    it('should trim whitespace from environment variable', () => {
      process.env.CHAOS_API_KEY = '  ck_env_key_12345678901234567890abc  ';

      const key = ApiKeyManager.getFromEnv();

      expect(key).toBe('ck_env_key_12345678901234567890abc');
    });

    it('should return null when CHAOS_API_KEY is not set', () => {
      delete process.env.CHAOS_API_KEY;

      const key = ApiKeyManager.getFromEnv();

      expect(key).toBeNull();
    });

    it('should return null when CHAOS_API_KEY is empty string', () => {
      process.env.CHAOS_API_KEY = '';

      const key = ApiKeyManager.getFromEnv();

      expect(key).toBeNull();
    });

    it('should return null when CHAOS_API_KEY is only whitespace', () => {
      process.env.CHAOS_API_KEY = '   \n\t  ';

      const key = ApiKeyManager.getFromEnv();

      expect(key).toBeNull();
    });
  });

  describe('getFromConfig', () => {
    it('should return API key from config file', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValue({
        apiKey: 'ck_config_key_1234567890123456789'
      } as any);

      const key = await ApiKeyManager.getFromConfig();

      expect(key).toBe('ck_config_key_1234567890123456789');
    });

    it('should trim whitespace from config API key', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValue({
        apiKey: '  ck_config_key_1234567890123456789  '
      } as any);

      const key = await ApiKeyManager.getFromConfig();

      expect(key).toBe('ck_config_key_1234567890123456789');
    });

    it('should return null when apiKey is not in config', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValue({} as any);

      const key = await ApiKeyManager.getFromConfig();

      expect(key).toBeNull();
    });

    it('should return null when apiKey is empty string', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValue({
        apiKey: ''
      } as any);

      const key = await ApiKeyManager.getFromConfig();

      expect(key).toBeNull();
    });

    it('should return null when apiKey is only whitespace', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValue({
        apiKey: '   \n\t  '
      } as any);

      const key = await ApiKeyManager.getFromConfig();

      expect(key).toBeNull();
    });

    it('should return null when config read fails', async () => {
      vi.mocked(ConfigManager.readConfig).mockRejectedValue(
        new Error('Config read failed')
      );

      const key = await ApiKeyManager.getFromConfig();

      expect(key).toBeNull();
    });
  });

  describe('saveToConfig', () => {
    it('should save API key to config file', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValue({
        apiKey: undefined
      } as any);

      const keyToSave = 'ck_new_key_12345678901234567890abc';
      await ApiKeyManager.saveToConfig(keyToSave);

      expect(ConfigManager.writeConfig).toHaveBeenCalledWith(
        expect.objectContaining({
          apiKey: keyToSave
        })
      );
    });

    it('should trim whitespace when saving', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValue({
        apiKey: undefined
      } as any);

      const keyToSave = '  ck_new_key_12345678901234567890abc  ';
      await ApiKeyManager.saveToConfig(keyToSave);

      expect(ConfigManager.writeConfig).toHaveBeenCalledWith(
        expect.objectContaining({
          apiKey: 'ck_new_key_12345678901234567890abc'
        })
      );
    });

    it('should update existing API key in config', async () => {
      const existingConfig = {
        apiKey: 'ck_old_key_12345678901234567890abc',
        other: 'data'
      };
      vi.mocked(ConfigManager.readConfig).mockResolvedValue(existingConfig as any);

      const newKey = 'ck_new_key_12345678901234567890abc';
      await ApiKeyManager.saveToConfig(newKey);

      expect(ConfigManager.writeConfig).toHaveBeenCalledWith({
        ...existingConfig,
        apiKey: newKey
      });
    });

    it('should throw error when config write fails', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValue({
        apiKey: undefined
      } as any);
      vi.mocked(ConfigManager.writeConfig).mockRejectedValue(
        new Error('Write failed')
      );

      const keyToSave = 'ck_new_key_12345678901234567890abc';

      await expect(ApiKeyManager.saveToConfig(keyToSave)).rejects.toThrow(
        'Failed to save API key to config file'
      );
    });
  });

  describe('getEnvVarName', () => {
    it('should return correct environment variable name', () => {
      const envVarName = ApiKeyManager.getEnvVarName();

      expect(envVarName).toBe('CHAOS_API_KEY');
    });
  });

  describe('displayCliKeyWarning', () => {
    it('should display warning message', () => {
      mockConsoleError.mockClear();

      ApiKeyManager.displayCliKeyWarning();

      expect(mockConsoleError).toHaveBeenCalled();
      const calls = mockConsoleError.mock.calls.flat();
      const warningText = calls.join(' ');

      expect(warningText).toContain('⚠');
      expect(warningText).toContain('API Key');
      expect(warningText).toContain('命令行参数');
      expect(warningText).toContain('CHAOS_API_KEY');
    });
  });
});
