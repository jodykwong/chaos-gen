// 字段语义识别 (Story 2.3)
// 实现三层优先级算法：format > pattern > description

import type { FieldInfo } from '../../shared/types/schema.types.js';
import type { FieldSemantics, FieldSemanticLabel } from './types.js';

/**
 * 字段语义标签的中英文对照表
 */
const SEMANTIC_LABELS: Record<FieldSemanticLabel, { zh: string; en: string }> = {
  email: { zh: '邮箱地址', en: 'Email Address' },
  url: { zh: '网址链接', en: 'URL/Link' },
  phone: { zh: '电话号码', en: 'Phone Number' },
  date: { zh: '日期时间', en: 'Date/Time' },
  age: { zh: '年龄', en: 'Age' },
  password: { zh: '密码', en: 'Password' },
  uuid: { zh: '唯一标识符', en: 'UUID' },
  ipv4: { zh: 'IPv4 地址', en: 'IPv4 Address' },
  ipv6: { zh: 'IPv6 地址', en: 'IPv6 Address' },
  generic: { zh: '通用字符串', en: 'Generic String' },
};

/**
 * 从 JSON Schema 字段识别其语义含义
 * 使用三层优先级算法：format > pattern > description
 *
 * @param field 字段信息
 * @returns 字段语义识别结果
 */
export function identifyFieldSemantics(field: FieldInfo): FieldSemantics {
  // 第 1 层：检查 format 字段（最可靠）
  const formatResult = tryIdentifyByFormat(field.constraints.format);
  if (formatResult) {
    return formatResult;
  }

  // 第 2 层：检查 pattern 字段（中等可靠）
  const patternResult = tryIdentifyByPattern(field.constraints.pattern);
  if (patternResult) {
    return patternResult;
  }

  // 第 3 层：检查 description 字段（可靠性较低）
  const descriptionResult = tryIdentifyByDescription(field.description);
  if (descriptionResult) {
    return descriptionResult;
  }

  // 默认：通用字段
  return {
    label: 'generic',
    confidence: 'low',
    source: 'default',
    reason: '未识别出特定语义，按通用字段处理',
  };
}

/**
 * 第 1 层：通过 format 字段识别
 * @param format JSON Schema format 字段值
 * @returns 识别结果，如果无法识别则返回 null
 */
function tryIdentifyByFormat(format: string | undefined): FieldSemantics | null {
  if (!format) return null;

  const formatLower = format.toLowerCase();

  switch (formatLower) {
    case 'email':
      return {
        label: 'email',
        confidence: 'high',
        source: 'format',
        reason: '通过 JSON Schema format: "email" 识别',
      };

    case 'uri':
    case 'url':
    case 'uri-reference':
      return {
        label: 'url',
        confidence: 'high',
        source: 'format',
        reason: `通过 JSON Schema format: "${format}" 识别`,
      };

    case 'phone':
    case 'tel':
      return {
        label: 'phone',
        confidence: 'high',
        source: 'format',
        reason: `通过 JSON Schema format: "${format}" 识别`,
      };

    case 'date':
    case 'time':
    case 'date-time':
    case 'datetime':
      return {
        label: 'date',
        confidence: 'high',
        source: 'format',
        reason: `通过 JSON Schema format: "${format}" 识别`,
      };

    case 'uuid':
    case 'guid':
      return {
        label: 'uuid',
        confidence: 'high',
        source: 'format',
        reason: `通过 JSON Schema format: "${format}" 识别`,
      };

    case 'ipv4':
      return {
        label: 'ipv4',
        confidence: 'high',
        source: 'format',
        reason: '通过 JSON Schema format: "ipv4" 识别',
      };

    case 'ipv6':
      return {
        label: 'ipv6',
        confidence: 'high',
        source: 'format',
        reason: '通过 JSON Schema format: "ipv6" 识别',
      };

    default:
      return null;
  }
}

/**
 * 第 2 层：通过 pattern 正则表达式识别
 * @param pattern JSON Schema pattern 字段值
 * @returns 识别结果，如果无法识别则返回 null
 */
