/**
 * ConfigManager Tests - Story 6.1 Implementation
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFile, writeFile, mkdir } from 'fs/promises';

// Mock fs/promises before importing ConfigManager
vi.mock('fs/promises');
vi.mock('os', () => ({
  homedir: vi.fn(() => '/home/testuser')
}));

import { ConfigManager } from '../../../../src/shared/config/config-manager.js';

describe('ConfigManager', () => {
  const mockConfigFile = '/home/testuser/.chaos-generator/device.json';
  const mockConfigDir = '/home/testuser/.chaos-generator';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getConfigPath', () => {
    it('should return correct config file path', () => {
      const path = ConfigManager.getConfigPath();
      expect(path).toContain('.chaos-generator');
      expect(path).toContain('device.json');
    });
  });

  describe('getConfigDir', () => {
    it('should return correct config directory path', () => {
      const dir = ConfigManager.getConfigDir();
      expect(dir).toContain('.chaos-generator');
    });
  });

  describe('readConfig', () => {
    it('should read and parse valid config file', async () => {
      const mockConfig = {
        device: {
          id: 'test-uuid',
          createdAt: '2025-01-01T00:00:00Z',
          validUntil: '2025-02-01T00:00:00Z',
          isAnonymous: true
        }
      };

      vi.mocked(readFile).mockResolvedValueOnce(
        JSON.stringify(mockConfig) as any
      );

      const result = await ConfigManager.readConfig();
      expect(result).toEqual(mockConfig);
      expect(readFile).toHaveBeenCalled();
    });

    it('should return empty config when file does not exist', async () => {
      const error = new Error('ENOENT') as NodeJS.ErrnoException;
      error.code = 'ENOENT';
      vi.mocked(readFile).mockRejectedValueOnce(error);

      const result = await ConfigManager.readConfig();
      expect(result).toEqual({});
    });

    it('should throw error on permission denied', async () => {
      const error = new Error('EACCES') as NodeJS.ErrnoException;
      error.code = 'EACCES';
      vi.mocked(readFile).mockRejectedValueOnce(error);

      await expect(ConfigManager.readConfig()).rejects.toThrow(
        /Permission denied reading config file/
      );
    });

    it('should throw error on JSON parse failure', async () => {
      vi.mocked(readFile).mockResolvedValueOnce('invalid json' as any);

      await expect(ConfigManager.readConfig()).rejects.toThrow(
        /Failed to read config file/
      );
    });

    it('should throw error on other read errors', async () => {
      const error = new Error('Disk error') as NodeJS.ErrnoException;
      error.code = 'EIO';
      vi.mocked(readFile).mockRejectedValueOnce(error);

      await expect(ConfigManager.readConfig()).rejects.toThrow(
        /Failed to read config file/
      );
    });
  });

  describe('writeConfig', () => {
    it('should create directory and write config file', async () => {
      const mockConfig = { device: undefined };
      vi.mocked(mkdir).mockResolvedValueOnce(undefined as any);
      vi.mocked(writeFile).mockResolvedValueOnce(undefined);

      await ConfigManager.writeConfig(mockConfig);

      expect(mkdir).toHaveBeenCalled();
      expect(writeFile).toHaveBeenCalled();
    });

    it('should throw error on permission denied', async () => {
      const error = new Error('EACCES') as NodeJS.ErrnoException;
      error.code = 'EACCES';
      vi.mocked(mkdir).mockResolvedValueOnce(undefined as any);
      vi.mocked(writeFile).mockRejectedValueOnce(error);

      await expect(ConfigManager.writeConfig({})).rejects.toThrow(
        /Permission denied writing config file/
      );
    });

    it('should throw error if directory creation fails', async () => {
      const error = new Error('Disk full') as NodeJS.ErrnoException;
      error.code = 'ENOSPC';
      vi.mocked(mkdir).mockRejectedValueOnce(error);

      await expect(ConfigManager.writeConfig({})).rejects.toThrow(
        /Failed to write config file/
      );
    });
  });

  describe('exists', () => {
    it('should return true when file exists', async () => {
      vi.mocked(readFile).mockResolvedValueOnce('{}' as any);

      const result = await ConfigManager.exists();
      expect(result).toBe(true);
    });

    it('should return false when file does not exist', async () => {
      const error = new Error('ENOENT') as NodeJS.ErrnoException;
      error.code = 'ENOENT';
      vi.mocked(readFile).mockRejectedValueOnce(error);

      const result = await ConfigManager.exists();
      expect(result).toBe(false);
    });

    it('should return true on other errors (file exists but not accessible)', async () => {
      const error = new Error('EACCES') as NodeJS.ErrnoException;
      error.code = 'EACCES';
      vi.mocked(readFile).mockRejectedValueOnce(error);

      const result = await ConfigManager.exists();
      expect(result).toBe(true);
    });
  });

  describe('getDevice', () => {
    it('should get device from config', async () => {
      const mockDevice = {
        id: 'test-uuid',
        createdAt: '2025-01-01T00:00:00Z',
        validUntil: '2025-02-01T00:00:00Z',
        isAnonymous: true
      };
      const mockConfig = { device: mockDevice };

      vi.mocked(readFile).mockResolvedValueOnce(
        JSON.stringify(mockConfig) as any
      );

      const result = await ConfigManager.getDevice();
      expect(result).toEqual(mockDevice);
    });

    it('should return undefined when device not in config', async () => {
      vi.mocked(readFile).mockRejectedValueOnce(
        Object.assign(new Error(), { code: 'ENOENT' })
      );

      const result = await ConfigManager.getDevice();
      expect(result).toBeUndefined();
    });
  });

  describe('setDevice', () => {
    it('should save device to config', async () => {
      const mockDevice = {
        id: 'test-uuid',
        createdAt: '2025-01-01T00:00:00Z',
        validUntil: '2025-02-01T00:00:00Z',
        isAnonymous: true
      };

      vi.mocked(readFile).mockResolvedValueOnce('{}' as any);
      vi.mocked(mkdir).mockResolvedValueOnce(undefined as any);
      vi.mocked(writeFile).mockResolvedValueOnce(undefined);

      await ConfigManager.setDevice(mockDevice);

      expect(writeFile).toHaveBeenCalled();
      const writeCall = vi.mocked(writeFile).mock.calls[0];
      const writtenConfig = JSON.parse(writeCall[1] as string);
      expect(writtenConfig.device).toEqual(mockDevice);
    });
  });

  describe('getQuotaCache', () => {
    it('should get quota cache from config', async () => {
      const mockCache = { used: 3, lastReset: '2025-01-15' };
      const mockConfig = { quotaCache: mockCache };

      vi.mocked(readFile).mockResolvedValueOnce(
        JSON.stringify(mockConfig) as any
      );

      const result = await ConfigManager.getQuotaCache();
      expect(result).toEqual(mockCache);
    });

    it('should return undefined when quota cache not in config', async () => {
      vi.mocked(readFile).mockRejectedValueOnce(
        Object.assign(new Error(), { code: 'ENOENT' })
      );

      const result = await ConfigManager.getQuotaCache();
      expect(result).toBeUndefined();
    });
  });

  describe('setQuotaCache', () => {
    it('should save quota cache to config', async () => {
      const mockCache = { used: 3, lastReset: '2025-01-15' };

      vi.mocked(readFile).mockResolvedValueOnce('{}' as any);
      vi.mocked(mkdir).mockResolvedValueOnce(undefined as any);
      vi.mocked(writeFile).mockResolvedValueOnce(undefined);

      await ConfigManager.setQuotaCache(mockCache);

      expect(writeFile).toHaveBeenCalled();
      const writeCall = vi.mocked(writeFile).mock.calls[0];
      const writtenConfig = JSON.parse(writeCall[1] as string);
      expect(writtenConfig.quotaCache).toEqual(mockCache);
    });
  });

  describe('clear', () => {
    it('should clear config by writing empty object', async () => {
      vi.mocked(writeFile).mockResolvedValueOnce(undefined);

      await ConfigManager.clear();

      expect(writeFile).toHaveBeenCalled();
      const writeCall = vi.mocked(writeFile).mock.calls[0];
      expect(writeCall[1]).toBe('{}');
    });

    it('should not throw error if clear fails', async () => {
      vi.mocked(writeFile).mockRejectedValueOnce(new Error('Write failed'));

      await expect(ConfigManager.clear()).resolves.not.toThrow();
    });
  });
});
