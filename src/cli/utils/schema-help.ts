/**
 * Schema Help Formatter - 格式化 Schema 帮助文本
 * Story 5.4 实施
 */

import chalk from 'chalk';
import { SchemaExamples, type SchemaExample } from '../../shared/utils/schema-examples.js';

export class SchemaHelpFormatter {
  /**
   * 生成示例命令的完整帮助文本
   */
  static formatExamplesHelp(): string {
    // @ts-ignore - kept for future use
    const examples = SchemaExamples.getAll();
    const lines: string[] = [];

    lines.push(chalk.bold.cyan('📚 Schema 示例库\n'));
    lines.push('可用的 Schema 示例展示常见的数据结构和验证规则。\n');

    lines.push(chalk.bold('按难度分类：\n'));
    lines.push('• 基础 (Basic): 简单的数据类型和属性');
    lines.push('• 中级 (Intermediate): 嵌套结构和复杂约束');
    lines.push('• 高级 (Advanced): 条件逻辑和依赖关系\n');

    lines.push(chalk.bold('可用示例：\n'));

    // 基础示例
    const basicExamples = SchemaExamples.getByDifficulty('basic');
    lines.push(chalk.yellow('基础示例：'));
    for (const example of basicExamples) {
      lines.push(`  • ${example.name}: ${example.description}`);
    }
    lines.push('');

    // 中级示例
    const intermediateExamples = SchemaExamples.getByDifficulty(
      'intermediate'
    );
    lines.push(chalk.yellow('中级示例：'));
    for (const example of intermediateExamples) {
      lines.push(`  • ${example.name}: ${example.description}`);
    }
    lines.push('');

    // 高级示例
    const advancedExamples = SchemaExamples.getByDifficulty('advanced');
    lines.push(chalk.yellow('高级示例：'));
    for (const example of advancedExamples) {
      lines.push(`  • ${example.name}: ${example.description}`);
    }
    lines.push('');

    lines.push(chalk.bold('使用示例：\n'));
    lines.push('查看特定示例的完整 Schema：');
    lines.push('  $ chaos-gen examples "Basic Types"');
    lines.push('  $ chaos-gen examples nested');
    lines.push('');

    lines.push('所有示例都支持离线查看，无需网络连接。');

    return lines.join('\n');
  }

  /**
   * 生成单个示例的详细信息
   */
  static formatExampleDetail(example: SchemaExample): string {
    const lines: string[] = [];

    lines.push(chalk.bold.green(`✓ ${example.name}`));
    lines.push(`难度: ${this.getDifficultyLabel(example.difficulty)}`);
    lines.push(`描述: ${example.description}`);
    lines.push(`用途: ${example.useCase}`);
    lines.push('');

    lines.push(chalk.bold('Schema 定义：'));
    lines.push('');
    lines.push(JSON.stringify(example.schema, null, 2));
    lines.push('');

    lines.push(chalk.bold('使用建议：'));
    lines.push(
      this.getUsageTips(example.name)
    );

    return lines.join('\n');
  }

  /**
   * 生成文档命令的帮助文本
   */
  static formatDocsHelp(): string {
    const lines: string[] = [];

    lines.push(chalk.bold.cyan('📖 文档和帮助资源\n'));

    lines.push(chalk.bold('在线文档：'));
    lines.push('  📄 完整文档');
    lines.push('    https://chaos-gen.dev/docs\n');

    lines.push('  📘 Schema 指南');
    lines.push('    https://chaos-gen.dev/docs/schemas\n');

    lines.push('  ⚙️  API 参考');
    lines.push('    https://chaos-gen.dev/docs/api\n');

    lines.push(chalk.bold('常见问题 (FAQ)：'));
    lines.push('  https://chaos-gen.dev/docs/faq\n');

    lines.push(chalk.bold('GitHub 仓库：'));
    lines.push('  🐙 Issues: https://github.com/chaos-gen/issues');
    lines.push('  📝 Discussions: https://github.com/chaos-gen/discussions');
    lines.push('  ⭐ 给我们一个 Star!\n');

    lines.push(chalk.bold('本地帮助命令：'));
    lines.push('  $ chaos-gen validate --help     # validate 命令帮助');
    lines.push('  $ chaos-gen generate --help     # generate 命令帮助');
    lines.push('  $ chaos-gen examples            # 查看示例');
    lines.push('  $ chaos-gen docs                # 查看此文档\n');

    lines.push(chalk.bold('快速开始：'));
    lines.push('  1. 创建一个 Schema 文件');
    lines.push('  2. 使用 validate 命令验证 Schema');
    lines.push('  3. 使用 generate 命令生成测试数据');
    lines.push('  4. 查看 examples 了解常见模式\n');

    return lines.join('\n');
  }

  /**
   * 生成帮助提示（当遇到错误时）
   */
  static formatErrorHint(errorType: string): string {
    const hints: Record<string, string> = {
      'invalid-schema':
        '💡 提示: 查看 Schema 示例学习如何创建有效的 Schema\n' +
        '  $ chaos-gen examples nested',

      'schema-validation-error':
        '💡 提示: 检查 Schema 是否符合 JSON Schema Draft-07 规范\n' +
        '  $ chaos-gen docs',

      'json-parse-error':
        '💡 提示: 确保 JSON 格式正确。查看示例了解预期的格式\n' +
        '  $ chaos-gen examples "basic types"',

      'file-not-found':
        '💡 提示: 检查文件路径是否正确，或使用 "-" 从 stdin 读取\n' +
        '  $ cat schema.json | chaos-gen validate -',

      'network-error':
        '💡 提示: 检查网络连接。本地示例无需网络即可使用\n' +
        '  $ chaos-gen examples'
    };

    return hints[errorType] || '';
  }

  /**
   * 获取难度标签
   */
  private static getDifficultyLabel(
    difficulty: 'basic' | 'intermediate' | 'advanced'
  ): string {
    const labels: Record<string, string> = {
      basic: chalk.green('基础 ★☆☆'),
      intermediate: chalk.yellow('中级 ★★☆'),
      advanced: chalk.red('高级 ★★★')
    };
    return labels[difficulty] || difficulty;
  }

  /**
   * 获取使用建议
   */
  private static getUsageTips(exampleName: string): string {
    const tips: Record<string, string> = {
      'Basic Types':
        '最适合初学者。从这个示例开始了解基本的 Schema 结构。\n' +
        '修改属性名称和类型以适应你的数据需求。',

      'With Constraints':
        '使用最小/最大值、长度限制和格式验证来确保数据质量。\n' +
        '这些约束将帮助生成更现实的测试数据。',

      'Nested Objects':
        '用于处理复杂的分层数据结构。注意嵌套对象的 required 字段。\n' +
        '适合表示用户配置文件、订单详情等。',

      'Conditional & Enums':
        '使用 enum 定义固定的选项值，使用 pattern 验证格式。\n' +
        '这对于状态字段、类型选择等非常有用。',

      Arrays:
        '定义数组和集合时，注意 minItems 和 maxItems 限制。\n' +
        'uniqueItems 确保数组中没有重复项。',

      Advanced:
        '这是最复杂的 Schema 示例，展示了 if/then/else 条件逻辑。\n' +
        '仅在需要根据其他字段的值来验证字段时使用。'
    };
    return tips[exampleName] || '查看文档了解更多使用建议。';
  }
}

/**
 * 生成推荐示例的建议
 */
export function suggestExampleForError(errorCode: string): string {
  return SchemaHelpFormatter.formatErrorHint(errorCode);
}
