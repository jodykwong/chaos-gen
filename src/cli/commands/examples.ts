/**
 * examples 命令 - 显示 Schema 示例
 * Story 5.4 实施
 */

import chalk from 'chalk';
import { SchemaExamples } from '../../shared/utils/schema-examples.js';
import { SchemaHelpFormatter } from '../utils/schema-help.js';

/**
 * examples 命令处理函数
 * @param exampleName - 可选的示例名称，不提供时显示所有示例列表
 */
export async function examplesCommand(exampleName?: string): Promise<void> {
  try {
    if (!exampleName) {
      // 显示所有可用示例的列表
      const help = SchemaHelpFormatter.formatExamplesHelp();
      console.log(help);
      process.exit(0);
    }

    // 查找特定示例
    const example = SchemaExamples.getExample(exampleName);

    if (!example) {
      // 示例不存在，显示错误和提示
      console.error(
        chalk.red(`✗ 找不到示例: "${exampleName}"`)
      );
      console.error('');

      // 显示可用的示例
      const available = SchemaExamples.getAll()
        .map((e) => e.name)
        .join(', ');
      console.error(chalk.yellow(`可用示例: ${available}`));
      console.error('');
      console.error('提示: 使用 "chaos-gen examples" 查看所有示例');
      process.exit(1);
    }

    // 显示示例详情
    const detail = SchemaHelpFormatter.formatExampleDetail(example);
    console.log(detail);
    process.exit(0);
  } catch (error) {
    console.error(
      chalk.red(`✗ 错误: ${error instanceof Error ? error.message : String(error)}`)
    );
    process.exit(1);
  }
}
