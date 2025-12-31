/**
 * 确定性随机数生成器
 * 基于 LCG (Linear Congruential Generator) 算法
 * 用于生成可重现的随机数序列
 *
 * @module shared/utils/seeded-random
 */

/**
 * 线性同余随机数生成器
 * 使用 Park-Miller 算法的变体
 */
export class SeededRandom {
  private seed: number;
  private readonly a = 1103515245;  // LCG 乘数
  private readonly c = 12345;        // LCG 增量
  private readonly m = 2 ** 31;      // LCG 模数

  /**
   * 创建一个带种子的随机数生成器
   * @param seed - 随机数种子 (如果未提供，使用当前时间戳)
   */
  constructor(seed?: number) {
    this.seed = seed !== undefined ? seed : Date.now();
    // 确保 seed 在合理范围内
    this.seed = Math.abs(this.seed) % this.m;
  }

  /**
   * 生成下一个随机数 [0, 1)
   * @returns 0 到 1 之间的浮点数 (不包括 1)
   */
  next(): number {
    this.seed = (this.a * this.seed + this.c) % this.m;
    return this.seed / this.m;
  }

  /**
   * 生成指定范围内的随机整数 [min, max]
   * @param min - 最小值 (包含)
   * @param max - 最大值 (包含)
   * @returns 范围内的随机整数
   */
  nextInt(min: number, max: number): number {
    const range = max - min + 1;
    return Math.floor(this.next() * range) + min;
  }

  /**
   * 从数组中随机选择一个元素
   * @param array - 源数组
   * @returns 随机选择的元素
   */
  choice<T>(array: T[]): T {
    const index = this.nextInt(0, array.length - 1);
    return array[index];
  }

  /**
   * 打乱数组 (Fisher-Yates shuffle)
   * @param array - 要打乱的数组
   * @returns 打乱后的新数组
   */
  shuffle<T>(array: T[]): T[] {
    const result = [...array];
    for (let i = result.length - 1; i > 0; i--) {
      const j = this.nextInt(0, i);
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  /**
   * 获取当前种子值
   * @returns 当前种子值
   */
  getSeed(): number {
    return this.seed;
  }
}

/**
 * 全局随机数生成器实例
 */
let globalRandom: SeededRandom | null = null;

/**
 * 初始化全局随机数生成器
 * @param seed - 可选的种子值
 */
export function initGlobalRandom(seed?: number): void {
  globalRandom = new SeededRandom(seed);
}

/**
 * 获取全局随机数生成器
 * 如果未初始化，则使用默认种子初始化
 * @returns 全局随机数生成器实例
 */
export function getGlobalRandom(): SeededRandom {
  if (!globalRandom) {
    globalRandom = new SeededRandom();
  }
  return globalRandom;
}

/**
 * 重置全局随机数生成器
 */
export function resetGlobalRandom(): void {
  globalRandom = null;
}
