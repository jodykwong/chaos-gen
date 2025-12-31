// PromptBuilder - Prompt 生成器（Story 2.3）
// 整合字段语义识别、灾难数据类型映射、指令生成，生成完整的 Prompt

import { extractFields } from '../../core/schema/field-extractor.js';
import { Err, Ok } from '../../shared/types/index.js';
import type { Result } from '../../shared/types/index.js';
import type { FieldInfo } from '../../shared/types/schema.types.js';
import { identifyFieldSemantics } from './field-semantics.js';
import { mapFieldToChaosTypes } from './chaos-types-mapper.js';
import { generateFieldInstructions } from './instruction-generator.js';
import type {
  EnhancedFieldInfo,
  PromptBuilderOptions,
  PromptBuilderError,
  PromptMessage,
  PromptFieldInfo,
} from './types.js';
import { PromptBuilderErrorCode } from './types.js';

/**
 * PromptBuilder - 为 DeepSeek 生成灾难数据生成的 Prompt
 *
 * 整合流程：
 * 1. 验证 Schema
 * 2. 提取字段信息
 * 3. 识别字段语义（三层优先级）
 * 4. 生成灾难数据类型列表
 * 5. 生成具体指令（双语）
 * 6. 组装完整 Prompt
 */
export class PromptBuilder {
  /**
   * 为给定的 Schema 生成灾难数据生成的 Prompt
   *
   * @param schema JSON Schema 对象
   * @param options 生成选项
   * @returns Prompt 消息或错误
   */
  static buildPrompt(
    schema: unknown,
    options?: PromptBuilderOptions
  ): Result<string, PromptBuilderError> {
    try {
      // 步骤 1: 验证 Schema
      const validationResult = this.validateSchema(schema);
      if (!validationResult.ok) {
        return validationResult;
      }

      // 步骤 2: 提取字段信息
      const maxDepth = options?.maxDepth ?? 3;
      const fields = extractFields(schema, maxDepth);

      if (fields.length === 0) {
        return Err({
          code: PromptBuilderErrorCode.SCHEMA_MISSING_PROPERTIES,
          message: 'Schema 中没有找到任何字段（properties 为空）',
          details: { schema },
        });
      }

      // 步骤 3-5: 为每个字段增强信息（语义、灾难数据类型、指令）
      const enhancedFields = this.enhanceFields(fields, options);

      // 步骤 6: 组装完整 Prompt
      const promptMessage = this.assemblePrompt(schema, enhancedFields, options);

      // 转换为 JSON 字符串发送给 AI
      const promptJson = JSON.stringify(
        {
          system: promptMessage.system,
          user: promptMessage.user,
        },
        null,
        2
      );

      return Ok(promptJson);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      return Err({
        code: PromptBuilderErrorCode.UNKNOWN,
        message: `PromptBuilder 生成失败: ${errorMessage}`,
      });
    }
  }

  /**
   * 验证 Schema 的有效性
   */
  private static validateSchema(schema: unknown): Result<void, PromptBuilderError> {
    // 检查 Schema 是否为对象
    if (typeof schema !== 'object' || schema === null) {
      return Err({
        code: PromptBuilderErrorCode.INVALID_SCHEMA,
        message: 'Schema 必须是有效的 JSON 对象',
        details: { schema },
      });
    }

    const schemaObj = schema as Record<string, unknown>;

    // 检查 properties 字段
    if (!schemaObj.properties || typeof schemaObj.properties !== 'object') {
      return Err({
        code: PromptBuilderErrorCode.SCHEMA_MISSING_PROPERTIES,
        message: 'Schema 必须包含 properties 字段',
        details: { schema },
      });
    }

    return Ok(undefined);
  }

