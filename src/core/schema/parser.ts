import { SchemaError } from '../../shared/errors/schema-error.js';
import type { Result } from '../../shared/types/result.types.js';

/**
 * 解析 JSON 内容
 * @param content - JSON 字符串
 * @param source - 数据源标识（文件路径或 "stdin"）
 * @returns Result 包含解析后的对象或错误
 */
export function parseJson(
  content: string,
  source: string
): Result<unknown, SchemaError> {
  // 处理空内容
  if (!content || content.trim() === '') {
    return {
      ok: false,
      error: SchemaError.jsonParseError('输入内容为空', source, undefined, content)
    };
  }

  try {
    const parsed = JSON.parse(content);
    return { ok: true, value: parsed };
  } catch (error) {
    if (error instanceof SyntaxError) {
      // 提取错误位置信息
      const position = extractErrorPosition(error.message, content);

      return {
        ok: false,
        error: SchemaError.jsonParseError(
          `JSON 语法错误: ${error.message}`,
          source,
          position,
          content
        )
      };
    }

    // 其他类型的错误
    return {
      ok: false,
      error: SchemaError.jsonParseError(
        `无法解析 JSON: ${(error as Error).message}`,
        source,
        undefined,
        content
      )
    };
  }
}

/**
 * 从 JSON.parse 错误消息中提取位置信息
 */
function extractErrorPosition(
  errorMessage: string,
  content: string
): { line?: number; column?: number } | undefined {
  // 尝试从错误消息中提取位置
  // JSON.parse 错误格式: "Unexpected token ... in JSON at position N"
  const positionMatch = errorMessage.match(/position (\d+)/);

  if (!positionMatch) {
    return undefined;
  }

  const position = parseInt(positionMatch[1], 10);

  // 计算行号和列号
  const beforeError = content.substring(0, position);
  const lines = beforeError.split('\n');
  const line = lines.length;
  const column = lines[lines.length - 1].length + 1;

  return { line, column };
}
