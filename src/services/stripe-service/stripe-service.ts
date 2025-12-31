/**
 * Stripe Service - Story 6.4 Implementation
 * Handles Stripe Checkout Session creation and payment processing
 * MVP: Mock implementation (no real Stripe API calls)
 */

import { v4 as uuidv4 } from 'uuid';
import type { Result } from '../../shared/types/result.types.js';
import { SubscriptionError, SubscriptionErrorCode } from '../../shared/subscription/subscription-error.js';
import type { StripeCheckoutSession } from '../../shared/quota/quota-types.js';

/**
 * Mock Stripe configuration
 */
interface StripeConfig {
  apiKey?: string;           // Would be from environment in production
  publishableKey?: string;   // Would be from environment in production
  productId: string;         // Stripe product ID
  priceId: string;          // Stripe price ID
}

/**
 * Stripe service for handling subscription checkouts
 * MVP: Mock implementation that simulates Stripe behavior
 */
export class StripeService {
  /**
   * Stripe product configuration (mock)
   */
  private static readonly STRIPE_CONFIG: StripeConfig = {
    productId: 'prod_chaos_pro',
    priceId: 'price_chaos_pro_monthly'
  };

  /**
   * Pro tier pricing (in cents)
   */
  private static readonly PRO_PRICE_CENTS = 2900; // $29.00

  /**
   * Session expiration time (24 hours)
   */
  private static readonly SESSION_EXPIRY_MS = 24 * 60 * 60 * 1000;

