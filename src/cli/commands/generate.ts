import { readFile, writeFile } from 'fs/promises';
import chalk from 'chalk';
import { parseJson } from '../../core/schema/parser.js';
import { ChaosDataGenerator, OutputFormatter } from '../../services/chaos-engine/index.js';
import type { GenerateCommandOptions, ChaosDataGenerationOptions } from '../../services/chaos-engine/types.js';
import type { FormatterOutputOptions } from '../../services/chaos-engine/output-formatter.js';
import { FileError } from '../../shared/errors/file-error.js';
import { readStdinWithTimeout } from '../utils/stdin-reader.js';
import { ErrorFormatter } from '../utils/error-formatter.js';
import { QuotaCalculator } from '../../shared/quota/quota-calculator.js';
import { QuotaFormatter } from '../../shared/quota/quota-formatter.js';
import { DeviceManager } from '../../shared/config/device-manager.js';
import { ApiKeyManager } from '../../shared/auth/api-key-manager.js';
import { ApiKeyValidator } from '../../shared/auth/api-key-validator.js';
import type { ApiKeyValidationResult } from '../../shared/auth/api-key-types.js';
import { getWarningCollector, resetWarningCollector } from '../../shared/utils/warnings.js';

/**
 * generate 命令的处理函数
 * @param filePath - JSON Schema 文件路径或 "-" 表示 stdin
 * @param options - 命令选项
 */
