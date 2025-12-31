/**
 * Stripe Service Tests - Story 6.4 Implementation
 * Tests for mock Stripe integration
 */

import { describe, it, expect, vi } from 'vitest';
import { StripeService } from '../../../../src/services/stripe-service/stripe-service.js';
import { SubscriptionErrorCode } from '../../../../src/shared/subscription/subscription-error.js';

describe('StripeService', () => {
  describe('createCheckoutSession', () => {
    it('should create a checkout session with valid device ID', async () => {
      const result = await StripeService.createCheckoutSession('device-123');

      expect(result.ok).toBe(true);
      expect(result.value?.sessionId).toBeDefined();
      expect(result.value?.sessionId).toMatch(/^cs_test_/);
      expect(result.value?.url).toBeDefined();
      expect(result.value?.amount).toBe(2900); // $29.00 in cents
      expect(result.value?.currency).toBe('usd');
    });

    it('should include return URL in checkout session', async () => {
      const returnUrl = 'https://example.com';
      const result = await StripeService.createCheckoutSession('device-123', returnUrl);

      expect(result.ok).toBe(true);
      expect(result.value?.url).toContain(returnUrl);
    });

    it('should fail with empty device ID', async () => {
      const result = await StripeService.createCheckoutSession('');

      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe(SubscriptionErrorCode.INVALID_DEVICE);
    });

    it('should fail with whitespace-only device ID', async () => {
      const result = await StripeService.createCheckoutSession('   ');

      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe(SubscriptionErrorCode.INVALID_DEVICE);
    });

    it('should have expiration time of 24 hours', async () => {
      const result = await StripeService.createCheckoutSession('device-123');

      expect(result.ok).toBe(true);
      const createdAt = new Date(result.value!.createdAt).getTime();
      const expiresAt = new Date(result.value!.expiresAt).getTime();
      const durationMs = expiresAt - createdAt;
      const expected24Hours = 24 * 60 * 60 * 1000;

      expect(durationMs).toBe(expected24Hours);
    });
  });

  describe('retrieveCheckoutSession', () => {
    it('should retrieve valid checkout session', async () => {
      const createResult = await StripeService.createCheckoutSession('device-123');
      expect(createResult.ok).toBe(true);

      const sessionId = createResult.value!.sessionId;
      const retrieveResult = await StripeService.retrieveCheckoutSession(sessionId);

      expect(retrieveResult.ok).toBe(true);
      expect(retrieveResult.value?.sessionId).toBe(sessionId);
    });

    it('should fail with empty session ID', async () => {
      const result = await StripeService.retrieveCheckoutSession('');

      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe(SubscriptionErrorCode.INVALID_SESSION);
    });
  });

  describe('confirmPayment', () => {
    it('should confirm payment for valid session', async () => {
      const createResult = await StripeService.createCheckoutSession('device-123');
      expect(createResult.ok).toBe(true);

      const sessionId = createResult.value!.sessionId;
      const confirmResult = await StripeService.confirmPayment(sessionId);

      // Mock has ~90% success rate, so we might fail occasionally
      // For stable tests, we retry a couple times
      let result = confirmResult;
      for (let i = 0; i < 3 && !result.ok; i++) {
        const nextResult = await StripeService.confirmPayment(sessionId);
        if (nextResult.ok) {
          result = nextResult;
          break;
        }
      }

      expect(result.ok).toBe(true);
      expect(result.value?.customerId).toBeDefined();
      expect(result.value?.customerId).toMatch(/^cus_/);
      expect(result.value?.subscriptionId).toBeDefined();
      expect(result.value?.subscriptionId).toMatch(/^sub_/);
      expect(result.value?.status).toBe('paid');
    });

    it('should handle payment failures gracefully', async () => {
      // Test multiple times since mock has randomness
      let failureOccurred = false;
      for (let i = 0; i < 20; i++) {
        const createResult = await StripeService.createCheckoutSession('device-123');
        const sessionId = createResult.value!.sessionId;
        const confirmResult = await StripeService.confirmPayment(sessionId);

        if (!confirmResult.ok) {
          failureOccurred = true;
          expect(confirmResult.error?.code).toBe(SubscriptionErrorCode.PAYMENT_REQUIRED);
          break;
        }
      }

      // Should have at least one failure in 20 attempts (~90% success)
      // Note: This test is probabilistic and might rarely fail
      expect(failureOccurred).toBe(true);
    });
  });

  describe('createCustomer', () => {
    it('should create customer with valid device ID', async () => {
      const result = await StripeService.createCustomer('device-123');

      expect(result.ok).toBe(true);
      expect(result.value).toBeDefined();
      expect(result.value).toMatch(/^cus_/);
    });

    it('should fail with invalid device ID', async () => {
      const result = await StripeService.createCustomer('');

      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe(SubscriptionErrorCode.INVALID_DEVICE);
    });
  });

  describe('cancelSubscription', () => {
    it('should cancel subscription with valid ID', async () => {
      const result = await StripeService.cancelSubscription('sub_test_123');

      expect(result.ok).toBe(true);
      expect(result.value).toBeUndefined();
    });

    it('should fail with empty subscription ID', async () => {
      const result = await StripeService.cancelSubscription('');

      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe(SubscriptionErrorCode.SUBSCRIPTION_NOT_FOUND);
    });
  });

  describe('getSubscriptionDetails', () => {
    it('should return subscription details for valid ID', async () => {
      const result = await StripeService.getSubscriptionDetails('sub_test_123');

      expect(result.ok).toBe(true);
      expect(result.value?.status).toBe('active');
      expect(result.value?.customerId).toBeDefined();
      expect(result.value?.currentPeriodEnd).toBeDefined();
    });

    it('should fail with empty subscription ID', async () => {
      const result = await StripeService.getSubscriptionDetails('');

      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe(SubscriptionErrorCode.SUBSCRIPTION_NOT_FOUND);
    });

    it('should return ISO 8601 date format for period end', async () => {
      const result = await StripeService.getSubscriptionDetails('sub_test_123');

      expect(result.ok).toBe(true);
      expect(() => new Date(result.value!.currentPeriodEnd)).not.toThrow();
      expect(result.value?.currentPeriodEnd).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });
  });
});
