/**
 * Subscription Manager - Story 6.4 Implementation
 * Handles subscription lifecycle and persistence
 */

import { ConfigManager } from '../../shared/config/config-manager.js';
import { StripeService } from '../stripe-service/stripe-service.js';
import { SubscriptionError, SubscriptionErrorCode } from '../../shared/subscription/subscription-error.js';
import type { Result } from '../../shared/types/result.types.js';
import type { ProSubscription, StripeCheckoutSession } from '../../shared/quota/quota-types.js';
import { DeviceManager } from '../../shared/config/device-manager.js';

/**
 * Subscription manager for handling Pro tier subscriptions
 */
export class SubscriptionManager {
  /**
   * Create a new checkout session for subscription
   *
   * @param returnUrl - URL to return to after checkout
   * @returns Result with checkout session
   */
  static async createCheckoutSession(
    returnUrl?: string
  ): Promise<Result<StripeCheckoutSession, SubscriptionError>> {
    try {
      // Get or create device ID
      const device = await DeviceManager.getOrCreateDevice();

      // Create Stripe checkout session
      const sessionResult = await StripeService.createCheckoutSession(device.id, returnUrl);

      if (!sessionResult.ok) {
        return {
          ok: false,
          error: sessionResult.error
        };
      }

      // Save checkout session to config
      const config = await ConfigManager.readConfig();
      config.stripeCheckoutSession = sessionResult.value;
      await ConfigManager.writeConfig(config);

      return {
        ok: true,
        value: sessionResult.value
      };
    } catch (error) {
      return {
        ok: false,
        error: new SubscriptionError(
          SubscriptionErrorCode.CHECKOUT_FAILED,
          `Failed to create checkout session: ${error instanceof Error ? error.message : String(error)}`
        )
      };
    }
  }

  /**
   * Confirm payment and activate subscription
   *
   * @param sessionId - Stripe checkout session ID
   * @returns Result with activated subscription
   */
  static async confirmPaymentAndActivate(
    sessionId: string
  ): Promise<Result<ProSubscription, SubscriptionError>> {
    try {
      // Get device ID
      const device = await DeviceManager.getOrCreateDevice();

      // Confirm payment
      const paymentResult = await StripeService.confirmPayment(sessionId);

      if (!paymentResult.ok) {
        return {
          ok: false,
          error: paymentResult.error
        };
      }

      const { customerId, subscriptionId } = paymentResult.value;

      // Create subscription object
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days

      const subscription: ProSubscription = {
        status: 'active',
        stripeSessionId: sessionId,
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscriptionId,
        createdAt: now.toISOString(),
        expiresAt: expiresAt.toISOString(),
        deviceId: device.id,
        lastUpdated: now.toISOString()
      };

      // Save subscription to config
      const config = await ConfigManager.readConfig();
      config.subscription = subscription;
      delete config.stripeCheckoutSession; // Clear checkout session after successful payment
      await ConfigManager.writeConfig(config);

      return {
        ok: true,
        value: subscription
      };
    } catch (error) {
      return {
        ok: false,
        error: new SubscriptionError(
          SubscriptionErrorCode.VALIDATION_ERROR,
          `Failed to activate subscription: ${error instanceof Error ? error.message : String(error)}`
        )
      };
    }
  }

  /**
   * Get current active subscription
   *
   * @returns Result with subscription or null if not found
   */
  static async getActiveSubscription(): Promise<Result<ProSubscription | null, SubscriptionError>> {
    try {
      const config = await ConfigManager.readConfig();

      if (!config.subscription) {
        return {
          ok: true,
          value: null
        };
      }

      const subscription = config.subscription;

      // Check if subscription is expired
      const expiresAt = new Date(subscription.expiresAt).getTime();
      const now = Date.now();

      if (now > expiresAt) {
        // Mark as expired
        subscription.status = 'expired';
        config.subscription = subscription;
        await ConfigManager.writeConfig(config);

        return {
          ok: true,
          value: subscription
        };
      }

      return {
        ok: true,
        value: subscription
      };
    } catch (error) {
      return {
        ok: false,
        error: new SubscriptionError(
          SubscriptionErrorCode.SUBSCRIPTION_NOT_FOUND,
          `Failed to retrieve subscription: ${error instanceof Error ? error.message : String(error)}`
        )
      };
    }
  }

