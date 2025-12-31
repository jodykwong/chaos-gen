/**
 * API Key Types - Data structures for API key authentication
 * Story 6.2 Implementation
 */

/**
 * API Key configuration from CLI, environment, or file
 */
export interface ApiKeyConfig {
  /**
   * The actual API key value
   */
  key: string;

  /**
   * Source of the API key (for logging and security decisions)
   */
  source: 'cli' | 'env' | 'file';
}

/**
 * Result of API key validation with backend
 */
export interface ApiKeyValidationResult {
  /**
   * Whether the API key is valid
   */
  isValid: boolean;

  /**
   * Account ID from backend (e.g., acc_xxxx)
   */
  accountId?: string;

  /**
   * Subscription tier: 'free' (anonymous) or 'pro' (authenticated)
   */
  tier: 'free' | 'pro';

  /**
   * Pro tier quota information
   */
  quota?: {
    /**
     * Monthly quota limit (500 for Pro)
     */
    monthly: number;

    /**
     * Number of generations already used this month
     */
    used: number;

    /**
     * Number of generations remaining
     */
    remaining: number;
  };

  /**
   * When the API key expires (ISO 8601)
   */
  expiresAt?: string;
}

/**
 * API Key authentication status for use in commands
 */
export interface ApiKeyAuth {
  /**
   * The API key value
   */
  key: string;

  /**
   * Format string (e.g., 'ck_xxx')
   */
  format: string;

  /**
   * Whether the key is valid
   */
  isValid: boolean;

  /**
   * Account ID if valid
   */
  accountId?: string;
}
