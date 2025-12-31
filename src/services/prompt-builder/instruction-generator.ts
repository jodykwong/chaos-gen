// 指令生成器 (Story 2.3)
// 为字段生成双语的灾难数据生成指令

import type { FieldInfo } from '../../shared/types/schema.types.js';
import type { ChaosDataType } from '../../shared/types/chaos.types.js';
import type { FieldSemanticLabel } from './types.js';
import { CHAOS_TYPE_DEFINITIONS } from './types.js';

/**
 * 为字段生成具体的数据生成指令（双语）
 *
 * @param field 字段信息
 * @param semanticLabel 字段的语义标签
 * @param chaosTypes 应该生成的灾难数据类型
 * @returns 中英文指令对象
 */
export function generateFieldInstructions(
  field: FieldInfo,
  semanticLabel: FieldSemanticLabel,
  chaosTypes: ChaosDataType[]
): { zh: string; en: string } {
  const zh = generateInstructionZh(field, semanticLabel, chaosTypes);
  const en = generateInstructionEn(field, semanticLabel, chaosTypes);

  return { zh, en };
}

/**
 * 生成中文指令
 */
function generateInstructionZh(
  field: FieldInfo,
  semanticLabel: FieldSemanticLabel,
  chaosTypes: ChaosDataType[]
): string {
  const lines: string[] = [];

  lines.push(`字段: ${field.path} (类型: ${field.type})`);

  // 添加字段约束信息
  if (field.constraints.minLength !== undefined || field.constraints.maxLength !== undefined) {
    lines.push(
      `  - 长度约束: ${field.constraints.minLength ?? '无'} ~ ${field.constraints.maxLength ?? '无'}`
    );
  }
  if (
    field.constraints.minimum !== undefined ||
    field.constraints.maximum !== undefined
  ) {
    lines.push(
      `  - 值约束: ${field.constraints.minimum ?? '无'} ~ ${field.constraints.maximum ?? '无'}`
    );
  }
  if (field.constraints.pattern) {
    lines.push(`  - 正则约束: ${field.constraints.pattern}`);
  }

  lines.push('');
  lines.push('灾难数据类型及示例:');

  // 为每个灾难数据类型生成指令
  for (const chaosType of chaosTypes) {
    const definition = CHAOS_TYPE_DEFINITIONS[chaosType];
    lines.push(`\n  ${chaosType.toUpperCase()}: ${definition.descriptionZh}`);

    // 根据字段类型和灾难数据类型生成具体示例
    const examples = generateExamplesZh(field, semanticLabel, chaosType);
    for (const example of examples) {
      lines.push(`    - ${example}`);
    }
  }

  lines.push('');
  lines.push('生成要求: 为上述每个灾难数据类型各生成至少一条数据');

  return lines.join('\n');
}

/**
 * 生成英文指令
 */
function generateInstructionEn(
  field: FieldInfo,
  semanticLabel: FieldSemanticLabel,
  chaosTypes: ChaosDataType[]
): string {
  const lines: string[] = [];

  lines.push(`Field: ${field.path} (Type: ${field.type})`);

  // 添加字段约束信息
  if (
    field.constraints.minLength !== undefined ||
    field.constraints.maxLength !== undefined
  ) {
    lines.push(
      `  - Length: ${field.constraints.minLength ?? 'N/A'} ~ ${field.constraints.maxLength ?? 'N/A'}`
    );
  }
  if (
    field.constraints.minimum !== undefined ||
    field.constraints.maximum !== undefined
  ) {
    lines.push(
      `  - Range: ${field.constraints.minimum ?? 'N/A'} ~ ${field.constraints.maximum ?? 'N/A'}`
    );
  }
  if (field.constraints.pattern) {
    lines.push(`  - Pattern: ${field.constraints.pattern}`);
  }

  lines.push('');
  lines.push('Chaos Data Types & Examples:');

  // 为每个灾难数据类型生成指令
  for (const chaosType of chaosTypes) {
    const definition = CHAOS_TYPE_DEFINITIONS[chaosType];
    lines.push(`\n  ${chaosType.toUpperCase()}: ${definition.descriptionEn}`);

    // 根据字段类型和灾难数据类型生成具体示例
    const examples = generateExamplesEn(field, semanticLabel, chaosType);
    for (const example of examples) {
      lines.push(`    - ${example}`);
    }
  }

  lines.push('');
  lines.push('Requirement: Generate at least one data item for each chaos type above');

  return lines.join('\n');
}

