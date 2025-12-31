/**
 * Quota Types - Data structures for quota management
 * Story 6.1 & 6.3 Implementation
 */

/**
 * Device identification and quota storage
 */
export interface Device {
  /**
   * RFC 4122 v4 UUID
   */
  id: string;

  /**
   * When the device was created
   */
  createdAt: string; // ISO 8601

  /**
   * When the device registration expires (30 days from creation)
   */
  validUntil: string; // ISO 8601

  /**
   * Anonymous device (true for free users)
   */
  isAnonymous: boolean;
}

/**
 * Quota tier types
 */
export type QuotaTier = 'free' | 'pro';

/**
 * Quota status and usage information
 */
export interface QuotaStatus {
  /**
   * Quota tier: free (5/day) or pro (500/month)
   */
  tier: QuotaTier;

  /**
   * Number of generations used
   */
  used: number;

  /**
   * Total quota limit
   */
  total: number;

  /**
   * When the quota resets
   */
  resetDate: string; // ISO 8601

  /**
   * Percentage of quota used (0-100)
   */
  percentUsed: number;

  /**
   * Remaining quota count
   */
  remaining: number;

  /**
   * Whether quota is exhausted
   */
  isExhausted: boolean;

  /**
   * Warning level: none, low (<20%), critical (<10%)
   */
  warningLevel: 'none' | 'low' | 'critical';
}

/**
 * Quota update after generation
 */
export interface QuotaUpdate {
  /**
   * Number of quota units consumed
   */
  consumed: number;

  /**
   * New quota status after consumption
   */
  status: QuotaStatus;

  /**
   * Whether this exhausted the quota
   */
  exhaustedAfter: boolean;
}

/**
 * Pro subscription information (Story 6.4)
 */
export interface ProSubscription {
  status: 'active' | 'pending' | 'expired' | 'cancelled';
  stripeSessionId: string;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  createdAt: string; // ISO 8601
  expiresAt: string; // ISO 8601
  renewalReminderSent?: string; // ISO 8601
  deviceId: string;
  lastUpdated: string; // ISO 8601
}

/**
 * Stripe Checkout Session (Story 6.4)
 */
export interface StripeCheckoutSession {
  sessionId: string;
  url: string;
  customerId?: string;
  amount: number; // in cents
  currency: string;
  productId: string;
  createdAt: string; // ISO 8601
  expiresAt: string; // ISO 8601
}

/**
 * Configuration file structure
 */
export interface ConfigFile {
  /**
   * Device information
   */
  device?: Device;

  /**
   * API Key (optional, for pro users)
   */
  apiKey?: string;

  /**
   * Local quota cache
   */
  quotaCache?: {
    used: number;
    lastReset: string;
    cachedAt?: string; // ISO 8601 timestamp for TTL validation (Story 6.3)
  };

  /**
   * Pro subscription information (Story 6.4)
   */
  subscription?: ProSubscription;

  /**
   * Active Stripe checkout session (Story 6.4)
   */
  stripeCheckoutSession?: StripeCheckoutSession;
}