  /**
   * Create a Stripe Checkout session
   * MVP: Returns mock session that redirects to a success page
   *
   * @param deviceId - Device ID for subscription
   * @param returnUrl - Base URL for redirects
   * @returns Result with session ID and checkout URL
   */
  static async createCheckoutSession(
    deviceId: string,
    returnUrl?: string
  ): Promise<Result<StripeCheckoutSession, SubscriptionError>> {
    try {
      // Validate device ID
      if (!deviceId || deviceId.trim().length === 0) {
        return {
          ok: false,
          error: new SubscriptionError(
            SubscriptionErrorCode.INVALID_DEVICE,
            'Device ID is required for checkout',
            { suggestion: 'Initialize device first' }
          )
        };
      }

      // Mock Stripe session creation
      const sessionId = `cs_test_${generateMockSessionId()}`;
      const baseUrl = returnUrl || 'https://chaos-gen.dev';

      // In real implementation, this would call Stripe API
      // For MVP, we simulate a successful response
      const mockSession: StripeCheckoutSession = {
        sessionId,
        url: `${baseUrl}/checkout/success?session_id=${sessionId}`,
        amount: this.PRO_PRICE_CENTS,
        currency: 'usd',
        productId: this.STRIPE_CONFIG.productId,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + this.SESSION_EXPIRY_MS).toISOString()
      };

      return {
        ok: true,
        value: mockSession
      };
    } catch (error) {
      return {
        ok: false,
        error: new SubscriptionError(
          SubscriptionErrorCode.CHECKOUT_FAILED,
          `Failed to create checkout session: ${error instanceof Error ? error.message : String(error)}`,
          { deviceId }
        )
      };
    }
  }

  /**
   * Retrieve a checkout session (mock)
   * MVP: Simulates retrieving session data
   *
   * @param sessionId - Stripe session ID
   * @returns Result with session data
   */
  static async retrieveCheckoutSession(
    sessionId: string
  ): Promise<Result<StripeCheckoutSession, SubscriptionError>> {
    try {
      if (!sessionId || sessionId.trim().length === 0) {
        return {
          ok: false,
          error: new SubscriptionError(
            SubscriptionErrorCode.INVALID_SESSION,
            'Session ID is required'
          )
        };
      }

      // Check if session has expired (mock)
      const now = Date.now();
      const sessionCreatedTime = extractMockTimestampFromSessionId(sessionId);

      if (now - sessionCreatedTime > this.SESSION_EXPIRY_MS) {
        return {
          ok: false,
          error: new SubscriptionError(
            SubscriptionErrorCode.SESSION_EXPIRED,
            'Checkout session has expired',
            {
              suggestion: 'Create a new checkout session by running `chaos-gen subscribe` again'
            }
          )
        };
      }

      // Mock successful retrieval
      const mockSession: StripeCheckoutSession = {
        sessionId,
        url: `https://chaos-gen.dev/checkout/success?session_id=${sessionId}`,
        amount: this.PRO_PRICE_CENTS,
        currency: 'usd',
        productId: this.STRIPE_CONFIG.productId,
        createdAt: new Date(sessionCreatedTime).toISOString(),
        expiresAt: new Date(sessionCreatedTime + this.SESSION_EXPIRY_MS).toISOString()
      };

      return {
        ok: true,
        value: mockSession
      };
    } catch (error) {
      return {
        ok: false,
        error: new SubscriptionError(
          SubscriptionErrorCode.STRIPE_ERROR,
          `Failed to retrieve session: ${error instanceof Error ? error.message : String(error)}`
        )
      };
    }
  }

  /**
   * Confirm payment for a session (mock)
   * MVP: Simulates payment confirmation
   *
   * @param sessionId - Stripe session ID
   * @returns Result with customer ID and subscription ID
   */
  static async confirmPayment(
    sessionId: string
  ): Promise<
    Result<
      {
        customerId: string;
        subscriptionId: string;
        status: 'paid' | 'pending';
      },
      SubscriptionError
    >
  > {
    try {
      const sessionResult = await this.retrieveCheckoutSession(sessionId);

      if (!sessionResult.ok) {
        return {
          ok: false,
          error: sessionResult.error
        };
      }

      // Mock payment confirmation
      // In real implementation, this would verify with Stripe
      const customerId = `cus_${generateMockCustomerId()}`;
      const subscriptionId = `sub_${generateMockSubscriptionId()}`;

      // Simulate occasional payment failures (10% chance in mock)
      if (Math.random() < 0.1) {
        return {
          ok: false,
          error: new SubscriptionError(
            SubscriptionErrorCode.PAYMENT_REQUIRED,
            'Payment was declined. Please check your payment method.',
            {
              suggestion: 'Verify your credit card details and try again'
            }
          )
        };
      }

      return {
        ok: true,
        value: {
          customerId,
          subscriptionId,
          status: 'paid'
        }
      };
    } catch (error) {
      return {
        ok: false,
        error: new SubscriptionError(
          SubscriptionErrorCode.STRIPE_ERROR,
          `Payment confirmation failed: ${error instanceof Error ? error.message : String(error)}`
        )
      };
    }
  }

  /**
   * Create a Stripe customer (mock)
   * MVP: Simulates customer creation
   *
   * @param deviceId - Associated device ID
   * @returns Result with customer ID
   */
  static async createCustomer(
    deviceId: string
  ): Promise<Result<string, SubscriptionError>> {
    try {
      if (!deviceId || deviceId.trim().length === 0) {
        return {
          ok: false,
          error: new SubscriptionError(
            SubscriptionErrorCode.INVALID_DEVICE,
            'Device ID is required'
          )
        };
      }

      // Mock customer creation
      const customerId = `cus_${generateMockCustomerId()}`;

      return {
        ok: true,
        value: customerId
      };
    } catch (error) {
      return {
        ok: false,
        error: new SubscriptionError(
          SubscriptionErrorCode.STRIPE_ERROR,
          `Failed to create customer: ${error instanceof Error ? error.message : String(error)}`
        )
      };
    }
  }

  /**
   * Cancel a subscription (mock)
   * MVP: Simulates subscription cancellation
   *
   * @param subscriptionId - Stripe subscription ID
   * @returns Result indicating success
   */
  static async cancelSubscription(
    subscriptionId: string
  ): Promise<Result<void, SubscriptionError>> {
    try {
      if (!subscriptionId || subscriptionId.trim().length === 0) {
        return {
          ok: false,
          error: new SubscriptionError(
            SubscriptionErrorCode.SUBSCRIPTION_NOT_FOUND,
            'Subscription ID is required'
          )
        };
      }

      // Mock cancellation
      // In real implementation, this would call Stripe API

      return {
        ok: true,
        value: undefined
      };
    } catch (error) {
      return {
        ok: false,
        error: new SubscriptionError(
          SubscriptionErrorCode.STRIPE_ERROR,
          `Failed to cancel subscription: ${error instanceof Error ? error.message : String(error)}`
        )
      };
    }
  }

  /**
   * Get subscription details (mock)
   * MVP: Simulates retrieving subscription info
   *
   * @param subscriptionId - Stripe subscription ID
   * @returns Result with subscription details
   */
  static async getSubscriptionDetails(
    subscriptionId: string
  ): Promise<
    Result<
      {
        status: 'active' | 'past_due' | 'cancelled' | 'unpaid';
        currentPeriodEnd: string;
        customerId: string;
      },
      SubscriptionError
    >
  > {
    try {
      if (!subscriptionId || subscriptionId.trim().length === 0) {
        return {
          ok: false,
          error: new SubscriptionError(
            SubscriptionErrorCode.SUBSCRIPTION_NOT_FOUND,
            'Subscription ID is required'
          )
        };
      }

      // Mock subscription details
      const currentPeriodEnd = new Date(
        Date.now() + 30 * 24 * 60 * 60 * 1000 // 30 days from now
      ).toISOString();

      return {
        ok: true,
        value: {
          status: 'active',
          currentPeriodEnd,
          customerId: `cus_${generateMockCustomerId()}`
        }
      };
    } catch (error) {
      return {
        ok: false,
        error: new SubscriptionError(
          SubscriptionErrorCode.STRIPE_ERROR,
          `Failed to retrieve subscription details: ${error instanceof Error ? error.message : String(error)}`
        )
      };
    }
  }
}

/**
 * Helper: Generate mock session ID
 */
function generateMockSessionId(): string {
  return uuidv4().replace(/-/g, '').substring(0, 24);
}

/**
 * Helper: Generate mock customer ID
 */
function generateMockCustomerId(): string {
  return uuidv4().replace(/-/g, '').substring(0, 20);
}

/**
 * Helper: Generate mock subscription ID
 */
function generateMockSubscriptionId(): string {
  return uuidv4().replace(/-/g, '').substring(0, 20);
}

/**
 * Helper: Extract mock timestamp from session ID for expiration checking
 * (In mock implementation, we use current time)
 */
function extractMockTimestampFromSessionId(_sessionId: string): number {
  // In real implementation, we'd call Stripe to get actual creation time
  // For mock, we always return a recent timestamp
  return Date.now() - 60000; // 1 minute ago
}
