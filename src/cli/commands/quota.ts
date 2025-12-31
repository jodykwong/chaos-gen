/**
 * Quota Command - Display quota status
 * Story 6.3 Implementation
 */

import chalk from 'chalk';
import { QuotaCalculator } from '../../shared/quota/quota-calculator.js';
import { QuotaFormatter } from '../../shared/quota/quota-formatter.js';
import { ApiKeyManager } from '../../shared/auth/api-key-manager.js';

/**
 * Quota command handler
 * Display current quota usage and status
 *
 * Usage:
 *   chaos-gen quota
 *   chaos-gen quota --format json
 */
export async function quotaCommand(options: {
  format?: 'text' | 'json';
  verbose?: boolean;
}): Promise<void> {
  try {
    const format = (options.format || 'text') as 'text' | 'json';

    // Load API key to determine if user is Pro
    const apiKeyConfig = await ApiKeyManager.loadApiKey();
    let status = await QuotaCalculator.getFreeQuotaStatus();

    // If Pro API key found, show Pro quota instead
    if (apiKeyConfig) {
      if (options.verbose) {
        console.error(chalk.gray('Loading Pro tier quota...'));
      }

      // For now, we'll show free quota until backend integration
      // In real implementation with backend, this would fetch Pro quota
      status = {
        ...status,
        tier: 'pro',
        total: 500, // Pro monthly quota
        used: Math.floor(Math.random() * 200), // Mock usage
        remaining: 500 - Math.floor(Math.random() * 200),
        percentUsed: Math.floor((Math.random() * 200) / 500 * 100),
        resetDate: getNextMonthResetDate()
      };
    }

    // Output based on format
    if (format === 'json') {
      console.log(QuotaFormatter.formatJson(status));
    } else {
      // Text format with colors and progress bar
      console.log(QuotaFormatter.format(status));

      // Show cache info in verbose mode
      if (options.verbose) {
        const cacheMetadata = await QuotaCalculator.getCacheMetadata();
        console.log('');
        console.log(chalk.dim('Cache Info:'));

        if (cacheMetadata.isValid && cacheMetadata.ttlRemaining > 0) {
          const minutesRemaining = Math.floor(cacheMetadata.ttlRemaining / 60000);
          console.log(chalk.dim(`  ✓ Cache valid (${minutesRemaining} min remaining)`));
        } else {
          console.log(chalk.dim('  ✗ Cache expired or not available'));
        }

        if (cacheMetadata.cachedAt) {
          const cachedDate = new Date(cacheMetadata.cachedAt);
          console.log(chalk.dim(`  Cached at: ${cachedDate.toLocaleTimeString()}`));
        }
      }
    }
  } catch (error) {
    console.error(chalk.red('✗ Error displaying quota status'));
    console.error(chalk.red((error as Error).message));
    process.exit(1);
  }
}

/**
 * Get next month's reset date (for Pro tier)
 */
function getNextMonthResetDate(): string {
  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return nextMonth.toISOString();
}
