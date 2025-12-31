/**
 * Error Catalog - Maps error codes to suggestions and documentation links
 * Implements RFC 7807 Problem Details for HTTP APIs with additional metadata
 */

export interface ErrorMetadata {
  /** 错误代码 */
  code: string;
  /** 简短的错误标题 */
  title: string;
  /** 修复建议 - 具体可执行的指导 */
  suggestion: string;
  /** 文档链接 - https://chaos-gen.dev/docs/errors/{error-code} */
  documentation: string;
  /** HTTP 状态码 */
  status: number;
}

/**
 * 错误代码到元数据的映射
 * 包含所有已知的错误类型的建议和文档链接
 */
export const ERROR_CATALOG: Record<string, ErrorMetadata> = {
  // Schema 解析错误
  'json-parse-error': {
    code: 'json-parse-error',
    title: 'JSON 解析错误',
    suggestion:
      '请检查 JSON 格式是否正确。常见问题包括：\n' +
      '  1. 字符串必须使用双引号 (")\n' +
      '  2. 检查是否缺少或多余的逗号\n' +
      '  3. 检查括号和中括号是否匹配\n' +
      '  4. 避免在 JSON 中使用注释',
    documentation: 'https://chaos-gen.dev/docs/errors/json-parse-error',
    status: 400
  },

  'schema-validation-error': {
    code: 'schema-validation-error',
    title: 'Schema 验证错误',
    suggestion:
      '请验证您的 JSON Schema 格式。常见问题包括：\n' +
      '  1. 必须有 "type" 字段定义对象类型\n' +
      '  2. 检查字段名是否拼写正确\n' +
      '  3. 约束条件必须匹配字段类型（如 string 字段不能有 minimum）\n' +
      '  4. 嵌套对象必须正确定义 "properties"',
    documentation: 'https://chaos-gen.dev/docs/errors/schema-validation-error',
    status: 400
  },

  'schema-empty': {
    code: 'schema-empty',
    title: 'Schema 为空',
    suggestion:
      'Schema 必须至少定义一个字段。示例：\n' +
      '{\n' +
      '  "type": "object",\n' +
      '  "properties": {\n' +
      '    "name": { "type": "string" }\n' +
      '  }\n' +
      '}',
    documentation: 'https://chaos-gen.dev/docs/errors/schema-empty',
    status: 400
  },

  'schema-invalid': {
    code: 'schema-invalid',
    title: '无效的 Schema',
    suggestion:
      '您的 Schema 定义有问题。请确保：\n' +
      '  1. 遵循 JSON Schema Draft-04/06/07 规范\n' +
      '  2. 所有字段类型都被正确定义\n' +
      '  3. 约束条件（minimum, maxLength 等）的值有效',
    documentation: 'https://chaos-gen.dev/docs/errors/schema-invalid',
    status: 400
  },

  'invalid-schema': {
    code: 'invalid-schema',
    title: 'Schema 格式错误',
    suggestion:
      '请检查 Schema 的以下方面：\n' +
      '  1. 根对象必须有 "type": "object"\n' +
      '  2. 必须定义 "properties" 字段\n' +
      '  3. 每个属性必须有 "type" 字段\n' +
      '  4. 可选约束：minLength, maxLength, minimum, maximum, pattern, enum, format',
    documentation: 'https://chaos-gen.dev/docs/errors/invalid-schema',
    status: 400
  },

  // 文件错误
  'file-not-found': {
    code: 'file-not-found',
    title: '文件未找到',
    suggestion:
      '请检查文件路径是否正确。您可以：\n' +
      '  1. 验证文件在指定目录中存在\n' +
      '  2. 检查文件路径的拼写\n' +
      '  3. 使用绝对路径代替相对路径\n' +
      '  4. 确保有读取文件的权限',
    documentation: 'https://chaos-gen.dev/docs/errors/file-not-found',
    status: 404
  },

  'file-read-error': {
    code: 'file-read-error',
    title: '文件读取错误',
    suggestion:
      '无法读取文件。可能的原因：\n' +
      '  1. 文件权限不足（需要读权限）\n' +
      '  2. 文件正被其他程序使用\n' +
      '  3. 文件系统出错\n' +
      '请验证文件权限并重试。',
    documentation: 'https://chaos-gen.dev/docs/errors/file-read-error',
    status: 500
  },

  'file-write-error': {
    code: 'file-write-error',
    title: '文件写入错误',
    suggestion:
      '无法写入文件。可能的原因：\n' +
      '  1. 目录不存在或权限不足\n' +
      '  2. 磁盘空间不足\n' +
      '  3. 文件被其他程序使用\n' +
      '请检查目录权限和磁盘空间后重试。',
    documentation: 'https://chaos-gen.dev/docs/errors/file-write-error',
    status: 500
  },

  // AI 服务错误
  'ai-service-unavailable': {
    code: 'ai-service-unavailable',
    title: 'AI 服务暂时不可用',
    suggestion:
      'DeepSeek API 服务暂时无法访问。请：\n' +
      '  1. 检查网络连接\n' +
      '  2. 验证 API Key 是否有效\n' +
      '  3. 稍后重试（系统会自动重试最多 3 次）\n' +
      '  4. 联系支持团队了解服务状态',
    documentation: 'https://chaos-gen.dev/docs/errors/ai-service-unavailable',
    status: 503
  },

  'ai-timeout': {
    code: 'ai-timeout',
    title: 'AI 服务超时',
    suggestion:
      'AI 服务响应超时。请：\n' +
      '  1. 检查网络连接质量\n' +
      '  2. 尝试减少生成数据的数量（-c 参数）\n' +
      '  3. 稍后重试\n' +
      '  4. 如果持续失败，请报告问题',
    documentation: 'https://chaos-gen.dev/docs/errors/ai-timeout',
    status: 504
  },

  'ai-invalid-response': {
    code: 'ai-invalid-response',
    title: 'AI 响应格式错误',
    suggestion:
      'AI 服务返回了意外的响应格式。请：\n' +
      '  1. 检查您的 API Key 是否正确\n' +
      '  2. 验证 Schema 是否有效\n' +
      '  3. 稍后重试\n' +
      '  4. 如果问题持续，请联系支持',
    documentation: 'https://chaos-gen.dev/docs/errors/ai-invalid-response',
    status: 502
  },

  // 网络错误
  'network-error': {
    code: 'network-error',
    title: '网络连接错误',
    suggestion:
      '无法连接到 AI 服务。请：\n' +
      '  1. 检查互联网连接\n' +
      '  2. 尝试禁用 VPN 或代理\n' +
      '  3. 检查防火墙设置\n' +
      '  4. 验证 DNS 设置是否正常',
    documentation: 'https://chaos-gen.dev/docs/errors/network-error',
    status: 503
  },

  // 配额错误
  'quota-exceeded': {
    code: 'quota-exceeded',
    title: '配额已超出',
    suggestion:
      '您已超出今日免费配额。请：\n' +
      '  1. 执行 "chaos quota status" 查看您的配额\n' +
      '  2. 升级到 Pro 订阅获得 500次/月 的额度\n' +
      '  3. 等待配额在次日重置（仅限免费用户）\n' +
      '  4. 执行 "chaos subscribe" 升级',
    documentation: 'https://chaos-gen.dev/docs/errors/quota-exceeded',
    status: 403
  },

  'invalid-api-key': {
    code: 'invalid-api-key',
    title: 'API Key 无效',
    suggestion:
      '您的 API Key 无效或已过期。请：\n' +
      '  1. 检查 CHAOS_API_KEY 环境变量设置是否正确\n' +
      '  2. 访问 https://chaos-gen.dev/account 获取新的 API Key\n' +
      '  3. 确保 API Key 格式正确（以 cg_live_ 或 cg_test_ 开头）\n' +
      '  4. 如果是环境变量，重启终端使其生效',
    documentation: 'https://chaos-gen.dev/docs/errors/invalid-api-key',
    status: 401
  },

  // 通用错误
  'unknown-error': {
    code: 'unknown-error',
    title: '未知错误',
    suggestion:
      '发生了意外的错误。请：\n' +
      '  1. 查看完整的错误日志了解详情\n' +
      '  2. 尝试使用有效的输入再次运行\n' +
      '  3. 升级到最新版本 (npm update -g chaos-gen)\n' +
      '  4. 在 GitHub 上报告问题',
    documentation: 'https://chaos-gen.dev/docs/errors/unknown-error',
    status: 500
  }
};

/**
 * 根据错误代码获取错误元数据
 * @param code - 错误代码
 * @returns 错误元数据，如果未找到则返回默认值
 */
export function getErrorMetadata(code: string): ErrorMetadata {
  return (
    ERROR_CATALOG[code] || {
      code: code || 'unknown-error',
      title: '错误',
      suggestion: '请查看错误日志了解详情并重试。',
      documentation: 'https://chaos-gen.dev/docs/errors/unknown-error',
      status: 500
    }
  );
}

/**
 * 获取错误的修复建议
 * @param code - 错误代码
 * @returns 修复建议文本
 */
export function getErrorSuggestion(code: string): string {
  return getErrorMetadata(code).suggestion;
}

/**
 * 获取错误的文档链接
 * @param code - 错误代码
 * @returns 文档 URL
 */
export function getErrorDocumentation(code: string): string {
  return getErrorMetadata(code).documentation;
}
