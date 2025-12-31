/**
 * Subscription Manager Tests - Story 6.4 Implementation
 * Tests for subscription lifecycle management
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SubscriptionManager } from '../../../../src/services/subscription-manager/subscription-manager.js';
import { ConfigManager } from '../../../../src/shared/config/config-manager.js';
import { DeviceManager } from '../../../../src/shared/config/device-manager.js';
import { SubscriptionErrorCode } from '../../../../src/shared/subscription/subscription-error.js';

// Mock ConfigManager and DeviceManager
vi.mock('../../../../src/shared/config/config-manager.js');
vi.mock('../../../../src/shared/config/device-manager.js');

describe('SubscriptionManager', () => {
  const mockDevice = {
    id: 'device-123',
    createdAt: '2025-01-01T00:00:00Z',
    validUntil: '2025-02-01T00:00:00Z',
    isAnonymous: true
  };

  const mockFutureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(DeviceManager.getOrCreateDevice).mockResolvedValue(mockDevice);
  });

  describe('createCheckoutSession', () => {
    it('should create checkout session successfully', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValueOnce({});
      vi.mocked(ConfigManager.writeConfig).mockResolvedValueOnce(undefined);

      const result = await SubscriptionManager.createCheckoutSession();

      expect(result.ok).toBe(true);
      expect(result.value?.sessionId).toBeDefined();
      expect(result.value?.url).toBeDefined();
    });

    it('should include custom return URL if provided', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValueOnce({});
      vi.mocked(ConfigManager.writeConfig).mockResolvedValueOnce(undefined);

      const returnUrl = 'https://example.com/callback';
      const result = await SubscriptionManager.createCheckoutSession(returnUrl);

      expect(result.ok).toBe(true);
      expect(result.value?.url).toContain(returnUrl);
    });
  });

  describe('getActiveSubscription', () => {
    it('should return null when no subscription exists', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValueOnce({});

      const result = await SubscriptionManager.getActiveSubscription();

      expect(result.ok).toBe(true);
      expect(result.value).toBeNull();
    });

    it('should return active subscription when valid', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValueOnce({
        subscription: {
          status: 'active',
          stripeSessionId: 'cs_test_123',
          stripeCustomerId: 'cus_test_123',
          stripeSubscriptionId: 'sub_test_123',
          createdAt: new Date().toISOString(),
          expiresAt: mockFutureDate,
          deviceId: 'device-123',
          lastUpdated: new Date().toISOString()
        }
      });

      const result = await SubscriptionManager.getActiveSubscription();

      expect(result.ok).toBe(true);
      expect(result.value?.status).toBe('active');
    });
  });

  describe('hasActiveSubscription', () => {
    it('should return true for active subscription', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValueOnce({
        subscription: {
          status: 'active',
          stripeSessionId: 'cs_test_123',
          stripeCustomerId: 'cus_test_123',
          stripeSubscriptionId: 'sub_test_123',
          createdAt: new Date().toISOString(),
          expiresAt: mockFutureDate,
          deviceId: 'device-123',
          lastUpdated: new Date().toISOString()
        }
      });

      const result = await SubscriptionManager.hasActiveSubscription();

      expect(result).toBe(true);
    });

    it('should return false when no subscription', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValueOnce({});

      const result = await SubscriptionManager.hasActiveSubscription();

      expect(result).toBe(false);
    });
  });

  describe('getPendingCheckoutSession', () => {
    it('should return null when no pending session', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValueOnce({});

      const result = await SubscriptionManager.getPendingCheckoutSession();

      expect(result.ok).toBe(true);
      expect(result.value).toBeNull();
    });

    it('should return valid pending session', async () => {
      const futureDate = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();

      vi.mocked(ConfigManager.readConfig).mockResolvedValueOnce({
        stripeCheckoutSession: {
          sessionId: 'cs_test_123',
          url: 'https://checkout.stripe.com/123',
          amount: 2900,
          currency: 'usd',
          productId: 'prod_test',
          createdAt: new Date().toISOString(),
          expiresAt: futureDate
        }
      });

      const result = await SubscriptionManager.getPendingCheckoutSession();

      expect(result.ok).toBe(true);
      expect(result.value?.sessionId).toBe('cs_test_123');
    });
  });

  describe('cancelSubscription', () => {
    it('should cancel active subscription', async () => {
      vi.mocked(ConfigManager.readConfig)
        .mockResolvedValueOnce({
          subscription: {
            status: 'active',
            stripeSessionId: 'cs_test_123',
            stripeCustomerId: 'cus_test_123',
            stripeSubscriptionId: 'sub_test_123',
            createdAt: new Date().toISOString(),
            expiresAt: mockFutureDate,
            deviceId: 'device-123',
            lastUpdated: new Date().toISOString()
          }
        })
        .mockResolvedValueOnce({
          subscription: {
            status: 'active',
            stripeSessionId: 'cs_test_123',
            stripeCustomerId: 'cus_test_123',
            stripeSubscriptionId: 'sub_test_123',
            createdAt: new Date().toISOString(),
            expiresAt: mockFutureDate,
            deviceId: 'device-123',
            lastUpdated: new Date().toISOString()
          }
        });
      vi.mocked(ConfigManager.writeConfig).mockResolvedValueOnce(undefined);

      const result = await SubscriptionManager.cancelSubscription();

      expect(result.ok).toBe(true);
    });

    it('should return error when no subscription to cancel', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValueOnce({});

      const result = await SubscriptionManager.cancelSubscription();

      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe(SubscriptionErrorCode.SUBSCRIPTION_NOT_FOUND);
    });
  });

  describe('getQuotaTier', () => {
    it('should return pro for active subscription', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValueOnce({
        subscription: {
          status: 'active',
          stripeSessionId: 'cs_test_123',
          stripeCustomerId: 'cus_test_123',
          stripeSubscriptionId: 'sub_test_123',
          createdAt: new Date().toISOString(),
          expiresAt: mockFutureDate,
          deviceId: 'device-123',
          lastUpdated: new Date().toISOString()
        }
      });

      const tier = await SubscriptionManager.getQuotaTier();

      expect(tier).toBe('pro');
    });

    it('should return free when no subscription', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValueOnce({});

      const tier = await SubscriptionManager.getQuotaTier();

      expect(tier).toBe('free');
    });
  });

  describe('clearSubscriptionData', () => {
    it('should clear all subscription data', async () => {
      vi.mocked(ConfigManager.readConfig).mockResolvedValueOnce({
        subscription: {
          status: 'active',
          stripeSessionId: 'cs_test_123',
          stripeCustomerId: 'cus_test_123',
          stripeSubscriptionId: 'sub_test_123',
          createdAt: new Date().toISOString(),
          expiresAt: mockFutureDate,
          deviceId: 'device-123',
          lastUpdated: new Date().toISOString()
        },
        stripeCheckoutSession: {
          sessionId: 'cs_test_123',
          url: 'https://checkout.stripe.com/123',
          amount: 2900,
          currency: 'usd',
          productId: 'prod_test',
          createdAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
        }
      });
      vi.mocked(ConfigManager.writeConfig).mockResolvedValueOnce(undefined);

      await SubscriptionManager.clearSubscriptionData();

      expect(ConfigManager.writeConfig).toHaveBeenCalled();
    });
  });
});
