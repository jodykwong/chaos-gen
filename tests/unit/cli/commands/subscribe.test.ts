/**
 * Subscribe Command Tests - Story 6.4 Implementation
 * Tests for `chaos-gen subscribe` command
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { subscribeCommand } from '../../../../src/cli/commands/subscribe.js';
import { SubscriptionManager } from '../../../../src/services/subscription-manager/subscription-manager.js';

// Mock modules
vi.mock('../../../../src/services/subscription-manager/subscription-manager.js');
vi.mock('chalk', () => {
  const mockChalk = (str: string) => str;
  mockChalk.bold = (str: string) => str;
  mockChalk.underline = (str: string) => str;

  return {
    default: {
      cyan: (str: string) => str,
      green: (str: string) => str,
      yellow: (str: string) => str,
      gray: (str: string) => str,
      white: (str: string) => str,
      red: mockChalk,
      blue: {
        underline: (str: string) => str
      }
    }
  };
});

// Mock console methods
const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
const processExitSpy = vi.spyOn(process, 'exit').mockImplementation((() => {}) as any);

describe('Subscribe Command', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    consoleErrorSpy.mockClear();
    consoleLogSpy.mockClear();
    processExitSpy.mockClear();
  });

  describe('subscribeCommand', () => {
    it('should create new checkout session', async () => {
      const mockSession = {
        sessionId: 'cs_test_123',
        url: 'https://checkout.stripe.com/123',
        amount: 2900,
        currency: 'usd',
        productId: 'prod_test',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      };

      vi.mocked(SubscriptionManager.hasActiveSubscription).mockResolvedValueOnce(false);
      vi.mocked(SubscriptionManager.getPendingCheckoutSession).mockResolvedValueOnce({
        ok: true,
        value: null
      });
      vi.mocked(SubscriptionManager.createCheckoutSession).mockResolvedValueOnce({
        ok: true,
        value: mockSession
      });

      await subscribeCommand();

      expect(SubscriptionManager.createCheckoutSession).toHaveBeenCalledWith(
        'https://chaos-gen.dev'
      );
      expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Pro 订阅'));
    });

    it('should display pricing information', async () => {
      const mockSession = {
        sessionId: 'cs_test_123',
        url: 'https://checkout.stripe.com/123',
        amount: 2900,
        currency: 'usd',
        productId: 'prod_test',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      };

      vi.mocked(SubscriptionManager.hasActiveSubscription).mockResolvedValueOnce(false);
      vi.mocked(SubscriptionManager.getPendingCheckoutSession).mockResolvedValueOnce({
        ok: true,
        value: null
      });
      vi.mocked(SubscriptionManager.createCheckoutSession).mockResolvedValueOnce({
        ok: true,
        value: mockSession
      });

      await subscribeCommand();

      const output = consoleLogSpy.mock.calls.map(call => call[0]).join('\n');
      expect(output).toContain('$29');
      expect(output).toContain('500');
      expect(output).toContain('月');
    });

    it('should display checkout URL in success response', async () => {
      const checkoutUrl = 'https://checkout.stripe.com/pay/cs_test_123';
      const mockSession = {
        sessionId: 'cs_test_123',
        url: checkoutUrl,
        amount: 2900,
        currency: 'usd',
        productId: 'prod_test',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      };

      vi.mocked(SubscriptionManager.hasActiveSubscription).mockResolvedValueOnce(false);
      vi.mocked(SubscriptionManager.getPendingCheckoutSession).mockResolvedValueOnce({
        ok: true,
        value: null
      });
      vi.mocked(SubscriptionManager.createCheckoutSession).mockResolvedValueOnce({
        ok: true,
        value: mockSession
      });

      await subscribeCommand();

      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining(checkoutUrl)
      );
    });
  });
});