function tryIdentifyByPattern(pattern: string | undefined): FieldSemantics | null {
  if (!pattern) return null;

  // Email 模式
  if (pattern.includes('@') && pattern.includes('\\.')) {
    return {
      label: 'email',
      confidence: 'medium',
      source: 'pattern',
      reason: `通过 pattern 正则表达式匹配 (pattern="${pattern}") 识别为 email`,
    };
  }

  // Phone 模式（常见的手机号或电话号码格式）
  // 例如: ^\d{3}-\d{4}-\d{4} 或 ^\d{10}$ 或 ^\d{3}\d{3}\d{4}$
  if (
    pattern.match(/\\d{3}[.-]?\d{3}[.-]?\d{4}/) ||
    pattern.match(/\^\\d{10}\$/) ||
    pattern.match(/\^\\d{3}\\d{3}\\d{4}\$/)
  ) {
    return {
      label: 'phone',
      confidence: 'medium',
      source: 'pattern',
      reason: `通过 pattern 正则表达式匹配 (pattern="${pattern}") 识别为 phone`,
    };
  }

  // UUID 模式
  if (pattern.includes('8-4-4-4-12') || pattern.includes('xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx')) {
    return {
      label: 'uuid',
      confidence: 'medium',
      source: 'pattern',
      reason: `通过 pattern 正则表达式匹配 (pattern="${pattern}") 识别为 uuid`,
    };
  }

  // IPv4 模式
  if (
    pattern.match(/\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}/) ||
    pattern.includes('0-255')
  ) {
    return {
      label: 'ipv4',
      confidence: 'medium',
      source: 'pattern',
      reason: `通过 pattern 正则表达式匹配 (pattern="${pattern}") 识别为 ipv4`,
    };
  }

  return null;
}

/**
 * 第 3 层：通过 description 字段关键词识别
 * @param description JSON Schema description 字段值
 * @returns 识别结果，如果无法识别则返回 null
 */
function tryIdentifyByDescription(description: string | undefined): FieldSemantics | null {
  if (!description) return null;

  const desc = description.toLowerCase();

  // Email 关键词
  if (desc.includes('email') || desc.includes('邮箱') || desc.includes('邮件')) {
    return {
      label: 'email',
      confidence: 'low',
      source: 'description',
      reason: `通过 description 关键词匹配 (description="${description}") 识别为 email`,
    };
  }

  // URL/Link 关键词
  if (
    desc.includes('url') ||
    desc.includes('链接') ||
    desc.includes('网址') ||
    desc.includes('网站') ||
    desc.includes('uri')
  ) {
    return {
      label: 'url',
      confidence: 'low',
      source: 'description',
      reason: `通过 description 关键词匹配 (description="${description}") 识别为 url`,
    };
  }

  // Phone 关键词
  if (
    desc.includes('phone') ||
    desc.includes('电话') ||
    desc.includes('手机') ||
    desc.includes('tel') ||
    desc.includes('mobile')
  ) {
    return {
      label: 'phone',
      confidence: 'low',
      source: 'description',
      reason: `通过 description 关键词匹配 (description="${description}") 识别为 phone`,
    };
  }

  // Date 关键词
  if (
    desc.includes('date') ||
    desc.includes('时间') ||
    desc.includes('日期') ||
    desc.includes('datetime') ||
    desc.includes('timestamp')
  ) {
    return {
      label: 'date',
      confidence: 'low',
      source: 'description',
      reason: `通过 description 关键词匹配 (description="${description}") 识别为 date`,
    };
  }

  // Age 关键词
  if (desc.includes('age') || desc.includes('年龄') || desc.includes('岁')) {
    return {
      label: 'age',
      confidence: 'low',
      source: 'description',
      reason: `通过 description 关键词匹配 (description="${description}") 识别为 age`,
    };
  }

  // Password 关键词
  if (
    desc.includes('password') ||
    desc.includes('密码') ||
    desc.includes('pass') ||
    desc.includes('pwd')
  ) {
    return {
      label: 'password',
      confidence: 'low',
      source: 'description',
      reason: `通过 description 关键词匹配 (description="${description}") 识别为 password`,
    };
  }

  // UUID 关键词
  if (
    desc.includes('uuid') ||
    desc.includes('唯一标识') ||
    desc.includes('guid') ||
    desc.includes('identifier')
  ) {
    return {
      label: 'uuid',
      confidence: 'low',
      source: 'description',
      reason: `通过 description 关键词匹配 (description="${description}") 识别为 uuid`,
    };
  }

  // IPv4/IPv6 关键词
  if (desc.includes('ip') || desc.includes('地址')) {
    if (desc.includes('ipv6') || desc.includes('v6')) {
      return {
        label: 'ipv6',
        confidence: 'low',
        source: 'description',
        reason: `通过 description 关键词匹配 (description="${description}") 识别为 ipv6`,
      };
    }
    if (desc.includes('ipv4') || desc.includes('v4')) {
      return {
        label: 'ipv4',
        confidence: 'low',
        source: 'description',
        reason: `通过 description 关键词匹配 (description="${description}") 识别为 ipv4`,
      };
    }
    // 默认 IPv4
    return {
      label: 'ipv4',
      confidence: 'low',
      source: 'description',
      reason: `通过 description 关键词匹配 (description="${description}") 识别为 ipv4`,
    };
  }

  return null;
}

/**
 * 获取语义标签的中英文标签
 * @param label 语义标签
 * @returns 中英文对照
 */
export function getSemanticLabel(label: FieldSemanticLabel): {
  zh: string;
  en: string;
} {
  return SEMANTIC_LABELS[label];
}
