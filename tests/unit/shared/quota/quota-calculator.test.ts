/**
 * QuotaCalculator Tests - Story 6.1 Implementation
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { QuotaCalculator } from '../../../../src/shared/quota/quota-calculator.js';
import { ConfigManager } from '../../../../src/shared/config/config-manager.js';

vi.mock('../../../../src/shared/config/config-manager.js');

describe('QuotaCalculator', () => {
  const mockToday = '2025-01-15';
  const mockTomorrow = '2025-01-16';

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2025-01-15T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('getFreeQuotaStatus', () => {
    it('should return empty free quota status when no cache exists', async () => {
      vi.mocked(ConfigManager.getQuotaCache).mockResolvedValueOnce(undefined);

      const status = await QuotaCalculator.getFreeQuotaStatus();

      expect(status.tier).toBe('free');
      expect(status.used).toBe(0);
      expect(status.total).toBe(5);
      expect(status.remaining).toBe(5);
      expect(status.isExhausted).toBe(false);
      expect(status.percentUsed).toBe(0);
      expect(status.warningLevel).toBe('none');
      expect(status.resetDate).toBe(mockTomorrow);
    });

    it('should return quota status from cache if today', async () => {
      const mockCache = { used: 3, lastReset: mockToday };
      vi.mocked(ConfigManager.getQuotaCache).mockResolvedValueOnce(mockCache);

      const status = await QuotaCalculator.getFreeQuotaStatus();

      expect(status.used).toBe(3);
      expect(status.remaining).toBe(2);
      expect(status.percentUsed).toBe(60);
      expect(status.isExhausted).toBe(false);
    });

    it('should reset quota if cache is from previous day', async () => {
      const mockCache = { used: 5, lastReset: '2025-01-14' };
      vi.mocked(ConfigManager.getQuotaCache).mockResolvedValueOnce(mockCache);

      const status = await QuotaCalculator.getFreeQuotaStatus();

      expect(status.used).toBe(0);
      expect(status.remaining).toBe(5);
      expect(status.isExhausted).toBe(false);
    });

    it('should mark quota as exhausted when used equals total', async () => {
      const mockCache = { used: 5, lastReset: mockToday };
      vi.mocked(ConfigManager.getQuotaCache).mockResolvedValueOnce(mockCache);

      const status = await QuotaCalculator.getFreeQuotaStatus();

      expect(status.isExhausted).toBe(true);
      expect(status.remaining).toBe(0);
      expect(status.percentUsed).toBe(100);
      expect(status.warningLevel).toBe('critical');
    });

    it('should set warning level to critical at 80% usage', async () => {
      const mockCache = { used: 4, lastReset: mockToday };
      vi.mocked(ConfigManager.getQuotaCache).mockResolvedValueOnce(mockCache);

      const status = await QuotaCalculator.getFreeQuotaStatus();

      expect(status.percentUsed).toBe(80);
      expect(status.warningLevel).toBe('critical');
    });

    it('should set warning level to low at 20% usage', async () => {
      const mockCache = { used: 1, lastReset: mockToday };
      vi.mocked(ConfigManager.getQuotaCache).mockResolvedValueOnce(mockCache);

      const status = await QuotaCalculator.getFreeQuotaStatus();

      expect(status.percentUsed).toBe(20);
      expect(status.warningLevel).toBe('low');
    });

    it('should set warning level to none below 20% usage', async () => {
      const mockCache = { used: 0, lastReset: mockToday };
      vi.mocked(ConfigManager.getQuotaCache).mockResolvedValueOnce(mockCache);

      const status = await QuotaCalculator.getFreeQuotaStatus();

      expect(status.warningLevel).toBe('none');
    });
  });

  describe('consumeQuota', () => {
    it('should consume one quota unit and return updated status', async () => {
      const mockCache = { used: 2, lastReset: mockToday };
      vi.mocked(ConfigManager.getQuotaCache).mockResolvedValueOnce(mockCache);
      vi.mocked(ConfigManager.setQuotaCache).mockResolvedValueOnce(undefined);
      vi.mocked(ConfigManager.getQuotaCache)
        .mockResolvedValueOnce({ used: 3, lastReset: mockToday });

      const update = await QuotaCalculator.consumeQuota();

      expect(update.consumed).toBe(1);
      expect(update.status.used).toBe(3);
      expect(update.status.remaining).toBe(2);
      expect(update.exhaustedAfter).toBe(false);
      expect(ConfigManager.setQuotaCache).toHaveBeenCalledWith(
        expect.objectContaining({
          used: 3,
          lastReset: mockToday
        })
      );
    });

    it('should throw error when quota exhausted', async () => {
      const mockCache = { used: 5, lastReset: mockToday };
      vi.mocked(ConfigManager.getQuotaCache).mockResolvedValueOnce(mockCache);

      await expect(QuotaCalculator.consumeQuota()).rejects.toThrow(
        'Quota exhausted - cannot generate more data'
      );
    });

    it('should detect when consumption exhausts quota', async () => {
      const mockCache = { used: 4, lastReset: mockToday };
      vi.mocked(ConfigManager.getQuotaCache).mockResolvedValueOnce(mockCache);
      vi.mocked(ConfigManager.setQuotaCache).mockResolvedValueOnce(undefined);
      vi.mocked(ConfigManager.getQuotaCache)
        .mockResolvedValueOnce({ used: 5, lastReset: mockToday });

      const update = await QuotaCalculator.consumeQuota();

      expect(update.exhaustedAfter).toBe(true);
      expect(update.status.isExhausted).toBe(true);
    });

    it('should not detect exhaustion if not exhausted before or after', async () => {
      const mockCache = { used: 1, lastReset: mockToday };
      vi.mocked(ConfigManager.getQuotaCache).mockResolvedValueOnce(mockCache);
      vi.mocked(ConfigManager.setQuotaCache).mockResolvedValueOnce(undefined);
      vi.mocked(ConfigManager.getQuotaCache)
        .mockResolvedValueOnce({ used: 2, lastReset: mockToday });

      const update = await QuotaCalculator.consumeQuota();

      expect(update.exhaustedAfter).toBe(false);
    });

    it('should increment quota from zero', async () => {
      vi.mocked(ConfigManager.getQuotaCache).mockResolvedValueOnce(undefined);
      vi.mocked(ConfigManager.setQuotaCache).mockResolvedValueOnce(undefined);
      vi.mocked(ConfigManager.getQuotaCache)
        .mockResolvedValueOnce({ used: 1, lastReset: mockToday });

      const update = await QuotaCalculator.consumeQuota();

      expect(update.status.used).toBe(1);
      expect(update.status.remaining).toBe(4);
    });
  });

  describe('isQuotaAvailable', () => {
    it('should return true when quota available', async () => {
      const mockCache = { used: 2, lastReset: mockToday };
      vi.mocked(ConfigManager.getQuotaCache).mockResolvedValueOnce(mockCache);

      const available = await QuotaCalculator.isQuotaAvailable();

      expect(available).toBe(true);
    });

    it('should return false when quota exhausted', async () => {
      const mockCache = { used: 5, lastReset: mockToday };
      vi.mocked(ConfigManager.getQuotaCache).mockResolvedValueOnce(mockCache);

      const available = await QuotaCalculator.isQuotaAvailable();

      expect(available).toBe(false);
    });
  });

  describe('getQuotaRemaining', () => {
    it('should return remaining quota count', async () => {
      const mockCache = { used: 2, lastReset: mockToday };
      vi.mocked(ConfigManager.getQuotaCache).mockResolvedValueOnce(mockCache);

      const remaining = await QuotaCalculator.getQuotaRemaining();

      expect(remaining).toBe(3);
    });

    it('should return full quota when none used', async () => {
      vi.mocked(ConfigManager.getQuotaCache).mockResolvedValueOnce(undefined);

      const remaining = await QuotaCalculator.getQuotaRemaining();

      expect(remaining).toBe(5);
    });

    it('should return zero when exhausted', async () => {
      const mockCache = { used: 5, lastReset: mockToday };
      vi.mocked(ConfigManager.getQuotaCache).mockResolvedValueOnce(mockCache);

      const remaining = await QuotaCalculator.getQuotaRemaining();

      expect(remaining).toBe(0);
    });
  });

  describe('resetQuota', () => {
    it('should reset quota cache to zero', async () => {
      vi.mocked(ConfigManager.setQuotaCache).mockResolvedValueOnce(undefined);

      await QuotaCalculator.resetQuota();

      expect(ConfigManager.setQuotaCache).toHaveBeenCalledWith(
        expect.objectContaining({
          used: 0,
          lastReset: mockToday
        })
      );
    });
  });

  describe('formatQuotaStatus', () => {
    it('should format empty quota status', () => {
      const status = {
        tier: 'free' as const,
        used: 0,
        total: 5,
        resetDate: mockTomorrow,
        percentUsed: 0,
        remaining: 5,
        isExhausted: false,
        warningLevel: 'none' as const
      };

      const formatted = QuotaCalculator.formatQuotaStatus(status);

      expect(formatted).toContain('🔋 Free Quota');
      expect(formatted).toContain('Used: 0/5');
      expect(formatted).toContain('Remaining: 5');
      expect(formatted).toContain('0%');
    });

    it('should format partially used quota status', () => {
      const status = {
        tier: 'free' as const,
        used: 3,
        total: 5,
        resetDate: mockTomorrow,
        percentUsed: 60,
        remaining: 2,
        isExhausted: false,
        warningLevel: 'low' as const
      };

      const formatted = QuotaCalculator.formatQuotaStatus(status);

      expect(formatted).toContain('Used: 3/5');
      expect(formatted).toContain('Remaining: 2');
      expect(formatted).toContain('60%');
      expect(formatted).toMatch(/█.*░/); // Has filled and empty bars
    });

    it('should format exhausted quota status', () => {
      const status = {
        tier: 'free' as const,
        used: 5,
        total: 5,
        resetDate: mockTomorrow,
        percentUsed: 100,
        remaining: 0,
        isExhausted: true,
        warningLevel: 'critical' as const
      };

      const formatted = QuotaCalculator.formatQuotaStatus(status);

      expect(formatted).toContain('Used: 5/5');
      expect(formatted).toContain('Remaining: 0');
      expect(formatted).toContain('100%');
      expect(formatted).toMatch(/█{20}/); // All filled
    });
  });
});
