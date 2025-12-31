/**
 * Subscription Types - Story 6.4 Implementation
 * Defines all TypeScript interfaces and types for subscription management
 */

/**
 * Subscription status enum
 * - active: Currently active subscription
 * - pending: Awaiting payment/confirmation from Stripe
 * - expired: Subscription has expired
 * - cancelled: User cancelled subscription
 */
export type SubscriptionStatus = 'active' | 'pending' | 'expired' | 'cancelled';

/**
 * Pro subscription configuration
 */
export interface ProSubscription {
  // Subscription metadata
  status: SubscriptionStatus;
  stripeSessionId: string;      // Checkout session ID from Stripe
  stripeCustomerId?: string;    // Customer ID (populated after successful payment)
  stripeSubscriptionId?: string; // Stripe subscription ID (for recurring billing)

  // Dates
  createdAt: string;            // ISO 8601: When subscription was initiated
  expiresAt: string;            // ISO 8601: When subscription expires
  renewalReminderSent?: string; // ISO 8601: When renewal reminder was sent

  // Metadata
  deviceId: string;             // Associated device ID
  lastUpdated: string;          // ISO 8601: Last update timestamp
}

/**
 * Stripe Checkout Session configuration
 * Represents a pending Stripe Checkout session
 */
export interface StripeCheckoutSession {
  sessionId: string;            // Stripe session ID (from checkout response)
  url: string;                  // Stripe-hosted checkout URL
  customerId?: string;          // Optional: existing Stripe customer ID
  amount: number;               // Amount in cents (2900 = $29.00)
  currency: string;             // ISO 4217 code (e.g., 'usd')
  productId: string;            // Stripe product ID
  createdAt: string;            // ISO 8601: When session was created
  expiresAt: string;            // ISO 8601: When session expires (24 hours)
}

/**
 * Subscription options for checkout
 */
export interface SubscriptionCheckoutOptions {
  deviceId: string;             // Device to associate subscription with
  returnUrl?: string;           // Where to redirect after success/cancel
  successUrl?: string;          // Explicit success redirect
  cancelUrl?: string;           // Explicit cancel redirect
}

/**
 * Subscription manager response
 */
export interface SubscriptionResponse {
  success: boolean;
  subscription?: ProSubscription;
  error?: string;
}

/**
 * Subscription status response
 */
export interface SubscriptionStatusResponse {
  hasActiveSubscription: boolean;
  subscription?: ProSubscription;
  quotaInfo?: {
    tier: 'free' | 'pro';
    monthly: number;
    used: number;
    remaining: number;
  };
}

/**
 * Stripe webhook event payload (for future webhook handler)
 */
export interface StripeWebhookPayload {
  id: string;                    // Event ID
  type: string;                  // Event type (e.g., 'checkout.session.completed')
  data: {
    object: {
      id: string;               // Session/subscription ID
      customer?: string;        // Customer ID
      status?: string;          // Status
      [key: string]: unknown;   // Other Stripe fields
    };
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

/**
 * Configuration file extension for subscription data
 * Extends ConfigFile from config-manager
 */
export interface SubscriptionConfig {
  subscription?: ProSubscription;
  stripeCheckoutSession?: StripeCheckoutSession;
}
