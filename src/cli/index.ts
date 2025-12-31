import { Command } from 'commander';
import { validateCommand } from './commands/validate.js';
import { generateCommand } from './commands/generate.js';
import { quotaCommand } from './commands/quota.js';
import { subscribeCommand } from './commands/subscribe.js';
import { examplesCommand } from './commands/examples.js';
import { docsCommand } from './commands/docs.js';
import { quickstartCommand } from './commands/quickstart.js';
import { getVersion } from './utils/version.js';

const program = new Command();

const version = getVersion();

program
  .name('chaos-gen')
  .description('AI-powered chaos testing data generator')
  .version(version, '-v, --version', 'output the version number');

// 注册 validate 命令
program
  .command('validate')
  .description('验证 JSON Schema 文件格式和有效性')
  .argument('<file>', 'JSON Schema 文件路径，或使用 "-" 从 stdin 读取')
  .addHelpText(
    'after',
    `
Examples:
  $ chaos-gen validate schema.json
  $ cat schema.json | chaos-gen validate -
  $ chaos-gen validate --help
`
  )
  .action(validateCommand);

// 注册 generate 命令
program
  .command('generate')
  .description('基于 JSON Schema 生成灾难测试数据')
  .argument('<file>', 'JSON Schema 文件路径，或使用 "-" 从 stdin 读取')
  .option('-c, --count <number>', '生成数据条数 (默认: 10, 范围: 1-100)', (val) => parseInt(val, 10), 10)
  .option('-o, --output <path>', '输出文件路径 (不指定时输出到 stdout)')
  .option('-q, --quiet', '静默模式：只输出 JSON 数据，不包含风险说明和统计信息')
  .option('-v, --verbose', '详细模式：输出详细日志信息到 stderr')
  .option('-f, --format <format>', '输出格式: json|csv|sql (默认: json)', 'json')
  .option('--categories <categories>', '过滤数据类别: boundary,injection,format (逗号分隔)')
  .option('--severity <severity>', '过滤严重性: high,medium,low (逗号分隔)')
  .option('--fields <fields>', '仅生成指定字段的数据 (逗号分隔)')
  .option('--table-name <name>', 'SQL 输出的表名 (默认: chaos_test_data)', 'chaos_test_data')
  .option('--seed <number>', '随机数种子，用于生成可重现的结果 (默认: 随机)', (val) => parseInt(val, 10))
  .option('--enhance', '启用语义增强生成 (可选)', false)
  .option('--api-key <key>', 'Pro 订阅的 API 密钥 (不建议，请使用 CHAOS_API_KEY 环境变量)')
  .addHelpText(
    'after',
    `
Examples:
  $ chaos-gen generate schema.json
  $ chaos-gen generate schema.json -c 20
  $ chaos-gen generate schema.json -o output.json
  $ chaos-gen generate schema.json --seed 12345      # 可重现的结果
  $ cat schema.json | chaos-gen generate - -q > data.json
  $ chaos-gen generate schema.json -v
  $ chaos-gen generate --help
`
  )
  .action(generateCommand);

// 注册 quota 命令
program
  .command('quota')
  .description('显示配额使用状态')
  .option('-f, --format <format>', '输出格式: text|json (默认: text)', 'text')
  .option('-v, --verbose', '显示详细信息 (包括缓存状态)')
  .addHelpText(
    'after',
    `
Examples:
  $ chaos-gen quota                   # 显示配额状态
  $ chaos-gen quota --verbose         # 显示详细信息
  $ chaos-gen quota --format json     # JSON 格式输出
  $ chaos-gen quota --help            # 显示帮助
`
  )
  .action((options) => quotaCommand({ format: options.format, verbose: options.verbose }));

// 注册 subscribe 命令
program
  .command('subscribe')
  .description('启用 Pro 订阅，获取每月 500 次生成配额')
  .addHelpText(
    'after',
    `
Examples:
  $ chaos-gen subscribe              # 启动 Stripe 结账
  $ chaos-gen subscribe --help       # 显示帮助

Features:
  • Monthly billing: $29/month
  • 500 generations per month
  • Priority support
  • Auto-renewal

Pricing:
  Plan: Chaos Generator Pro
  Price: $29.00 per month
  Billing: Monthly recurring

To view your subscription status:
  $ chaos-gen quota --verbose
`
  )
  .action(() => subscribeCommand());

// 注册 examples 命令
program
  .command('examples [name]')
  .description('显示 JSON Schema 的常见示例')
  .addHelpText(
    'after',
    `
Examples:
  $ chaos-gen examples                    # 显示所有示例
  $ chaos-gen examples "basic types"      # 显示特定示例的详情
  $ chaos-gen examples nested             # 显示嵌套结构示例
`
  )
  .action(examplesCommand);

// 注册 docs 命令
program
  .command('docs')
  .description('显示在线文档和帮助资源')
  .addHelpText(
    'after',
    `
Examples:
  $ chaos-gen docs                        # 显示文档链接和帮助资源
`
  )
  .action(docsCommand);

// 注册 quickstart 命令
program
  .command('quickstart')
  .description('🚀 快速开始：交互式引导生成第一个测试数据集')
  .addHelpText(
    'after',
    `
Examples:
  $ chaos-gen quickstart                  # 启动交互式引导

Features:
  • 选择预定义的数据类型模板
  • 自动生成和验证 Schema
  • 一键生成测试数据
  • 保存 Schema 供后续使用
`
  )
  .action(quickstartCommand);

// 添加主命令帮助文本
program.addHelpText(
  'after',
  `
General Examples:
  $ chaos-gen quickstart                # 🚀 快速开始 (推荐新用户)
  $ chaos-gen --version                 # Show version
  $ chaos-gen --help                    # Show this help
  $ chaos-gen validate --help           # Show validate command help
  $ chaos-gen generate --help           # Show generate command help
  $ chaos-gen quota --help              # Show quota command help
  $ chaos-gen subscribe --help          # Show subscribe command help
  $ chaos-gen examples                  # Show Schema examples
  $ chaos-gen docs                      # Show documentation links

Documentation: https://chaos-gen.dev/docs
GitHub: https://github.com/yourusername/chaos-gen
`
);

program.parse(process.argv);
