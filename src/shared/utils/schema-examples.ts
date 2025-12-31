/**
 * Schema Examples - 提供常见的 JSON Schema 示例
 * Story 5.4 实施
 */

export interface SchemaExample {
  /**
   * 示例名称
   */
  name: string;

  /**
   * 示例描述
   */
  description: string;

  /**
   * Schema 对象
   */
  schema: Record<string, unknown>;

  /**
   * 示例用途
   */
  useCase: string;

  /**
   * 是否离线可用
   */
  offlineAvailable: boolean;

  /**
   * 难度级别：basic, intermediate, advanced
   */
  difficulty: 'basic' | 'intermediate' | 'advanced';
}

/**
 * Schema 示例库
 */
export class SchemaExamples {
  /**
   * 基础类型示例
   */
  static readonly BASIC_TYPES: SchemaExample = {
    name: 'Basic Types',
    description: '基本数据类型的 Schema 示例',
    schema: {
      type: 'object',
      properties: {
        id: {
          type: 'integer',
          description: '用户 ID'
        },
        name: {
          type: 'string',
          description: '用户名'
        },
        email: {
          type: 'string',
          format: 'email',
          description: '电子邮件'
        },
        isActive: {
          type: 'boolean',
          description: '是否激活'
        },
        score: {
          type: 'number',
          description: '评分'
        }
      },
      required: ['id', 'name', 'email']
    },
    useCase: '定义简单的用户对象，包含基础数据类型',
    offlineAvailable: true,
    difficulty: 'basic'
  };

  /**
   * 带约束的示例
   */
  static readonly WITH_CONSTRAINTS: SchemaExample = {
    name: 'With Constraints',
    description: '添加数值范围、字符串长度等约束',
    schema: {
      type: 'object',
      properties: {
        username: {
          type: 'string',
          minLength: 3,
          maxLength: 20,
          description: '用户名，3-20 个字符'
        },
        age: {
          type: 'integer',
          minimum: 0,
          maximum: 150,
          description: '年龄，0-150 岁'
        },
        rating: {
          type: 'number',
          minimum: 0,
          maximum: 5,
          multipleOf: 0.5,
          description: '评分，0.0-5.0，步进 0.5'
        },
        tags: {
          type: 'array',
          items: {
            type: 'string'
          },
          minItems: 1,
          maxItems: 10,
          description: '标签，1-10 个'
        }
      },
      required: ['username', 'age']
    },
    useCase: '验证数据范围和长度，确保数据有效性',
    offlineAvailable: true,
    difficulty: 'basic'
  };

  /**
   * 嵌套对象示例
   */
  static readonly NESTED_OBJECTS: SchemaExample = {
    name: 'Nested Objects',
    description: '包含嵌套对象的 Schema',
    schema: {
      type: 'object',
      properties: {
        user: {
          type: 'object',
          properties: {
            id: {
              type: 'integer'
            },
            name: {
              type: 'string'
            },
            profile: {
              type: 'object',
              properties: {
                bio: {
                  type: 'string'
                },
                avatar: {
                  type: 'string'
                }
              }
            }
          },
          required: ['id', 'name']
        },
        metadata: {
          type: 'object',
          properties: {
            createdAt: {
              type: 'string',
              format: 'date-time'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time'
            }
          }
        }
      },
      required: ['user']
    },
    useCase: '处理复杂的分层数据结构',
    offlineAvailable: true,
    difficulty: 'intermediate'
  };

  /**
   * 条件和枚举示例
   */
  static readonly CONDITIONAL: SchemaExample = {
    name: 'Conditional & Enums',
    description: '使用条件逻辑和枚举值',
    schema: {
      type: 'object',
      properties: {
        userType: {
          type: 'string',
          enum: ['free', 'premium', 'enterprise'],
          description: '用户类型'
        },
        status: {
          type: 'string',
          enum: ['active', 'suspended', 'deleted'],
          description: '用户状态'
        },
        country: {
          type: 'string',
          description: '国家代码'
        },
        zipCode: {
          type: 'string',
          pattern: '^[0-9]{5}(-[0-9]{4})?$',
          description: '邮编，格式: XXXXX 或 XXXXX-XXXX'
        }
      },
      required: ['userType', 'status']
    },
    useCase: '定义固定的选项值和格式验证',
    offlineAvailable: true,
    difficulty: 'intermediate'
  };

  /**
   * 数组和集合示例
   */
  static readonly ARRAYS: SchemaExample = {
    name: 'Arrays',
    description: '处理数组和集合类型',
    schema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: {
                type: 'integer'
              },
              name: {
                type: 'string'
              },
              quantity: {
                type: 'integer',
                minimum: 1
              }
            },
            required: ['id', 'name']
          },
          minItems: 0,
          maxItems: 100
        },
        uniqueTags: {
          type: 'array',
          items: {
            type: 'string'
          },
          uniqueItems: true
        }
      },
      required: ['items']
    },
    useCase: '处理列表和集合数据，包括唯一约束',
    offlineAvailable: true,
    difficulty: 'intermediate'
  };

  /**
   * 复杂高级示例
   */
  static readonly ADVANCED: SchemaExample = {
    name: 'Advanced',
    description: '包含依赖和条件逻辑的复杂 Schema',
    schema: {
      type: 'object',
      properties: {
        productType: {
          type: 'string',
          enum: ['physical', 'digital', 'service']
        },
        price: {
          type: 'number',
          minimum: 0
        },
        weight: {
          type: 'number'
        },
        downloadUrl: {
          type: 'string'
        },
        serviceRegion: {
          type: 'string'
        }
      },
      required: ['productType', 'price'],
      allOf: [
        {
          if: {
            properties: {
              productType: {
                const: 'physical'
              }
            }
          },
          then: {
            required: ['weight']
          }
        },
        {
          if: {
            properties: {
              productType: {
                const: 'digital'
              }
            }
          },
          then: {
            required: ['downloadUrl']
          }
        }
      ]
    },
    useCase: '根据条件要求不同的字段，处理复杂业务逻辑',
    offlineAvailable: true,
    difficulty: 'advanced'
  };

  /**
   * 获取所有示例
   */
  static getAll(): SchemaExample[] {
    return [
      this.BASIC_TYPES,
      this.WITH_CONSTRAINTS,
      this.NESTED_OBJECTS,
      this.CONDITIONAL,
      this.ARRAYS,
      this.ADVANCED
    ];
  }

  /**
   * 按难度级别获取示例
   */
  static getByDifficulty(
    difficulty: 'basic' | 'intermediate' | 'advanced'
  ): SchemaExample[] {
    return this.getAll().filter((example) => example.difficulty === difficulty);
  }

  /**
   * 获取特定示例
   */
  static getExample(name: string): SchemaExample | undefined {
    return this.getAll().find(
      (example) => example.name.toLowerCase() === name.toLowerCase()
    );
  }

  /**
   * 获取离线可用的示例
   */
  static getOfflineExamples(): SchemaExample[] {
    return this.getAll().filter((example) => example.offlineAvailable);
  }

  /**
   * 验证示例 Schema
   * @param example Schema 示例
   * @returns 是否有效
   */
  static isValid(example: SchemaExample): boolean {
    if (!example.schema || typeof example.schema !== 'object') {
      return false;
    }

    if (!example.name || !example.description) {
      return false;
    }

    return true;
  }
}
