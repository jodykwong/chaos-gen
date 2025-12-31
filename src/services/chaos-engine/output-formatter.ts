import type { ChaosData } from '../../shared/types/chaos.types.js';
import type { FormatterOptions } from './types.js';

/**
 * 输出格式化器选项（扩展版）
 */
export interface FormatterOutputOptions extends FormatterOptions {
  // 静默模式：只输出数据，不包含元数据
  quiet?: boolean;
}

/**
 * 输出格式化器
 * 支持 JSON、CSV、SQL 三种输出格式
 */
export class OutputFormatter {
  /**
   * 格式化为 JSON（静默模式：只返回数据数组）
   */
  static formatAsJSONQuiet(data: ChaosData[]): string {
    // 静默模式：只输出数据值数组，不含 description、suggestion、confidence
    const quietData = data.map(item => ({
      field: item.field,
      value: item.value,
      category: item.category,
      severity: item.severity
    }));

    return JSON.stringify(quietData, null, 2);
  }

  /**
   * 格式化为 JSON
   */
  static formatAsJSON(
    data: ChaosData[],
    metadata?: Record<string, unknown>
  ): string {
    const output = {
      data,
      metadata: {
        total: data.length,
        generated: new Date().toISOString(),
        ...metadata
      }
    };

    return JSON.stringify(output, null, 2);
  }

  /**
   * 格式化为 CSV
   */
  static formatAsCSV(data: ChaosData[]): string {
    const headers = ['field', 'value', 'category', 'severity', 'description', 'suggestion', 'confidence'];
    const headerLine = headers.join(',');

    const dataLines = data.map(item =>
      [
        this.escapeCsvField(item.field),
        this.escapeCsvField(this.valueToCSVString(item.value)),
        this.escapeCsvField(item.category),
        this.escapeCsvField(item.severity),
        this.escapeCsvField(item.description),
        this.escapeCsvField(item.suggestion),
        this.escapeCsvField(item.confidence)
      ].join(',')
    );

    return [headerLine, ...dataLines].join('\n');
  }

  /**
   * 格式化为 CSV（静默模式：不含风险说明）
   */
  static formatAsCSVQuiet(data: ChaosData[]): string {
    const headers = ['field', 'value', 'category', 'severity'];
    const headerLine = headers.join(',');

    const dataLines = data.map(item =>
      [
        this.escapeCsvField(item.field),
        this.escapeCsvField(this.valueToCSVString(item.value)),
        this.escapeCsvField(item.category),
        this.escapeCsvField(item.severity)
      ].join(',')
    );

    return [headerLine, ...dataLines].join('\n');
  }

  /**
   * 格式化为 SQL INSERT 语句
   */
  static formatAsSQL(
    data: ChaosData[],
    tableName: string = 'chaos_test_data'
  ): string {
    const lines: string[] = [];

    // 添加注释头
    lines.push(`-- Generated chaos test data: ${new Date().toISOString()}`);
    lines.push(`-- Total records: ${data.length}`);
    lines.push('');

    // 生成 INSERT 语句
    for (const item of data) {
      const values = [
        `'${this.escapeSQL(item.field)}'`,
        `'${this.escapeSQL(JSON.stringify(item.value))}'`,
        `'${this.escapeSQL(item.category)}'`,
        `'${this.escapeSQL(item.severity)}'`,
        `'${this.escapeSQL(item.description)}'`,
        `'${this.escapeSQL(item.suggestion)}'`,
        item.confidence.toString()
      ];

      lines.push(`INSERT INTO ${tableName} (field, value, category, severity, description, suggestion, confidence) VALUES (${values.join(', ')});`);
    }

    return lines.join('\n');
  }

  /**
   * 格式化为 SQL INSERT 语句（静默模式：不含风险说明）
   */
  static formatAsSQLQuiet(
    data: ChaosData[],
    tableName: string = 'chaos_test_data'
  ): string {
    const lines: string[] = [];

    // 生成 INSERT 语句（无注释头）
    for (const item of data) {
      const values = [
        `'${this.escapeSQL(item.field)}'`,
        `'${this.escapeSQL(JSON.stringify(item.value))}'`,
        `'${this.escapeSQL(item.category)}'`,
        `'${this.escapeSQL(item.severity)}'`
      ];

      lines.push(`INSERT INTO ${tableName} (field, value, category, severity) VALUES (${values.join(', ')});`);
    }

    return lines.join('\n');
  }

  /**
   * 选择格式化器
   */
  static format(
    data: ChaosData[],
    options: FormatterOutputOptions,
    metadata?: Record<string, unknown>
  ): string {
    const { format = 'json', quiet = false, tableName = 'chaos_test_data' } = options;

    switch (format) {
      case 'json':
        return quiet
          ? this.formatAsJSONQuiet(data)
          : this.formatAsJSON(data, metadata);

      case 'csv':
        return quiet
          ? this.formatAsCSVQuiet(data)
          : this.formatAsCSV(data);

      case 'sql':
        return quiet
          ? this.formatAsSQLQuiet(data, tableName)
          : this.formatAsSQL(data, tableName);

      default:
        // 默认返回 JSON
        return quiet
          ? this.formatAsJSONQuiet(data)
          : this.formatAsJSON(data, metadata);
    }
  }

  /**
   * CSV 字段转义 (符合 RFC 4180 规范)
   *
   * RFC 4180 规定:
   * 1. 包含逗号、双引号、换行符(CRLF/LF)的字段必须用双引号括起来
   * 2. 字段内的双引号必须转义为两个双引号 ("")
   * 3. 字段可以包含换行符
   *
   * @private
   * @param field - 要转义的字段值
   * @returns 转义后的 CSV 字段
   */
  private static escapeCsvField(field: string | number | boolean | null | undefined): string {
    // 处理 null 和 undefined
    if (field === null || field === undefined) {
      return '';
    }

    // 转换为字符串
    const str = String(field);

    // 检查是否需要引号
    const needsQuotes =
      str.includes(',') ||      // 包含逗号
      str.includes('"') ||      // 包含双引号
      str.includes('\n') ||     // 包含换行符 (LF)
      str.includes('\r');       // 包含回车符 (CR)

    if (needsQuotes) {
      // 转义内部的双引号为两个双引号
      const escaped = str.replace(/"/g, '""');
      return `"${escaped}"`;
    }

    return str;
  }

  /**
   * 将复杂值转换为 CSV 安全的字符串
   * @private
   */
  private static valueToCSVString(value: unknown): string {
    if (value === null) {
      return 'null';
    }

    if (value === undefined) {
      return '';
    }

    // 对于对象和数组，使用 JSON.stringify
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }

    // 其他类型直接转字符串
    return String(value);
  }

  /**
   * SQL 字符串转义
   * @private
   */
  private static escapeSQL(str: string): string {
    return String(str).replace(/'/g, "''");
  }
}