/**
 * 生成中文示例
 */
function generateExamplesZh(
  field: FieldInfo,
  semanticLabel: FieldSemanticLabel,
  chaosType: ChaosDataType
): string[] {
  const examples: string[] = [];

  if (field.type === 'string') {
    switch (semanticLabel) {
      case 'email':
        switch (chaosType) {
          case 'boundary':
            examples.push(
              '空字符串 ""',
              field.constraints.maxLength ? `${field.constraints.maxLength + 1} 字符的字符串` : '超长邮箱'
            );
            break;
          case 'format':
            examples.push(
              '缺少 @ 符号: "user.example.com"',
              '多个 @ 符号: "user@@example.com"',
              '缺少域名: "user@"',
              '点号位置错误: "@user.com"'
            );
            break;
          case 'injection':
            examples.push(
              "包含 SQL: \"user'; DROP TABLE users; --@example.com\"",
              '包含脚本: "user<script>alert(1)</script>@example.com"'
            );
            break;
          case 'semantic':
            examples.push(
              '格式正确但不存在: "nonexistent.user@example.com"',
              '已禁用的邮箱: "disabled@example.com"'
            );
            break;
          case 'null':
            examples.push('null', '""');
            break;
        }
        break;

      case 'url':
        switch (chaosType) {
          case 'boundary':
            examples.push(
              '空字符串 ""',
              '单个字符 "a"'
            );
            break;
          case 'format':
            examples.push(
              '缺少协议: "example.com"',
              '协议错误: "htp://example.com"',
              '缺少域名: "http://"',
              '无效字符: "http://exa mple.com"'
            );
            break;
          case 'injection':
            examples.push(
              'JavaScript 注入: "javascript:alert(1)"',
              '包含脚本标签: "http://example.com/<script>alert(1)</script>"'
            );
            break;
          case 'semantic':
            examples.push(
              '格式正确但不存在的域名: "http://nonexistent-domain-12345.com"',
              '被阻止的 URL: "http://malicious-site.example.com"'
            );
            break;
          case 'null':
            examples.push('null', '""');
            break;
        }
        break;

      case 'phone':
        switch (chaosType) {
          case 'boundary':
            examples.push(
              '空字符串 ""',
              '仅 1 位数字 "1"'
            );
            break;
          case 'format':
            examples.push(
              '缺少数字: "---"',
              '包含字母: "123-ABC-4567"',
              '数字不足: "123-45"',
              '符号错误: "123.456.7890"'
            );
            break;
          case 'injection':
            examples.push(
              "包含 SQL: \"123-456-7890'; DROP TABLE users; --\"",
              '包含脚本: "123-456-7890<script>alert(1)</script>"'
            );
            break;
          case 'null':
            examples.push('null', '""');
            break;
        }
        break;

      case 'age':
        switch (chaosType) {
          case 'boundary':
            examples.push('-1', '0', '151');
            break;
          case 'null':
            examples.push('null', '""');
            break;
        }
        break;

      default:
        // Generic 字符串
        switch (chaosType) {
          case 'boundary':
            examples.push(
              '空字符串 ""',
              field.constraints.maxLength ? `${field.constraints.maxLength + 1} 字符字符串` : '超长字符串'
            );
            break;
          case 'format':
            examples.push('特殊字符: "!@#$%^&*()"', '控制字符: "\\n\\r\\t"');
            break;
          case 'injection':
            examples.push("SQL 注入: \"'; DROP TABLE users; --\"", "脚本: \"<script>alert(1)</script>\"");
            break;
          case 'null':
            examples.push('null', '""');
            break;
        }
    }
  } else if (field.type === 'integer' || field.type === 'number') {
    switch (chaosType) {
      case 'boundary':
        if (field.constraints.minimum !== undefined) {
          examples.push(`最小值-1: ${(field.constraints.minimum as number) - 1}`);
        }
        if (field.constraints.maximum !== undefined) {
          examples.push(`最大值+1: ${(field.constraints.maximum as number) + 1}`);
        }
        examples.push('0', '-1', '999999999');
        break;
      case 'null':
        examples.push('null');
        break;
    }
  }

  return examples.length > 0 ? examples : ['(生成样本灾难数据)'];
}