  /**
   * Check if subscription is active
   *
   * @returns boolean indicating if Pro subscription is active
   */
  static async hasActiveSubscription(): Promise<boolean> {
    try {
      const result = await this.getActiveSubscription();

      if (!result.ok || !result.value) {
        return false;
      }

      return result.value.status === 'active';
    } catch {
      return false;
    }
  }

  /**
   * Get pending checkout session
   *
   * @returns Result with session or null if not found
   */
  static async getPendingCheckoutSession(): Promise<
    Result<StripeCheckoutSession | null, SubscriptionError>
  > {
    try {
      const config = await ConfigManager.readConfig();

      if (!config.stripeCheckoutSession) {
        return {
          ok: true,
          value: null
        };
      }

      const session = config.stripeCheckoutSession;

      // Check if session is expired
      const expiresAt = new Date(session.expiresAt).getTime();
      const now = Date.now();

      if (now > expiresAt) {
        // Clear expired session
        delete config.stripeCheckoutSession;
        await ConfigManager.writeConfig(config);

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

      return {
        ok: true,
        value: session
      };
    } catch (error) {
      return {
        ok: false,
        error: new SubscriptionError(
          SubscriptionErrorCode.INVALID_SESSION,
          `Failed to retrieve checkout session: ${error instanceof Error ? error.message : String(error)}`
        )
      };
    }
  }

  /**
   * Cancel subscription
   *
   * @returns Result indicating success
   */
  static async cancelSubscription(): Promise<Result<void, SubscriptionError>> {
    try {
      const subscriptionResult = await this.getActiveSubscription();

      if (!subscriptionResult.ok || !subscriptionResult.value) {
        return {
          ok: false,
          error: new SubscriptionError(
            SubscriptionErrorCode.SUBSCRIPTION_NOT_FOUND,
            'No active subscription to cancel'
          )
        };
      }

      const subscription = subscriptionResult.value;

      // Cancel with Stripe
      if (subscription.stripeSubscriptionId) {
        const cancelResult = await StripeService.cancelSubscription(
          subscription.stripeSubscriptionId
        );

        if (!cancelResult.ok) {
          return {
            ok: false,
            error: cancelResult.error
          };
        }
      }

      // Update local subscription status
      subscription.status = 'cancelled';
      subscription.lastUpdated = new Date().toISOString();

      const config = await ConfigManager.readConfig();
      config.subscription = subscription;
      await ConfigManager.writeConfig(config);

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
   * Refresh subscription status from Stripe
   *
   * @returns Result with updated subscription
   */
  static async refreshSubscriptionStatus(): Promise<Result<ProSubscription | null, SubscriptionError>> {
    try {
      const subscriptionResult = await this.getActiveSubscription();

      if (!subscriptionResult.ok || !subscriptionResult.value) {
        return subscriptionResult;
      }

      const subscription = subscriptionResult.value;

      // Refresh with Stripe if we have subscription ID
      if (subscription.stripeSubscriptionId) {
        const detailsResult = await StripeService.getSubscriptionDetails(
          subscription.stripeSubscriptionId
        );

        if (detailsResult.ok) {
          const details = detailsResult.value;

          // Update subscription status
          if (details.status === 'cancelled') {
            subscription.status = 'cancelled';
          } else if (details.status === 'past_due') {
            subscription.status = 'expired';
          } else {
            subscription.status = 'active';
            // Update expiration date
            subscription.expiresAt = details.currentPeriodEnd;
          }

          subscription.lastUpdated = new Date().toISOString();

          // Save updated subscription
          const config = await ConfigManager.readConfig();
          config.subscription = subscription;
          await ConfigManager.writeConfig(config);
        }
      }

      return {
        ok: true,
        value: subscription
      };
    } catch (error) {
      return {
        ok: false,
        error: new SubscriptionError(
          SubscriptionErrorCode.STRIPE_ERROR,
          `Failed to refresh subscription status: ${error instanceof Error ? error.message : String(error)}`
        )
      };
    }
  }

  /**
   * Get subscription quota tier
   *
   * @returns 'pro' if active subscription, 'free' otherwise
   */
  static async getQuotaTier(): Promise<'pro' | 'free'> {
    const hasActive = await this.hasActiveSubscription();
    return hasActive ? 'pro' : 'free';
  }

  /**
   * Clear all subscription data (for testing/reset)
   */
  static async clearSubscriptionData(): Promise<void> {
    const config = await ConfigManager.readConfig();
    delete config.subscription;
    delete config.stripeCheckoutSession;
    await ConfigManager.writeConfig(config);
  }
}
