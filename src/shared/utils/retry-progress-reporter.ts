/**
 * Retry Progress Reporter - 重试进度报告工具
 * 负责向用户显示重试过程的进度信息
 * Story 5.3 实施
 */

import chalk from 'chalk';

export interface RetryProgressOptions {
  /**
   * 是否启用彩色输出
   */
  colorize?: boolean;
  /**
   * 是否输出到 stderr（而不是 stdout）
   */
  useStderr?: boolean;
}

export class RetryProgressReporter {
  private colorize: boolean;
  private useStderr: boolean;

  constructor(options: RetryProgressOptions = {}) {
    this.colorize = options.colorize ?? true;
    this.useStderr = options.useStderr ?? true;
  }

  /**
   * 输出消息到控制台
   */
  private log(message: string): void {
    if (this.useStderr) {
      process.stderr.write(message + '\n');
    } else {
      console.log(message);
    }
  }

  /**
   * 报告网络错误（不重试）
   */
  reportNetworkError(errorMessage: string): void {
    if (this.colorize) {
      this.log(
        chalk.red.bold('✗ 网络连接失败\n') +
          chalk.yellow(errorMessage + '\n') +
          chalk.gray('提示: 请检查网络连接并重试')
      );
    } else {
      this.log(
        '✗ 网络连接失败\n' +
          errorMessage + '\n' +
          '提示: 请检查网络连接并重试'
      );
    }
  }

  /**
   * 报告重试开始
   */
  reportRetryStart(
    attempt: number,
    maxAttempts: number,
    reason: string
  ): void {
    const message = `⟳ 重试第 ${attempt}/${maxAttempts} 次 (${reason})`;

    if (this.colorize) {
      this.log(chalk.yellow(message));
    } else {
      this.log(message);
    }
  }

  /**
   * 报告重试中（正在等待退避延迟）
   */
  reportRetryWaiting(delayMs: number): void {
    const delaySeconds = (delayMs / 1000).toFixed(1);
    const message = `⏳ 等待 ${delaySeconds}s 后重试...`;

    if (this.colorize) {
      this.log(chalk.gray(message));
    } else {
      this.log(message);
    }
  }

  /**
   * 报告重试成功
   */
  reportRetrySuccess(): void {
    if (this.colorize) {
      this.log(chalk.green('✓ 重试成功'));
    } else {
      this.log('✓ 重试成功');
    }
  }

  /**
   * 报告重试全部失败
   */
  reportRetryFailed(maxAttempts: number, lastErrorMessage: string): void {
    const message =
      `✗ 已重试 ${maxAttempts} 次，所有重试均失败\n` +
      `最后错误: ${lastErrorMessage}\n` +
      `提示: 请检查服务状态并稍后重试`;

    if (this.colorize) {
      this.log(chalk.red.bold(message));
    } else {
      this.log(message);
    }
  }

  /**
   * 报告用户取消
   */
  reportUserCancellation(): void {
    if (this.colorize) {
      this.log(chalk.cyan('⚠ 用户取消操作'));
    } else {
      this.log('⚠ 用户取消操作');
    }
  }

  /**
   * 报告即将重试（带百分比进度）
   */
  reportRetryProgress(
    currentAttempt: number,
    totalAttempts: number
  ): void {
    const progress = Math.round(
      (currentAttempt / totalAttempts) * 100
    );
    const progressBar = this.createProgressBar(progress, 20);

    const message = `重试进度 [${progressBar}] ${progress}% (${currentAttempt}/${totalAttempts})`;

    if (this.colorize) {
      this.log(chalk.cyan(message));
    } else {
      this.log(message);
    }
  }

  /**
   * 创建进度条 ASCII 艺术
   */
  private createProgressBar(percentage: number, width: number): string {
    const filledWidth = Math.round((percentage / 100) * width);
    const filled = '█'.repeat(filledWidth);
    const empty = '░'.repeat(width - filledWidth);
    return filled + empty;
  }

  /**
   * 报告服务错误与重试策略
   */
  reportServerError(
    statusCode: number,
    maxRetries: number,
    currentAttempt: number
  ): void {
    const message =
      `⚠ 服务错误 (HTTP ${statusCode})\n` +
      `将自动重试: ${maxRetries - currentAttempt} 次剩余尝试`;

    if (this.colorize) {
      this.log(chalk.yellow(message));
    } else {
      this.log(message);
    }
  }

  /**
   * 报告将使用离线宽限期（如果有缓存的配额）
   */
  reportOfflineGracePeriod(remainingAttempts: number): void {
    const message =
      `✓ 使用离线宽限期\n` +
      `离线剩余配额: ${remainingAttempts} 次`;

    if (this.colorize) {
      this.log(chalk.green(message));
    } else {
      this.log(message);
    }
  }
}
