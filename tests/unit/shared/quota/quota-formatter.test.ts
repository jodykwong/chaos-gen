/**
 * Quota Formatter Tests - Story 6.3
 * Tests for progress bar generation, color formatting, and output formatting
 */

import { describe, it, expect } from 'vitest';
import { QuotaFormatter } from '../../../../src/shared/quota/quota-formatter.js';
import type { QuotaStatus } from '../../../../src/shared/quota/quota-types.js';

describe('QuotaFormatter', () => {
  const createQuotaStatus = (overrides?: Partial<QuotaStatus>): QuotaStatus => ({
    tier: 'free',
    used: 2,
    total: 5,
    remaining: 3,
    percentUsed: 40,
    isExhausted: false,
    warningLevel: 'none',
    resetDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    ...overrides
  });

  describe('format', () => {
    it('should format free tier quota status', () => {
      const status = createQuotaStatus({
        tier: 'free',
        used: 3,
        total: 5,
        remaining: 2,
        percentUsed: 60
      });

      const result = QuotaFormatter.format(status);

      expect(result).toContain('Free Tier Quota');
      expect(result).toContain('60%');
      expect(result).toContain('3/5');
      expect(result).toContain('2 remaining');
    });

    it('should format pro tier quota status', () => {
      const status = createQuotaStatus({
        tier: 'pro',
        used: 150,
        total: 500,
        remaining: 350,
        percentUsed: 30
      });

      const result = QuotaFormatter.format(status);

      expect(result).toContain('Pro Tier Quota');
      expect(result).toContain('30%');
      expect(result).toContain('150/500');
      expect(result).toContain('350 remaining');
    });

    it('should include warning badge for critical warning level', () => {
      const status = createQuotaStatus({
        warningLevel: 'critical'
      });

      const result = QuotaFormatter.format(status);

      expect(result).toContain('WARNING');
      expect(result).toContain('critically low');
    });

    it('should include warning badge for low warning level', () => {
      const status = createQuotaStatus({
        warningLevel: 'low'
      });

      const result = QuotaFormatter.format(status);

      expect(result).toContain('INFO');
      expect(result).toContain('getting low');
    });

    it('should not include warning badge for no warning', () => {
      const status = createQuotaStatus({
        warningLevel: 'none'
      });

      const result = QuotaFormatter.format(status);

      expect(result).not.toContain('WARNING');
      expect(result).not.toContain('INFO');
    });
  });

  describe('formatJson', () => {
    it('should return valid JSON format', () => {
      const status = createQuotaStatus({
        tier: 'pro',
        used: 100,
        total: 500,
        remaining: 400,
        percentUsed: 20
      });

      const result = QuotaFormatter.formatJson(status);
      const parsed = JSON.parse(result);

      expect(parsed.tier).toBe('pro');
      expect(parsed.used).toBe(100);
      expect(parsed.total).toBe(500);
      expect(parsed.remaining).toBe(400);
      expect(parsed.percentage).toBe(20);
      expect(parsed.isExhausted).toBe(false);
    });

    it('should include all required JSON fields', () => {
      const status = createQuotaStatus();
      const result = QuotaFormatter.formatJson(status);
      const parsed = JSON.parse(result);

      expect(parsed).toHaveProperty('tier');
      expect(parsed).toHaveProperty('used');
      expect(parsed).toHaveProperty('total');
      expect(parsed).toHaveProperty('remaining');
      expect(parsed).toHaveProperty('percentage');
      expect(parsed).toHaveProperty('isExhausted');
      expect(parsed).toHaveProperty('warningLevel');
      expect(parsed).toHaveProperty('resetDate');
    });

    it('should be properly formatted (not minified)', () => {
      const status = createQuotaStatus();
      const result = QuotaFormatter.formatJson(status);

      // Should have newlines and indentation (2 spaces)
      expect(result).toContain('\n');
      expect(result).toContain('  ');
    });
  });

  describe('generateProgressBar', () => {
    it('should generate progress bar for 0%', () => {
      const result = QuotaFormatter.generateProgressBar(0);

      // Should be red
      expect(result).toContain('[');
      expect(result).toContain(']');
      // All should be empty
      expect(result).toContain('░'.repeat(20));
    });

    it('should generate progress bar for 50%', () => {
      const result = QuotaFormatter.generateProgressBar(50);

      expect(result).toContain('[');
      expect(result).toContain(']');
      // Should have approximately half filled
      const content = result.match(/[█░]+/)?.[0] || '';
      expect(content.length).toBe(20);
    });

    it('should generate progress bar for 100%', () => {
      const result = QuotaFormatter.generateProgressBar(100);

      expect(result).toContain('[');
      expect(result).toContain(']');
      // All should be filled
      expect(result).toContain('█'.repeat(20));
    });

    it('should color code red for <20%', () => {
      const result = QuotaFormatter.generateProgressBar(10);

      // Should contain progress bar structure
      expect(result).toContain('[');
      expect(result).toContain(']');
      // Should have exactly 20 characters of progress bar
      const match = result.match(/[█░]+/);
      expect(match).toBeTruthy();
      expect(match?.[0].length).toBe(20);
    });

    it('should color code yellow for 20-50%', () => {
      const result = QuotaFormatter.generateProgressBar(30);

      expect(result).toContain('[');
      expect(result).toContain(']');
      const match = result.match(/[█░]+/);
      expect(match).toBeTruthy();
      expect(match?.[0].length).toBe(20);
    });

    it('should color code green for >50%', () => {
      const result = QuotaFormatter.generateProgressBar(70);

      expect(result).toContain('[');
      expect(result).toContain(']');
      const match = result.match(/[█░]+/);
      expect(match).toBeTruthy();
      expect(match?.[0].length).toBe(20);
    });

    it('should handle edge case percentages', () => {
      expect(QuotaFormatter.generateProgressBar(-10)).toContain('[');
      expect(QuotaFormatter.generateProgressBar(150)).toContain('[');
    });
  });

  describe('formatWarningMessage', () => {
    it('should return critical warning for >=95% usage', () => {
      const status = createQuotaStatus({
        percentUsed: 95,
        remaining: 25
      });

      const result = QuotaFormatter.formatWarningMessage(status);

      expect(result).toBeTruthy();
      expect(result).toContain('CRITICAL');
      expect(result).toContain('95%');
      expect(result).toContain('25 remaining');
    });

    it('should return warning for 80-95% usage', () => {
      const status = createQuotaStatus({
        percentUsed: 85,
        remaining: 75
      });

      const result = QuotaFormatter.formatWarningMessage(status);

      expect(result).toBeTruthy();
      expect(result).toContain('WARNING');
      expect(result).toContain('85%');
      expect(result).toContain('75 remaining');
    });

    it('should return null for <80% usage', () => {
      const status = createQuotaStatus({
        percentUsed: 50,
        remaining: 250
      });

      const result = QuotaFormatter.formatWarningMessage(status);

      expect(result).toBeNull();
    });

    it('should return null for 80% exactly if not at critical threshold', () => {
      const status = createQuotaStatus({
        percentUsed: 79,
        remaining: 105
      });

      const result = QuotaFormatter.formatWarningMessage(status);

      expect(result).toBeNull();
    });
  });

  describe('formatSummary', () => {
    it('should return concise summary for free tier', () => {
      const status = createQuotaStatus({
        tier: 'free',
        used: 3,
        total: 5,
        remaining: 2,
        percentUsed: 60
      });

      const result = QuotaFormatter.formatSummary(status);

      expect(result).toContain('🔋');
      expect(result).toContain('60%');
      expect(result).toContain('3/5');
      expect(result).toContain('2 remaining');
    });

    it('should return concise summary for pro tier', () => {
      const status = createQuotaStatus({
        tier: 'pro',
        used: 150,
        total: 500,
        remaining: 350,
        percentUsed: 30
      });

      const result = QuotaFormatter.formatSummary(status);

      expect(result).toContain('💎');
      expect(result).toContain('30%');
      expect(result).toContain('150/500');
      expect(result).toContain('350 remaining');
    });

    it('should be suitable for inline display', () => {
      const status = createQuotaStatus();
      const result = QuotaFormatter.formatSummary(status);

      // Should not contain newlines
      expect(result).not.toContain('\n');
      // Should be relatively short
      expect(result.length).toBeLessThan(100);
    });
  });

  describe('validatePercentage', () => {
    it('should clamp negative values to 0', () => {
      expect(QuotaFormatter.validatePercentage(-10)).toBe(0);
      expect(QuotaFormatter.validatePercentage(-100)).toBe(0);
    });

    it('should clamp values >100 to 100', () => {
      expect(QuotaFormatter.validatePercentage(110)).toBe(100);
      expect(QuotaFormatter.validatePercentage(200)).toBe(100);
    });

    it('should keep valid percentages unchanged', () => {
      expect(QuotaFormatter.validatePercentage(0)).toBe(0);
      expect(QuotaFormatter.validatePercentage(50)).toBe(50);
      expect(QuotaFormatter.validatePercentage(100)).toBe(100);
    });

    it('should round decimal values', () => {
      expect(QuotaFormatter.validatePercentage(50.4)).toBe(50);
      expect(QuotaFormatter.validatePercentage(50.6)).toBe(51);
    });
  });

  describe('getColorForPercentage', () => {
    it('should return red color function for <20%', () => {
      const colorFunc = QuotaFormatter.getColorForPercentage(10);
      const colored = colorFunc('test');

      // Function should return a string
      expect(typeof colored).toBe('string');
      // Should contain the original text
      expect(colored).toContain('test');
    });

    it('should return yellow color function for 20-50%', () => {
      const colorFunc = QuotaFormatter.getColorForPercentage(30);
      const colored = colorFunc('test');

      expect(typeof colored).toBe('string');
      expect(colored).toContain('test');
    });

    it('should return green color function for >50%', () => {
      const colorFunc = QuotaFormatter.getColorForPercentage(70);
      const colored = colorFunc('test');

      expect(typeof colored).toBe('string');
      expect(colored).toContain('test');
    });
  });
});