export async function generateCommand(
  filePath: string,
  options: GenerateCommandOptions
): Promise<void> {
  // 重置警告收集器
  resetWarningCollector();

  try {
    // 验证参数
    const validationError = validateOptions(options);
    if (validationError) {
      console.error(chalk.red('✗ 参数错误'));
      console.error(validationError);
      process.exit(1);
    }

    // 确定日志模式 (-q 优先级高于 -v)
    const logMode = determineLogMode(options);

    if (logMode === 'verbose') {
      console.error(chalk.cyan('📝 开始生成灾难测试数据...'));
    }

    // 0. 初始化设备 ID（用于首次用户追踪）
    try {
      await DeviceManager.getOrCreateDevice();
    } catch (deviceError) {
      // 即使设备初始化失败，也继续生成
      // 这不是关键操作
    }

    // 1. 读取 Schema 文件
    if (logMode === 'verbose') {
      console.error(chalk.gray(`  读取文件: ${filePath}`));
    }
    const content = await readFileContent(filePath);

    // 2. 解析 JSON Schema
    if (logMode === 'verbose') {
      console.error(chalk.gray('  解析 JSON Schema...'));
    }
    const parseResult = parseJson(content, filePath);
    if (!parseResult.ok) {
      console.error(ErrorFormatter.format(parseResult.error, content));
      process.exit(1);
    }

    if (logMode === 'verbose') {
      console.error(chalk.gray('  ✓ Schema 解析成功'));
    }

    // 2.1 加载和验证 API Key (如果提供了)
    let apiKeyAuth: ApiKeyValidationResult | null = null;
    const apiKeyConfig = await ApiKeyManager.loadApiKey(options.apiKey);

    if (apiKeyConfig) {
      if (logMode === 'verbose') {
        console.error(chalk.gray(`  加载 API Key (来源: ${apiKeyConfig.source})...`));
      }

      // 验证格式
      if (!ApiKeyValidator.validateFormat(apiKeyConfig.key)) {
        console.error(chalk.red('✗ API Key 格式无效'));
        console.error('期望格式: ck_[32位字母数字]');
        console.error('示例: ck_1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p');
        process.exit(1);
      }

      // 验证 API Key (格式和后端)
      const validationResult = await ApiKeyValidator.validateWithBackend(apiKeyConfig.key);
      if (!validationResult.ok) {
        console.error(chalk.red('✗ API Key 验证失败'));
        console.error(validationResult.error.message);
        process.exit(1);
      }

      apiKeyAuth = validationResult.value;

      if (logMode === 'verbose') {
        console.error(chalk.gray(`  ✓ API Key 验证成功 (账户: ${apiKeyAuth!.accountId})`));
      }
    }

    // 2.5 检查配额
    if (logMode === 'verbose') {
      console.error(chalk.gray('  检查使用配额...'));
    }

    // 如果有有效的 Pro API Key, 使用 Pro 配额
    if (apiKeyAuth && apiKeyAuth.tier === 'pro' && apiKeyAuth.quota) {
      const proQuotaAvailable = apiKeyAuth.quota.remaining > 0;
      if (!proQuotaAvailable) {
        console.error(chalk.red('✗ Pro 配额已用尽'));
        console.error(`已使用: ${apiKeyAuth.quota.used}/${apiKeyAuth.quota.monthly}`);
        console.error('');
        console.error('您的 Pro 配额已达到本月限制。');
        console.error('配额将在下月初重置。');
        process.exit(1);
      }

      if (logMode === 'verbose') {
        console.error(chalk.gray(`  ✓ Pro 配额可用 (剩余: ${apiKeyAuth.quota.remaining})`));
      }
    } else {
      // 使用免费配额 (5次/天)
      const quotaAvailable = await QuotaCalculator.isQuotaAvailable();
      if (!quotaAvailable) {
        const quotaStatus = await QuotaCalculator.getFreeQuotaStatus();
        console.error(chalk.red('✗ 配额已用尽'));
        console.error('');
        console.error('您的配额已达到今日限制。');
        console.error(QuotaCalculator.formatQuotaStatus(quotaStatus));
        console.error('');
        console.error('要继续使用，请升级到 Pro 版本：');
        console.error(chalk.blue('  https://chaos-gen.dev/upgrade'));
        process.exit(1);
      }

      if (logMode === 'verbose') {
        const quotaRemaining = await QuotaCalculator.getQuotaRemaining();
        console.error(chalk.gray(`  ✓ 免费配额可用 (剩余: ${quotaRemaining})`));
      }
    }

    // 3. 生成灾难数据
    if (logMode === 'verbose') {
      console.error(chalk.gray('  生成灾难数据...'));
    }
    const generationOptions = buildGenerationOptions(options);
    const generationResult = ChaosDataGenerator.generateChaosData(
      parseResult.value,
      generationOptions
    );

    if (!generationResult.ok) {
      console.error(ErrorFormatter.format(generationResult.error as unknown as Error));
      process.exit(1);
    }

    // 4. 消耗配额
    if (logMode === 'verbose') {
      console.error(chalk.gray('  记录配额使用...'));
    }

    try {
      const quotaUpdate = await QuotaCalculator.consumeQuota();

      if (logMode === 'verbose') {
        console.error(chalk.gray(`  ✓ 配额已消耗 (剩余: ${quotaUpdate.status.remaining})`));
      }

      if (quotaUpdate.exhaustedAfter && logMode !== 'quiet') {
        console.error('');
        console.error(chalk.yellow('⚠ 提示: 您的今日配额即将用尽'));
        console.error(chalk.gray('  升级到 Pro 版本获取无限配额：https://chaos-gen.dev/upgrade'));
      }

      // 显示配额警告（80% 和 95% 时）
      const warningMessage = QuotaFormatter.formatWarningMessage(quotaUpdate.status);
      if (warningMessage && logMode !== 'quiet') {
        console.error('');
        console.error(warningMessage);
      }
    } catch (quotaError) {
      // 即使配额消耗失败，也不应该中断数据生成，只记录日志
      if (logMode === 'verbose') {
        console.error(chalk.gray('  ⚠ 配额记录失败（但数据已生成）'));
      }
    }

    // 5. 格式化输出
    const { data, summary } = generationResult.value;
    if (logMode === 'verbose') {
      console.error(chalk.gray(`  ✓ 生成完成，共 ${data.length} 条数据`));
    }

    const formatterOptions = buildFormatterOptions(options);
    const formattedOutput = OutputFormatter.format(data, formatterOptions, {
      summary
    });

    // 6. 输出结果
    if (options.output) {
      // 写入文件
      if (logMode === 'verbose') {
        console.error(chalk.gray(`  写入文件: ${options.output}`));
      }
      await writeFile(options.output, formattedOutput, 'utf-8');

      // 非静默模式输出确认信息
      if (logMode !== 'quiet') {
        console.log(chalk.green(`✓ 灾难数据已写入文件: ${options.output}`));
        console.log(chalk.gray(`  总数据量: ${data.length}`));
        console.log(chalk.gray(`  边界值: ${summary.categories.boundary}`));
        console.log(chalk.gray(`  注入数据: ${summary.categories.injection}`));
        console.log(chalk.gray(`  格式异常: ${summary.categories.format}`));
      }
    } else {
      // 输出到 stdout
      console.log(formattedOutput);
    }

    // 输出警告（仅在非 quiet 模式）
    const collector = getWarningCollector();
    if (collector.hasWarnings() && logMode !== 'quiet') {
      collector.output(process.stderr);
    }

    if (logMode === 'verbose') {
      console.error(chalk.green('✓ 完成'));
    }

    process.exit(0);
  } catch (error) {
    if (error instanceof FileError) {
      console.error(ErrorFormatter.format(error));

      // 输出警告（如果有）
      const collector = getWarningCollector();
      if (collector.hasWarnings()) {
        collector.output(process.stderr);
      }

      process.exit(1);
    }

    // 未预期的错误
    console.error(ErrorFormatter.format(error as Error));

    // 输出警告（如果有）
    const collector = getWarningCollector();
    if (collector.hasWarnings()) {
      collector.output(process.stderr);
    }

    process.exit(1);
  }
}

