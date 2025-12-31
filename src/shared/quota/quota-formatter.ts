/**
 * Quota Formatter - Format quota status for display
 * Story 6.3 Implementation
 */

import chalk from 'chalk';
import type { QuotaStatus } from './quota-types.js';

/**
 * Quota formatter with progress bars, colors, and JSON output
 */
export class QuotaFormatter {
  /**
   * Progress bar configuration
   */
  private static readonly PROGRESS_BAR_LENGTH = 20;
  private static readonly FILLED_CHAR = '█';
  private static readonly EMPTY_CHAR = '░';

  /**
   * Format quota status with color-coded progress bar
   * Used for terminal display (default output)
   */
  static format(status: QuotaStatus): string {
    const progressBar = this.generateProgressBar(status.percentUsed);
    const tierLabel = this.formatTierLabel(status.tier);
    const resetInfo = this.formatResetDate(status.resetDate, status.tier);
    const warningBadge = this.getWarningBadge(status.warningLevel);

    let output = `${tierLabel}\n`;
    output += `${progressBar} ${status.percentUsed}%\n`;
    output += `${status.used}/${status.total} used • ${status.remaining} remaining\n`;
    output += resetInfo;

    if (warningBadge) {
      output += `\n${warningBadge}`;
    }

    return output;
  }

  /**
   * Format quota status as JSON (for --format json option)
   */
  static formatJson(status: QuotaStatus): string {
    const data = {
      tier: status.tier,
      used: status.used,
      total: status.total,
      remaining: status.remaining,
      percentage: status.percentUsed,
      isExhausted: status.isExhausted,
      warningLevel: status.warningLevel,
      resetDate: status.resetDate
    };

    return JSON.stringify(data, null, 2);
  }

  /**
   * Generate a color-coded progress bar
   * Color: Green (>50%), Yellow (20-50%), Red (<20%)
   */
  static generateProgressBar(percentage: number): string {
    // Validate and clamp percentage
    const validPercentage = Math.max(0, Math.min(100, Math.round(percentage)));

    const filled = Math.round((validPercentage / 100) * this.PROGRESS_BAR_LENGTH);
    const empty = Math.max(0, this.PROGRESS_BAR_LENGTH - filled);
    const bar = this.FILLED_CHAR.repeat(Math.max(0, filled)) + this.EMPTY_CHAR.repeat(empty);

    // Color coding based on percentage
    if (validPercentage < 20) {
      return chalk.red(`[${bar}]`);
    } else if (validPercentage < 50) {
      return chalk.yellow(`[${bar}]`);
    } else {
      return chalk.green(`[${bar}]`);
    }
  }

  /**
   * Format quota tier label with emoji and color
   */
  private static formatTierLabel(tier: 'free' | 'pro'): string {
    if (tier === 'pro') {
      return chalk.cyan('💎 Pro Tier Quota');
    } else {
      return chalk.gray('🔋 Free Tier Quota');
    }
  }

  /**
   * Format reset date with human-readable information
   */
  private static formatResetDate(resetDate: string, tier: 'free' | 'pro'): string {
    try {
      const resetDateTime = new Date(resetDate);
      const now = new Date();
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      let timeRemaining = '';

      if (tier === 'free') {
        // For free tier, calculate hours/minutes until reset
        if (resetDateTime <= tomorrow) {
          const msRemaining = resetDateTime.getTime() - now.getTime();
          if (msRemaining > 0) {
            const hoursRemaining = Math.floor(msRemaining / (1000 * 60 * 60));
            const minutesRemaining = Math.floor((msRemaining % (1000 * 60 * 60)) / (1000 * 60));

            if (hoursRemaining > 0) {
              timeRemaining = ` (${hoursRemaining}h ${minutesRemaining}m remaining)`;
            } else if (minutesRemaining > 0) {
              timeRemaining = ` (${minutesRemaining}m remaining)`;
            } else {
              timeRemaining = ` (Resets very soon)`;
            }
          }
        }
        const dateStr = this.formatDateForDisplay(resetDate, 'free');
        return chalk.dim(`Resets ${dateStr}${timeRemaining}`);
      } else {
        // For pro tier, show next month reset
        const dateStr = this.formatDateForDisplay(resetDate, 'pro');
        return chalk.dim(`Resets ${dateStr}`);
      }
    } catch (error) {
      return chalk.dim(`Resets: ${resetDate}`);
    }
  }

  /**
   * Format date for human-readable display
   */
  private static formatDateForDisplay(dateString: string, tier: 'free' | 'pro'): string {
    try {
      const date = new Date(dateString);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      // For free tier (daily reset)
      if (tier === 'free') {
        if (date.toISOString().split('T')[0] === today.toISOString().split('T')[0]) {
          return 'today';
        } else if (date.toISOString().split('T')[0] === tomorrow.toISOString().split('T')[0]) {
          return 'tomorrow';
        }
      }

      // For pro tier or other cases, use full date format
      const options: Intl.DateTimeFormatOptions = {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      };
      return date.toLocaleDateString('en-US', options);
    } catch (error) {
      return dateString;
    }
  }

  /**
   * Get warning badge based on warning level
   */
  private static getWarningBadge(warningLevel: 'none' | 'low' | 'critical'): string | null {
    if (warningLevel === 'critical') {
      return chalk.red('⚠️  WARNING: Quota is critically low. Please upgrade to Pro.');
    } else if (warningLevel === 'low') {
      return chalk.yellow('⚠  INFO: Quota is getting low.');
    }
    return null;
  }

  /**
   * Format quota warning message for generate command output
   */
  static formatWarningMessage(status: QuotaStatus): string | null {
    const percentage = status.percentUsed;

    if (percentage >= 95) {
      return chalk.red(
        `⚠️  CRITICAL: Your quota is at ${percentage}% (${status.remaining} remaining).\n` +
        `   Upgrade to Pro or your quota will be exhausted soon.`
      );
    } else if (percentage >= 80) {
      return chalk.yellow(
        `⚠  WARNING: Your quota is at ${percentage}% (${status.remaining} remaining).\n` +
        `   Consider upgrading to Pro for more quota.`
      );
    }

    return null;
  }

  /**
   * Get quota status summary (short format)
   */
  static formatSummary(status: QuotaStatus): string {
    const tierIcon = status.tier === 'pro' ? '💎' : '🔋';
    const bar = this.generateProgressBar(status.percentUsed);
    return `${tierIcon} ${bar} ${status.percentUsed}% ${status.used}/${status.total} (${status.remaining} remaining)`;
  }

  /**
   * Validate percentage (0-100)
   */
  static validatePercentage(percentage: number): number {
    return Math.max(0, Math.min(100, Math.round(percentage)));
  }

  /**
   * Get color based on percentage (for conditional formatting)
   */
  static getColorForPercentage(percentage: number): (text: string) => string {
    if (percentage < 20) {
      return chalk.red;
    } else if (percentage < 50) {
      return chalk.yellow;
    } else {
      return chalk.green;
    }
  }
}
