/**
 * Quota Calculator - Handles quota calculations and tracking
 * Story 6.1 & 6.3 Implementation
 */

import { ConfigManager } from '../config/config-manager.js';
import type { QuotaStatus, QuotaUpdate } from '../quota/quota-types.js';

/**
 * Quota calculation and management
 */
export class QuotaCalculator {
  /**
   * Free tier quota limit (per day)
   */
  private static readonly FREE_QUOTA_LIMIT = 5;

  /**
   * Pro tier quota limit (per month)
   */
  // @ts-ignore - Will be used in Phase 3 (quota command implementation)
  private static readonly PRO_QUOTA_LIMIT = 500;

  /**
   * Cache TTL in milliseconds (1 hour)
   */
  private static readonly CACHE_TTL_MS = 60 * 60 * 1000;

  /**
   * Check if cache is still valid (TTL not exceeded)
   */
  private static isCacheValid(cachedAt?: string): boolean {
    if (!cachedAt) {
      return false; // No cache timestamp means cache is invalid
    }

    try {
      const cachedTime = new Date(cachedAt).getTime();
      const now = Date.now();
      const age = now - cachedTime;

      return age < this.CACHE_TTL_MS;
    } catch (error) {
      return false; // Invalid timestamp means invalid cache
    }
  }

  /**
   * Get cache TTL remaining in milliseconds
   */
  static getCacheTTLRemaining(cachedAt?: string): number {
    if (!cachedAt) {
      return 0;
    }

    try {
      const cachedTime = new Date(cachedAt).getTime();
      if (isNaN(cachedTime)) {
        return 0; // Invalid date
      }

      const now = Date.now();
      const age = now - cachedTime;
      const remaining = Math.max(0, this.CACHE_TTL_MS - age);

      return remaining;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Invalidate quota cache (force refresh)
   */
  static async invalidateCache(): Promise<void> {
    const config = await ConfigManager.readConfig();
    if (config.quotaCache) {
      // Remove the cached timestamp to force refresh
      delete config.quotaCache.cachedAt;
      await ConfigManager.writeConfig(config);
    }
  }

  /**
   * Get free tier quota status for today
   */
  static async getFreeQuotaStatus(): Promise<QuotaStatus> {
    const cache = await ConfigManager.getQuotaCache();
    const today = QuotaCalculator.getTodayString();

    // Check if cache is from today
    let used = 0;
    if (cache && cache.lastReset === today) {
      used = cache.used;
    }

    const remaining = Math.max(0, QuotaCalculator.FREE_QUOTA_LIMIT - used);
    const isExhausted = remaining === 0;
    const percentUsed = Math.round((used / QuotaCalculator.FREE_QUOTA_LIMIT) * 100);

    // Determine warning level
    let warningLevel: 'none' | 'low' | 'critical' = 'none';
    if (isExhausted) {
      warningLevel = 'critical';
    } else if (percentUsed >= 80) {
      warningLevel = 'critical';
    } else if (percentUsed >= 20) {
      warningLevel = 'low';
    }

    return {
      tier: 'free',
      used,
      total: QuotaCalculator.FREE_QUOTA_LIMIT,
      resetDate: QuotaCalculator.getTomorrowString(),
      percentUsed,
      remaining,
      isExhausted,
      warningLevel
    };
  }

  /**
   * Consume one quota unit and get new status
   */
  static async consumeQuota(): Promise<QuotaUpdate> {
    const status = await QuotaCalculator.getFreeQuotaStatus();
    const exhaustedBefore = status.isExhausted;

    // Check if quota is exhausted before consumption
    if (status.isExhausted) {
      throw new Error('Quota exhausted - cannot generate more data');
    }

    // Update cache with timestamp for TTL tracking
    const today = QuotaCalculator.getTodayString();
    const newUsed = status.used + 1;

    await ConfigManager.setQuotaCache({
      used: newUsed,
      lastReset: today,
      cachedAt: new Date().toISOString() // Add timestamp for TTL tracking
    });

    // Get new status
    const newStatus = await QuotaCalculator.getFreeQuotaStatus();
    const exhaustedAfter = newStatus.isExhausted;

    return {
      consumed: 1,
      status: newStatus,
      exhaustedAfter: exhaustedAfter && !exhaustedBefore
    };
  }

  /**
   * Check if quota is available
   */
  static async isQuotaAvailable(): Promise<boolean> {
    const status = await QuotaCalculator.getFreeQuotaStatus();
    return !status.isExhausted;
  }

  /**
   * Get quota remaining count
   */
  static async getQuotaRemaining(): Promise<number> {
    const status = await QuotaCalculator.getFreeQuotaStatus();
    return status.remaining;
  }

  /**
   * Get today's date string (YYYY-MM-DD)
   */
  private static getTodayString(): string {
    const today = new Date();
    return today.toISOString().split('T')[0];
  }

  /**
   * Get tomorrow's date string (YYYY-MM-DD)
   */
  private static getTomorrowString(): string {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  }

  /**
   * Reset quota cache (for testing purposes)
   */
  static async resetQuota(): Promise<void> {
    const today = QuotaCalculator.getTodayString();
    await ConfigManager.setQuotaCache({
      used: 0,
      lastReset: today,
      cachedAt: new Date().toISOString() // Add timestamp for TTL tracking
    });
  }

  /**
   * Get cache metadata (TTL info and timestamp)
   */
  static async getCacheMetadata(): Promise<{
    cachedAt?: string;
    ttlRemaining: number;
    isValid: boolean;
  }> {
    const cache = await ConfigManager.getQuotaCache();
    const isValid = this.isCacheValid(cache?.cachedAt);

    return {
      cachedAt: cache?.cachedAt,
      ttlRemaining: this.getCacheTTLRemaining(cache?.cachedAt),
      isValid
    };
  }

  /**
   * Format quota status for display
   */
  static formatQuotaStatus(status: QuotaStatus): string {
    const used = status.used;
    const total = status.total;
    const remaining = status.remaining;
    const percent = status.percentUsed;

    const barLength = 20;
    const filled = Math.round((percent / 100) * barLength);
    const empty = barLength - filled;
    const bar = '█'.repeat(filled) + '░'.repeat(empty);

    return (
      `🔋 Free Quota\n` +
      `  Used: ${used}/${total}\n` +
      `  Remaining: ${remaining}\n` +
      `  [${bar}] ${percent}%`
    );
  }
}