  /**
   * 为每个字段增强信息：添加语义标签、灾难数据类型、指令
   */
  private static enhanceFields(
    fields: FieldInfo[],
    options?: PromptBuilderOptions
  ): EnhancedFieldInfo[] {
    return fields
      .map((field) => {
        // 识别字段语义
        const semantics = identifyFieldSemantics(field);

        // 根据语义和字段信息生成灾难数据类型
        const chaosTypes = mapFieldToChaosTypes(field, semantics, {
          includeNullValues: options?.includeNullValues ?? true,
        });

        // 生成双语指令
        const instructions = generateFieldInstructions(field, semantics.label, chaosTypes);

        return {
          ...field,
          semantics,
          chaosTypes,
          instructions,
        };
      })
      .filter((field) => field.chaosTypes.length > 0); // 过滤掉没有灾难数据类型的字段
  }

  /**
   * 组装完整的 Prompt 消息
   */
  private static assemblePrompt(
    schema: unknown,
    enhancedFields: EnhancedFieldInfo[],
    options?: PromptBuilderOptions
  ): PromptMessage {
    const count = options?.count ?? 10;
    const includeEnglish = options?.includeEnglish ?? true;

    // 转换增强字段为 Prompt 格式
    const promptFields: PromptFieldInfo[] = enhancedFields.map((field) => {
      // 字段语义的中英文标签
      const semanticLabels: Record<string, { zh: string; en: string }> = {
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

      const labels = semanticLabels[field.semantics.label] || {
        zh: field.semantics.label,
        en: field.semantics.label,
      };

      return {
        path: field.path,
        type: field.type,
        semantics: {
          label: field.semantics.label,
          zh: labels.zh,
          en: labels.en,
          confidence: field.semantics.confidence,
        },
        chaosTypes: field.chaosTypes,
        constraints: this.formatConstraints(field),
        instructions: field.instructions,
      };
    });

    // 生成系统角色提示
    const systemPrompt = this.generateSystemPrompt();

    // 生成用户请求
    const generationInstructionZh = `根据上述 ${enhancedFields.length} 个字段的信息，生成一个 JSON 数组，包含 ${count} 条灾难数据。每条数据应包含 value 和 type 字段，type 必须是以下之一：null、boundary、injection、format、semantic。`;
    const generationInstructionEn = `Based on the ${enhancedFields.length} fields above, generate a JSON array containing ${count} chaos data items. Each item must have "value" and "type" fields. The type must be one of: null, boundary, injection, format, semantic.`;

    return {
      system: systemPrompt,
      user: {
        schema,
        fields: promptFields,
        generationInstruction: {
          zh: generationInstructionZh,
          en: includeEnglish ? generationInstructionEn : '',
        },
        count,
      },
    };
  }

  /**
   * 生成系统角色提示
   */
  private static generateSystemPrompt(): string {
    return `你是一个灾难数据（Chaos Data）生成专家。你的任务是为 JSON Schema 字段生成各种类型的测试数据，用于测试系统的数据验证和错误处理能力。

你需要生成的灾难数据类型包括：
- null: 空值、未定义的值、空字符串
- boundary: 边界值、极限值、超出范围的值
- injection: 注入攻击数据（SQL、脚本、命令注入等）
- format: 格式错误的数据（违反指定格式）
- semantic: 语义错误的数据（格式正确但业务逻辑错误）

重要约束：
1. 你必须返回一个有效的 JSON 数组
2. 数组中的每个对象必须包含 "value" 和 "type" 字段
3. "type" 字段必须是上述五种类型之一
4. 生成的数据应该尽可能多样化，覆盖各种边界情况和错误场景
5. 对于敏感字段（如密码），生成数据时应注意安全性`;
  }

  /**
   * 格式化字段约束信息
   */
  private static formatConstraints(field: FieldInfo): Record<string, unknown> | undefined {
    const constraints: Record<string, unknown> = {};

    if (field.constraints.minLength !== undefined) constraints.minLength = field.constraints.minLength;
    if (field.constraints.maxLength !== undefined) constraints.maxLength = field.constraints.maxLength;
    if (field.constraints.minimum !== undefined) constraints.minimum = field.constraints.minimum;
    if (field.constraints.maximum !== undefined) constraints.maximum = field.constraints.maximum;
    if (field.constraints.pattern) constraints.pattern = field.constraints.pattern;
    if (field.constraints.enum) constraints.enum = field.constraints.enum;

    return Object.keys(constraints).length > 0 ? constraints : undefined;
  }
}
