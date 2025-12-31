import type { FieldInfo } from '../../shared/types/schema.types.js';
import type { ChaosData } from '../../shared/types/chaos.types.js';
import type { Result } from '../../shared/types/result.types.js';
import { Ok, Err } from '../../shared/types/result.types.js';
import type { InjectionGenerationError, InjectionGenerationOptions } from './types.js';
import { InjectionGenerationErrorCode } from './types.js';
import {
  SQL_INJECTION_PAYLOADS,
  XSS_PAYLOADS,
  COMMAND_INJECTION_PAYLOADS,
  PATH_TRAVERSAL_PAYLOADS,
  FORMAT_ANOMALIES
} from './payload-library.js';

/**
 * 注入数据生成器
 * 生成各类注入攻击 payload 和格式异常数据
 */
export class InjectionDataGenerator {
  /**
   * 为给定字段生成所有注入类灾难数据
   * @param field 字段信息（包含类型和语义）
   * @param options 生成选项
   * @returns 注入数据数组
   */
  static generateInjectionData(
    field: FieldInfo,
    options?: InjectionGenerationOptions
  ): Result<ChaosData[], InjectionGenerationError> {
    try {
      // 只支持字符串类型
      if (field.type !== 'string') {
        return Err({
          code: InjectionGenerationErrorCode.INVALID_FIELD_TYPE,
          message: `注入攻击仅适用于字符串类型，当前字段类型: ${field.type}`,
          field: field.path
        });
      }

      const result: ChaosData[] = [];
      const opts: Required<InjectionGenerationOptions> = {
        includeFormatAnomalies: options?.includeFormatAnomalies ?? true,
        sqlPayloadCount: options?.sqlPayloadCount ?? 8,
        xssPayloadCount: options?.xssPayloadCount ?? 7,
        commandPayloadCount: options?.commandPayloadCount ?? 7
      };

      // 根据字段语义生成相关的 Payload
      const relevantCategories = this.selectRelevantPayloadCategories(field);

      // 生成 SQL 注入 Payload（如果字段相关）
      if (relevantCategories.includes('sql')) {
        result.push(
          ...this.generateSQLInjectionPayloads(field, opts.sqlPayloadCount)
        );
      }

      // 生成 XSS Payload（所有字符串字段都可能受到 XSS）
      result.push(
        ...this.generateXSSPayloads(field, opts.xssPayloadCount)
      );

      // 生成命令注入 Payload（如果字段相关）
      if (relevantCategories.includes('commandInjection')) {
        result.push(
          ...this.generateCommandInjectionPayloads(
            field,
            opts.commandPayloadCount
          )
        );
      }

      // 生成路径遍历 Payload（如果字段相关）
      if (relevantCategories.includes('pathTraversal')) {
        result.push(...this.generatePathTraversalPayloads(field));
      }

      // 生成格式异常数据
      if (opts.includeFormatAnomalies) {
        result.push(...this.generateFormatAnomalies(field));
      }

      return Ok(result);
    } catch (error) {
      return Err({
        code: InjectionGenerationErrorCode.UNKNOWN,
        message: `生成注入数据时出错: ${error instanceof Error ? error.message : String(error)}`,
        field: field.path
      });
    }
  }

  /**
   * 生成 SQL 注入 Payload
   */
  private static generateSQLInjectionPayloads(
    field: FieldInfo,
    count: number
  ): ChaosData[] {
    const result: ChaosData[] = [];
    const payloads = SQL_INJECTION_PAYLOADS.slice(0, count);

    for (const payload of payloads) {
      result.push({
        field: field.path,
        value: payload.value,
        category: 'injection',
        severity: 'high',
        description: `SQL 注入: ${payload.description}`,
        suggestion: '使用参数化查询（Prepared Statements）或 ORM 框架避免 SQL 注入',
        confidence: 0.95
      });
    }

    return result;
  }

