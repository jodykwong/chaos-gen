/**
 * DeviceManager Tests - Story 6.1 Implementation
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { DeviceManager } from '../../../../src/shared/config/device-manager.js';
import { ConfigManager } from '../../../../src/shared/config/config-manager.js';

vi.mock('../../../../src/shared/config/config-manager.js');

describe('DeviceManager', () => {
  const mockNow = new Date('2025-01-15T12:00:00Z');

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(mockNow);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('createNewDevice', () => {
    it('should create new device with UUID and 30-day validity', () => {
      const device = DeviceManager.createNewDevice();

      expect(device.id).toBeDefined();
      expect(device.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      );
      expect(device.createdAt).toBe('2025-01-15T12:00:00.000Z');
      expect(device.isAnonymous).toBe(true);

      const validUntilTime = new Date(device.validUntil).getTime();
      const expectedTime = new Date('2025-02-14T12:00:00Z').getTime();
      expect(Math.abs(validUntilTime - expectedTime)).toBeLessThan(1000);
    });

    it('should create different UUIDs on multiple calls', () => {
      const device1 = DeviceManager.createNewDevice();
      const device2 = DeviceManager.createNewDevice();

      expect(device1.id).not.toBe(device2.id);
    });

    it('should have isAnonymous set to true', () => {
      const device = DeviceManager.createNewDevice();
      expect(device.isAnonymous).toBe(true);
    });
  });

  describe('isDeviceValid', () => {
    it('should return true for device not yet expired', () => {
      const device = {
        id: 'test-uuid',
        createdAt: '2025-01-01T00:00:00Z',
        validUntil: '2025-02-15T00:00:00Z',
        isAnonymous: true
      };

      const isValid = DeviceManager.isDeviceValid(device);
      expect(isValid).toBe(true);
    });

    it('should return false for expired device', () => {
      const device = {
        id: 'test-uuid',
        createdAt: '2024-12-01T00:00:00Z',
        validUntil: '2025-01-01T00:00:00Z',
        isAnonymous: true
      };

      const isValid = DeviceManager.isDeviceValid(device);
      expect(isValid).toBe(false);
    });

    it('should return false for device without validUntil', () => {
      const device = {
        id: 'test-uuid',
        createdAt: '2025-01-01T00:00:00Z',
        validUntil: undefined as any,
        isAnonymous: true
      };

      const isValid = DeviceManager.isDeviceValid(device);
      expect(isValid).toBe(false);
    });

    it('should return false for invalid date string', () => {
      const device = {
        id: 'test-uuid',
        createdAt: '2025-01-01T00:00:00Z',
        validUntil: 'invalid-date',
        isAnonymous: true
      };

      const isValid = DeviceManager.isDeviceValid(device);
      expect(isValid).toBe(false);
    });

    it('should handle boundary case where device expires exactly now', () => {
      const device = {
        id: 'test-uuid',
        createdAt: '2025-01-01T00:00:00Z',
        validUntil: mockNow.toISOString(),
        isAnonymous: true
      };

      const isValid = DeviceManager.isDeviceValid(device);
      expect(isValid).toBe(false);
    });

    it('should handle device valid one second in future', () => {
      const futureDate = new Date(mockNow.getTime() + 1000).toISOString();
      const device = {
        id: 'test-uuid',
        createdAt: '2025-01-01T00:00:00Z',
        validUntil: futureDate,
        isAnonymous: true
      };

      const isValid = DeviceManager.isDeviceValid(device);
      expect(isValid).toBe(true);
    });
  });

  describe('getOrCreateDevice', () => {
    it('should return existing device if valid', async () => {
      const mockDevice = {
        id: 'existing-uuid',
        createdAt: '2025-01-01T00:00:00Z',
        validUntil: '2025-02-15T00:00:00Z',
        isAnonymous: true
      };

      vi.mocked(ConfigManager.getDevice).mockResolvedValueOnce(mockDevice);

      const result = await DeviceManager.getOrCreateDevice();
      expect(result).toEqual(mockDevice);
      expect(ConfigManager.getDevice).toHaveBeenCalled();
    });

    it('should create new device if none exists', async () => {
      vi.mocked(ConfigManager.getDevice).mockResolvedValueOnce(undefined);
      vi.mocked(ConfigManager.setDevice).mockResolvedValueOnce(undefined);

      const result = await DeviceManager.getOrCreateDevice();

      expect(result.id).toBeDefined();
      expect(result.isAnonymous).toBe(true);
      expect(ConfigManager.setDevice).toHaveBeenCalledWith(result);
    });

    it('should create new device if existing one is expired', async () => {
      const expiredDevice = {
        id: 'old-uuid',
        createdAt: '2024-12-01T00:00:00Z',
        validUntil: '2025-01-01T00:00:00Z',
        isAnonymous: true
      };

      vi.mocked(ConfigManager.getDevice).mockResolvedValueOnce(expiredDevice);
      vi.mocked(ConfigManager.setDevice).mockResolvedValueOnce(undefined);

      const result = await DeviceManager.getOrCreateDevice();

      expect(result.id).not.toBe(expiredDevice.id);
      expect(ConfigManager.setDevice).toHaveBeenCalled();
    });
  });

  describe('getDeviceId', () => {
    it('should return existing device ID', async () => {
      const mockDevice = {
        id: 'existing-uuid',
        createdAt: '2025-01-01T00:00:00Z',
        validUntil: '2025-02-15T00:00:00Z',
        isAnonymous: true
      };

      vi.mocked(ConfigManager.getDevice).mockResolvedValueOnce(mockDevice);

      const result = await DeviceManager.getDeviceId();
      expect(result).toBe('existing-uuid');
    });

    it('should create and return new device ID if none exists', async () => {
      vi.mocked(ConfigManager.getDevice).mockResolvedValueOnce(undefined);
      vi.mocked(ConfigManager.setDevice).mockResolvedValueOnce(undefined);

      const result = await DeviceManager.getDeviceId();

      expect(result).toBeDefined();
      expect(result).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      );
    });
  });

  describe('getDeviceWithIsNew', () => {
    it('should return existing device with isNew=false', async () => {
      const mockDevice = {
        id: 'existing-uuid',
        createdAt: '2025-01-01T00:00:00Z',
        validUntil: '2025-02-15T00:00:00Z',
        isAnonymous: true
      };

      // getDeviceWithIsNew calls getDevice() twice
      vi.mocked(ConfigManager.getDevice)
        .mockResolvedValueOnce(mockDevice)
        .mockResolvedValueOnce(mockDevice);

      const result = await DeviceManager.getDeviceWithIsNew();

      expect(result.device).toEqual(mockDevice);
      expect(result.isNew).toBe(false);
    });

    it('should return new device with isNew=true when none exists', async () => {
      vi.mocked(ConfigManager.getDevice).mockResolvedValueOnce(undefined);
      vi.mocked(ConfigManager.setDevice).mockResolvedValueOnce(undefined);

      const result = await DeviceManager.getDeviceWithIsNew();

      expect(result.device.id).toBeDefined();
      expect(result.isNew).toBe(true);
    });

    it('should return new device with isNew=true when existing is expired', async () => {
      const expiredDevice = {
        id: 'old-uuid',
        createdAt: '2024-12-01T00:00:00Z',
        validUntil: '2025-01-01T00:00:00Z',
        isAnonymous: true
      };

      vi.mocked(ConfigManager.getDevice).mockResolvedValueOnce(expiredDevice);
      vi.mocked(ConfigManager.setDevice).mockResolvedValueOnce(undefined);

      const result = await DeviceManager.getDeviceWithIsNew();

      expect(result.device.id).not.toBe('old-uuid');
      expect(result.isNew).toBe(true);
    });
  });

  describe('getDeviceStatus', () => {
    it('should return status for valid device with days remaining', async () => {
      const mockDevice = {
        id: 'test-uuid',
        createdAt: '2025-01-01T00:00:00Z',
        validUntil: '2025-02-14T12:00:00Z',
        isAnonymous: true
      };

      vi.mocked(ConfigManager.getDevice).mockResolvedValueOnce(mockDevice);

      const result = await DeviceManager.getDeviceStatus();

      expect(result.deviceId).toBe('test-uuid');
      expect(result.isValid).toBe(true);
      expect(result.daysRemaining).toBe(30);
      expect(result.expiresAt).toBe('2025-02-14T12:00:00Z');
    });

    it('should return status for expired device with 0 days remaining', async () => {
      const expiredDevice = {
        id: 'test-uuid',
        createdAt: '2024-12-01T00:00:00Z',
        validUntil: '2025-01-01T00:00:00Z',
        isAnonymous: true
      };

      // getDeviceStatus calls getOrCreateDevice which calls getDevice once
      // Since device is expired, it will create a new one
      vi.mocked(ConfigManager.getDevice).mockResolvedValueOnce(expiredDevice);
      vi.mocked(ConfigManager.setDevice).mockResolvedValueOnce(undefined);

      const result = await DeviceManager.getDeviceStatus();

      // Since the device was expired, a new one was created
      expect(result.deviceId).not.toBe('test-uuid');
      expect(result.isValid).toBe(true); // New device is valid
      expect(result.daysRemaining).toBe(30); // New device has 30 days
    });

    it('should round up days remaining (1 hour left = 1 day)', async () => {
      const almostExpired = new Date(
        mockNow.getTime() + 60 * 60 * 1000
      ).toISOString();
      const mockDevice = {
        id: 'test-uuid',
        createdAt: '2025-01-01T00:00:00Z',
        validUntil: almostExpired,
        isAnonymous: true
      };

      vi.mocked(ConfigManager.getDevice).mockResolvedValueOnce(mockDevice);

      const result = await DeviceManager.getDeviceStatus();

      expect(result.daysRemaining).toBeGreaterThan(0);
    });

    it('should create device if none exists', async () => {
      vi.mocked(ConfigManager.getDevice).mockResolvedValueOnce(undefined);
      vi.mocked(ConfigManager.setDevice).mockResolvedValueOnce(undefined);

      const result = await DeviceManager.getDeviceStatus();

      expect(result.deviceId).toBeDefined();
      expect(result.isValid).toBe(true);
    });
  });
});
