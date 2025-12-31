/**
 * Graceful Shutdown Handler - 优雅退出处理
 * 支持 Ctrl+C 信号处理和错误码 130 的返回
 * Story 5.3 实施
 */

export interface ShutdownOptions {
  /**
   * 退出时是否输出消息
   */
  verbose?: boolean;
  /**
   * 自定义退出消息
   */
  exitMessage?: string;
}

/**
 * 优雅退出处理器
 * 用于处理 SIGINT（Ctrl+C）信号和其他退出场景
 */
export class GracefulShutdownHandler {
  private isShuttingDown = false;
  private shutdownCallbacks: (() => void | Promise<void>)[] = [];
  private readonly exitCode = 130; // SIGINT 对应的 Linux 退出码

  /**
   * 初始化信号处理
   */
  setupSignalHandlers(options: ShutdownOptions = {}): void {
    const { verbose = true, exitMessage = '用户取消操作' } = options;

    // 处理 SIGINT (Ctrl+C)
    process.on('SIGINT', async () => {
      if (this.isShuttingDown) {
        // 已经在关闭过程中，再按一次强制退出
        if (verbose) {
          process.stderr.write(
            '\n⚠ 强制退出 (请等待正在进行的操作完成)\n'
          );
        }
        process.exit(this.exitCode);
      }

      this.isShuttingDown = true;

      if (verbose) {
        process.stderr.write('\n⚠ ' + exitMessage + '\n');
      }

      try {
        // 执行所有注册的关闭回调
        for (const callback of this.shutdownCallbacks) {
          try {
            await callback();
          } catch (err) {
            // 忽略回调中的错误，确保继续关闭
            if (verbose) {
              process.stderr.write(
                `警告: 关闭回调执行失败: ${
                  err instanceof Error ? err.message : String(err)
                }\n`
              );
            }
          }
        }
      } catch (err) {
        if (verbose) {
          process.stderr.write(
            `错误: 关闭过程中出错: ${
              err instanceof Error ? err.message : String(err)
            }\n`
          );
        }
      }

      // 以错误码 130 退出（表示被信号中断）
      process.exit(this.exitCode);
    });

    // 处理 SIGTERM
    process.on('SIGTERM', async () => {
      if (this.isShuttingDown) {
        process.exit(this.exitCode);
      }

      this.isShuttingDown = true;

      if (verbose) {
        process.stderr.write('\n⚠ 收到终止信号，正在优雅关闭...\n');
      }

      try {
        for (const callback of this.shutdownCallbacks) {
          try {
            await callback();
          } catch (err) {
            // 忽略错误
          }
        }
      } finally {
        process.exit(this.exitCode);
      }
    });

    // 处理未捕获的异常
    process.on('uncaughtException', (error) => {
      if (verbose) {
        process.stderr.write(
          `\n✗ 未捕获的异常: ${error.message}\n`
        );
      }
      process.exit(1);
    });

    // 处理未拒绝的 Promise
    process.on('unhandledRejection', (reason) => {
      if (verbose) {
        process.stderr.write(
          `\n✗ 未处理的 Promise 拒绝: ${String(reason)}\n`
        );
      }
      process.exit(1);
    });
  }

  /**
   * 注册关闭时要执行的回调
   */
  onShutdown(callback: () => void | Promise<void>): void {
    this.shutdownCallbacks.push(callback);
  }

  /**
   * 检查是否正在关闭
   */
  isShutdown(): boolean {
    return this.isShuttingDown;
  }

  /**
   * 强制退出（用于错误情况）
   */
  forceExit(code: number = 1): never {
    process.exit(code);
  }
}

/**
 * 全局优雅退出处理器实例
 */
let globalHandler: GracefulShutdownHandler | null = null;

/**
 * 获取或创建全局优雅退出处理器
 */
export function getGracefulShutdownHandler(): GracefulShutdownHandler {
  if (!globalHandler) {
    globalHandler = new GracefulShutdownHandler();
  }
  return globalHandler;
}

/**
 * 初始化全局优雅退出处理
 */
export function initializeGracefulShutdown(
  options?: ShutdownOptions
): GracefulShutdownHandler {
  const handler = getGracefulShutdownHandler();
  handler.setupSignalHandlers(options);
  return handler;
}