  /**
   * 生成 XSS Payload
   */
  private static generateXSSPayloads(
    field: FieldInfo,
    count: number
  ): ChaosData[] {
    const result: ChaosData[] = [];
    const payloads = XSS_PAYLOADS.slice(0, count);

    for (const payload of payloads) {
      result.push({
        field: field.path,
        value: payload.value,
        category: 'injection',
        severity: 'high',
        description: `XSS 跨站脚本: ${payload.description}`,
        suggestion: '使用 HTML 转义库，实施内容安全策略（CSP），使用现代 JavaScript 框架',
        confidence: 0.9
      });
    }

    return result;
  }

  /**
   * 生成命令注入 Payload
   */
  private static generateCommandInjectionPayloads(
    field: FieldInfo,
    count: number
  ): ChaosData[] {
    const result: ChaosData[] = [];
    const payloads = COMMAND_INJECTION_PAYLOADS.slice(0, count);

    for (const payload of payloads) {
      result.push({
        field: field.path,
        value: payload.value,
        category: 'injection',
        severity: 'high',
        description: `命令注入: ${payload.description}`,
        suggestion: '避免使用 shell 命令拼接，使用参数化 API 执行系统命令',
        confidence: 0.92
      });
    }

    return result;
  }

  /**
   * 生成路径遍历 Payload
   */
  private static generatePathTraversalPayloads(field: FieldInfo): ChaosData[] {
    const result: ChaosData[] = [];

    for (const payload of PATH_TRAVERSAL_PAYLOADS) {
      result.push({
        field: field.path,
        value: payload.value,
        category: 'injection',
        severity: 'high',
        description: `路径遍历: ${payload.description}`,
        suggestion: '使用白名单验证，规范化文件路径，限制目录访问',
        confidence: 0.88
      });
    }

    return result;
  }

  /**
   * 生成格式异常数据
   */
  private static generateFormatAnomalies(field: FieldInfo): ChaosData[] {
    const result: ChaosData[] = [];

    for (const anomaly of FORMAT_ANOMALIES) {
      let severity: 'high' | 'medium' | 'low' = 'medium';

      // 根据异常类型调整严重性
      if (anomaly.anomalyType === 'typeMismatch') {
        severity = 'medium';
      } else if (anomaly.anomalyType === 'encodingIssue') {
        severity = anomaly.description.includes('空字节') ? 'high' : 'medium';
      } else {
        severity = 'low';
      }

      result.push({
        field: field.path,
        value: anomaly.value,
        category: 'format',
        severity,
        description: `格式异常: ${anomaly.description}`,
        suggestion: '验证输入类型和格式，使用适当的编码处理',
        confidence: 0.85
      });
    }

    return result;
  }

  /**
   * 根据字段路径和语义选择相关的 Payload 类别
   */
  private static selectRelevantPayloadCategories(
    field: FieldInfo
  ): Array<'sql' | 'xss' | 'commandInjection' | 'pathTraversal'> {
    const categories: Array<
      'sql' | 'xss' | 'commandInjection' | 'pathTraversal'
    > = [];
    const path = field.path.toLowerCase();
    const description = (field.description || '').toLowerCase();

    // SQL 注入：数据库查询字段
    // 包括所有可能用于数据库查询的字段
    if (
      path.includes('query') ||
      path.includes('search') ||
      path.includes('username') ||
      path.includes('user') ||
      path.includes('email') ||
      path.includes('password') ||
      path.includes('param') ||
      description.includes('query') ||
      description.includes('search') ||
      description.includes('database')
    ) {
      categories.push('sql');
    }

    // 命令注入：系统命令字段
    if (
      path.includes('cmd') ||
      path.includes('command') ||
      path.includes('exec') ||
      path.includes('shell') ||
      description.includes('command') ||
      description.includes('exec')
    ) {
      categories.push('commandInjection');
    }

    // 路径遍历：文件路径字段
    if (
      path.includes('path') ||
      path.includes('file') ||
      path.includes('dir') ||
      path.includes('directory') ||
      path.includes('filepath') ||
      description.includes('path') ||
      description.includes('file')
    ) {
      categories.push('pathTraversal');
    }

    // XSS：所有字符串字段都可能受到 XSS（已在主方法中处理）
    // 返回其他类别时，XSS 总是被包含

    return categories;
  }
}
