import { readFile } from 'fs/promises';
import chalk from 'chalk';
import { validateSchema } from '../../core/schema/validator.js';
import { parseJson } from '../../core/schema/parser.js';
import { FileError } from '../../shared/errors/file-error.js';
import { getWarningCollector, resetWarningCollector } from '../../shared/utils/warnings.js';
import { readStdinWithTimeout } from '../utils/stdin-reader.js';
import { ErrorFormatter } from '../utils/error-formatter.js';
import { DeviceManager } from '../../shared/config/device-manager.js';

/**
 * validate 命令的处理函数
 * @param filePath - 文件路径或 "-" 表示 stdin
 */
export async function validateCommand(filePath: string): Promise<void> {
  // 重置警告收集器
  resetWarningCollector();

  try {
    // 0. 初始化设备 ID（用于首次用户追踪）
    try {
      await DeviceManager.getOrCreateDevice();
    } catch (deviceError) {
      // 即使设备初始化失败，也继续验证
      // 这不是关键操作
    }

    // 1. 读取文件内容
    const content = await readFileContent(filePath);

    // 2. 解析 JSON
    const parseResult = parseJson(content, filePath);
    if (!parseResult.ok) {
      console.error(ErrorFormatter.format(parseResult.error, content));

      // 输出警告（如果有）
      const collector = getWarningCollector();
      if (collector.hasWarnings()) {
        collector.output(process.stderr);
      }

      process.exit(1);
    }

    // 3. 验证 Schema
    const validateResult = validateSchema(parseResult.value);
    if (!validateResult.ok) {
      console.error(ErrorFormatter.format(validateResult.error));

      // 输出警告（即使失败也可能有警告）
      const collector = getWarningCollector();
      if (collector.hasWarnings()) {
        collector.output(process.stderr);
      }

      process.exit(1);
    }

    // 4. 输出成功信息
    const { version, fieldCount } = validateResult.value;
    console.log(chalk.green(`✓ Schema 有效 (${version}, ${fieldCount} 个字段)`));

    // 输出警告（如果有）
    const collector = getWarningCollector();
    if (collector.hasWarnings()) {
      collector.output(process.stderr);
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

