/**
 * docs 命令 - 显示文档和帮助资源
 * Story 5.4 实施
 */

import chalk from 'chalk';
import { SchemaHelpFormatter } from '../utils/schema-help.js';

/**
 * docs 命令处理函数
 */
export async function docsCommand(): Promise<void> {
  try {
    const help = SchemaHelpFormatter.formatDocsHelp();
    console.log(help);
    process.exit(0);
  } catch (error) {
    console.error(
      chalk.red(`✗ 错误: ${error instanceof Error ? error.message : String(error)}`)
    );
    process.exit(1);
  }
}
