/**
 * 警告系统 - 用于收集和输出运行时警告信息
 * @module shared/utils/warnings
 */

/**
 * 警告级别枚举
 */
export enum WarningLevel {
  /** 信息性提示 */
  INFO = 'INFO',
  /** 警告信息 */
  WARN = 'WARN'
}

/**
 * 警告信息接口
 */
export interface Warning {
  /** 警告级别 */
  level: WarningLevel;
  /** 警告消息 */
  message: string;
  /** 可选的上下文信息 */
  context?: Record<string, unknown>;
}

/**
 * 警告收集器类
 * 用于收集运行时产生的警告信息，并提供统一的输出接口
 */
export class WarningCollector {
  private warnings: Warning[] = [];

  /**
   * 添加一个警告
   * @param message - 警告消息
   * @param level - 警告级别，默认为 WARN
   * @param context - 可选的上下文信息
   */
  add(
    message: string,
    level: WarningLevel = WarningLevel.WARN,
    context?: Record<string, unknown>
  ): void {
    this.warnings.push({ level, message, context });
  }

  /**
   * 获取所有警告
   * @returns 警告数组的副本
   */
  getAll(): Warning[] {
    return [...this.warnings];
  }

  /**
   * 清除所有警告
   */
  clear(): void {
    this.warnings = [];
  }

  /**
   * 输出所有警告到指定流
   * @param stream - 输出流，默认为 process.stderr
   */
  output(stream: NodeJS.WriteStream = process.stderr): void {
    for (const warning of this.warnings) {
      const prefix = warning.level === WarningLevel.WARN ? '⚠' : 'ℹ';
      stream.write(`${prefix} ${warning.message}\n`);
    }
  }

  /**
   * 检查是否有警告
   * @returns 如果有警告返回 true
   */
  hasWarnings(): boolean {
    return this.warnings.length > 0;
  }
}

/**
 * 全局警告收集器实例
 */
let globalCollector = new WarningCollector();

/**
 * 获取全局警告收集器
 * @returns 全局警告收集器实例
 */
export function getWarningCollector(): WarningCollector {
  return globalCollector;
}

/**
 * 重置全局警告收集器
 * 清除现有警告并创建新的收集器实例
 */
export function resetWarningCollector(): void {
  globalCollector = new WarningCollector();
}