/**
 * 验证命令行选项
 */
function validateOptions(options: GenerateCommandOptions): string | null {
  // 验证 count 参数范围
  if (options.count !== undefined) {
    if (!Number.isInteger(options.count) || options.count < 1 || options.count > 100) {
      return `count 参数必须是 1-100 之间的整数，收到: ${options.count}`;
    }
  }

  return null;
}

/**
 * 确定日志模式
 * -q (quiet) 优先级最高，其次是 -v (verbose)，默认是 normal
 */
function determineLogMode(options: GenerateCommandOptions): 'quiet' | 'verbose' | 'normal' {
  if (options.quiet) {
    return 'quiet';
  }
  if (options.verbose) {
    return 'verbose';
  }
  return 'normal';
}

/**
 * 读取文件内容或 stdin
 */
async function readFileContent(filePath: string): Promise<string> {
  if (filePath === '-') {
    return readStdinWithTimeout(5000);
  }

  try {
    return await readFile(filePath, 'utf-8');
  } catch (error) {
    const nodeError = error as NodeJS.ErrnoException;

    if (nodeError.code === 'ENOENT') {
      throw FileError.notFound(filePath);
    }

    if (nodeError.code === 'EACCES') {
      throw FileError.readError(filePath, '权限被拒绝，无法读取文件');
    }

    throw FileError.readError(filePath, nodeError.message || '未知原因');
  }
}

/**
 * 从命令行选项构建生成选项
 */
function buildGenerationOptions(options: GenerateCommandOptions): ChaosDataGenerationOptions {
  const result: ChaosDataGenerationOptions = {};

  // 解析类别过滤
  if (options.categories && typeof options.categories === 'string') {
    result.categories = options.categories
      .split(',')
      .map(c => c.trim())
      .filter(c => ['boundary', 'injection', 'format'].includes(c)) as any[];
  }

  // 解析严重性过滤
  if (options.severity && typeof options.severity === 'string') {
    result.severity = options.severity
      .split(',')
      .map(s => s.trim())
      .filter(s => ['high', 'medium', 'low'].includes(s)) as any[];
  }

  // 解析字段过滤
  if (options.fields && typeof options.fields === 'string') {
    result.fields = options.fields
      .split(',')
      .map(f => f.trim())
      .filter(f => f.length > 0);
  }

  // 设置生成数据条数（count）
  if (options.count && typeof options.count === 'number') {
    result.limit = Math.min(100, Math.max(1, options.count));
  }

  // 设置随机数种子
  if (options.seed !== undefined && typeof options.seed === 'number') {
    result.seed = options.seed;
  }

  return result;
}

/**
 * 从命令行选项构建格式化选项
 */
function buildFormatterOptions(options: GenerateCommandOptions): FormatterOutputOptions {
  const format = (options.format || 'json') as 'json' | 'csv' | 'sql';

  return {
    format,
    tableName: options.tableName || 'chaos_test_data',
    quiet: options.quiet || false
  };
}

