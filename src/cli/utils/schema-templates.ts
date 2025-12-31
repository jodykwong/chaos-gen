/**
 * Schema 模板库
 * 用于 quickstart 命令的预定义 Schema 模板
 */

export interface SchemaTemplate {
  name: string;
  description: string;
  schema: Record<string, unknown>;
}

/**
 * 预定义的 Schema 模板
 */
export const SCHEMA_TEMPLATES: SchemaTemplate[] = [
  {
    name: '用户信息',
    description: '姓名、邮箱、年龄、地址等基础用户数据',
    schema: {
      $schema: 'http://json-schema.org/draft-07/schema#',
      type: 'object',
      properties: {
        name: {
          type: 'string',
          minLength: 1,
          maxLength: 100
        },
        email: {
          type: 'string',
          format: 'email'
        },
        age: {
          type: 'integer',
          minimum: 0,
          maximum: 150
        },
        phone: {
          type: 'string',
          pattern: '^[0-9]{10,15}$'
        },
        address: {
          type: 'string',
          maxLength: 200
        }
      },
      required: ['name', 'email']
    }
  },
  {
    name: '电商订单',
    description: '订单号、商品、价格、数量等订单数据',
    schema: {
      $schema: 'http://json-schema.org/draft-07/schema#',
      type: 'object',
      properties: {
        orderId: {
          type: 'string',
          pattern: '^ORD-[0-9]{8}$'
        },
        productName: {
          type: 'string',
          minLength: 1,
          maxLength: 200
        },
        price: {
          type: 'number',
          minimum: 0,
          maximum: 999999.99
        },
        quantity: {
          type: 'integer',
          minimum: 1,
          maximum: 10000
        },
        status: {
          type: 'string',
          enum: ['pending', 'paid', 'shipped', 'delivered', 'cancelled']
        },
        customerEmail: {
          type: 'string',
          format: 'email'
        }
      },
      required: ['orderId', 'productName', 'price', 'quantity', 'status']
    }
  },
  {
    name: 'API 响应',
    description: 'REST API 常见的 JSON 响应结构',
    schema: {
      $schema: 'http://json-schema.org/draft-07/schema#',
      type: 'object',
      properties: {
        id: {
          type: 'integer',
          minimum: 1
        },
        title: {
          type: 'string',
          minLength: 1,
          maxLength: 255
        },
        description: {
          type: 'string',
          maxLength: 1000
        },
        createdAt: {
          type: 'string',
          format: 'date-time'
        },
        updatedAt: {
          type: 'string',
          format: 'date-time'
        },
        isActive: {
          type: 'boolean'
        },
        tags: {
          type: 'array',
          items: {
            type: 'string'
          },
          maxItems: 10
        }
      },
      required: ['id', 'title']
    }
  },
  {
    name: '表单输入',
    description: '网页表单的常见输入字段',
    schema: {
      $schema: 'http://json-schema.org/draft-07/schema#',
      type: 'object',
      properties: {
        username: {
          type: 'string',
          minLength: 3,
          maxLength: 50,
          pattern: '^[a-zA-Z0-9_]+$'
        },
        password: {
          type: 'string',
          minLength: 8,
          maxLength: 128
        },
        email: {
          type: 'string',
          format: 'email'
        },
        url: {
          type: 'string',
          format: 'uri'
        },
        bio: {
          type: 'string',
          maxLength: 500
        },
        acceptTerms: {
          type: 'boolean'
        }
      },
      required: ['username', 'password', 'email']
    }
  }
];

/**
 * 根据名称获取模板
 */
export function getTemplateByName(name: string): SchemaTemplate | undefined {
  return SCHEMA_TEMPLATES.find(t => t.name === name);
}

/**
 * 获取所有模板名称
 */
export function getTemplateNames(): string[] {
  return SCHEMA_TEMPLATES.map(t => t.name);
}