/**
 * 生成英文示例
 */
function generateExamplesEn(
  field: FieldInfo,
  semanticLabel: FieldSemanticLabel,
  chaosType: ChaosDataType
): string[] {
  const examples: string[] = [];

  if (field.type === 'string') {
    switch (semanticLabel) {
      case 'email':
        switch (chaosType) {
          case 'boundary':
            examples.push(
              'empty string ""',
              field.constraints.maxLength ? `${field.constraints.maxLength + 1}-char string` : 'very long email'
            );
            break;
          case 'format':
            examples.push(
              'missing @ symbol: "user.example.com"',
              'multiple @ symbols: "user@@example.com"',
              'missing domain: "user@"',
              'invalid position: "@user.com"'
            );
            break;
          case 'injection':
            examples.push(
              "SQL injection: \"user'; DROP TABLE users; --@example.com\"",
              'script injection: "user<script>alert(1)</script>@example.com"'
            );
            break;
          case 'semantic':
            examples.push(
              'valid format but nonexistent: "nonexistent@example.com"',
              'disabled account: "disabled@example.com"'
            );
            break;
          case 'null':
            examples.push('null', '""');
            break;
        }
        break;

      case 'url':
        switch (chaosType) {
          case 'boundary':
            examples.push('empty string ""', 'single char "a"');
            break;
          case 'format':
            examples.push(
              'missing protocol: "example.com"',
              'wrong protocol: "htp://example.com"',
              'missing domain: "http://"',
              'invalid chars: "http://exa mple.com"'
            );
            break;
          case 'injection':
            examples.push(
              'JavaScript: "javascript:alert(1)"',
              'script tag: "http://example.com/<script>alert(1)</script>"'
            );
            break;
          case 'semantic':
            examples.push(
              'valid format but nonexistent: "http://nonexistent-12345.example.com"',
              'blocked URL: "http://malicious.example.com"'
            );
            break;
          case 'null':
            examples.push('null', '""');
            break;
        }
        break;

      case 'phone':
        switch (chaosType) {
          case 'boundary':
            examples.push('empty string ""', 'single digit "1"');
            break;
          case 'format':
            examples.push(
              'missing digits: "---"',
              'with letters: "123-ABC-4567"',
              'insufficient digits: "123-45"',
              'wrong separator: "123.456.7890"'
            );
            break;
          case 'injection':
            examples.push(
              "SQL: \"123-456-7890'; DROP TABLE users; --\"",
              'script: "123-456-7890<script>alert(1)</script>"'
            );
            break;
          case 'null':
            examples.push('null', '""');
            break;
        }
        break;

      case 'age':
        switch (chaosType) {
          case 'boundary':
            examples.push('-1', '0', '151');
            break;
          case 'null':
            examples.push('null', '""');
            break;
        }
        break;

      default:
        // Generic string
        switch (chaosType) {
          case 'boundary':
            examples.push(
              'empty string ""',
              field.constraints.maxLength ? `${field.constraints.maxLength + 1}-char string` : 'very long string'
            );
            break;
          case 'format':
            examples.push('special chars: "!@#$%^&*()"', 'control chars: "\\n\\r\\t"');
            break;
          case 'injection':
            examples.push("SQL: \"'; DROP TABLE users; --\"", "script: \"<script>alert(1)</script>\"");
            break;
          case 'null':
            examples.push('null', '""');
            break;
        }
    }
  } else if (field.type === 'integer' || field.type === 'number') {
    switch (chaosType) {
      case 'boundary':
        if (field.constraints.minimum !== undefined) {
          examples.push(`min - 1: ${(field.constraints.minimum as number) - 1}`);
        }
        if (field.constraints.maximum !== undefined) {
          examples.push(`max + 1: ${(field.constraints.maximum as number) + 1}`);
        }
        examples.push('0', '-1', '999999999');
        break;
      case 'null':
        examples.push('null');
        break;
    }
  }

  return examples.length > 0 ? examples : ['(generate sample chaos data)'];
}
