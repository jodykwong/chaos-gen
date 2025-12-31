import { describe, it, expect, beforeEach } from 'vitest';
import { extractFields } from '../../../../src/core/schema/field-extractor.js';
import { getWarningCollector, resetWarningCollector } from '../../../../src/shared/utils/warnings.js';

describe('Field Extractor', () => {
  describe('基本类型提取', () => {
    it('应该提取所有基本类型字段', () => {
      const schema = {
        type: 'object',
        properties: {
          name: { type: 'string' },
          age: { type: 'integer' },
          score: { type: 'number' },
          active: { type: 'boolean' },
          tags: { type: 'array' },
          metadata: { type: 'object' }
        }
      };

      const fields = extractFields(schema);

      expect(fields).toHaveLength(6);
      expect(fields.find(f => f.path === 'name')?.type).toBe('string');
      expect(fields.find(f => f.path === 'age')?.type).toBe('integer');
      expect(fields.find(f => f.path === 'score')?.type).toBe('number');
      expect(fields.find(f => f.path === 'active')?.type).toBe('boolean');
      expect(fields.find(f => f.path === 'tags')?.type).toBe('array');
      expect(fields.find(f => f.path === 'metadata')?.type).toBe('object');
    });

    it('应该提取字符串约束', () => {
      const schema = {
        type: 'object',
        properties: {
          email: {
            type: 'string',
            format: 'email',
            minLength: 5,
            maxLength: 100
          },
          username: {
            type: 'string',
            pattern: '^[a-z]+$'
          }
        }
      };

      const fields = extractFields(schema);

      const email = fields.find(f => f.path === 'email');
      expect(email?.constraints.format).toBe('email');
      expect(email?.constraints.minLength).toBe(5);
      expect(email?.constraints.maxLength).toBe(100);

      const username = fields.find(f => f.path === 'username');
      expect(username?.constraints.pattern).toBe('^[a-z]+$');
    });

    it('应该提取数值约束', () => {
      const schema = {
        type: 'object',
        properties: {
          age: {
            type: 'integer',
            minimum: 0,
            maximum: 150
          },
          price: {
            type: 'number',
            exclusiveMinimum: 0,
            multipleOf: 0.01
          }
        }
      };

      const fields = extractFields(schema);

      const age = fields.find(f => f.path === 'age');
      expect(age?.constraints.minimum).toBe(0);
      expect(age?.constraints.maximum).toBe(150);

      const price = fields.find(f => f.path === 'price');
      expect(price?.constraints.exclusiveMinimum).toBe(0);
      expect(price?.constraints.multipleOf).toBe(0.01);
    });

    it('应该提取数组约束', () => {
      const schema = {
        type: 'object',
        properties: {
          tags: {
            type: 'array',
            minItems: 1,
            maxItems: 10,
            uniqueItems: true
          }
        }
      };

      const fields = extractFields(schema);

      const tags = fields.find(f => f.path === 'tags');
      expect(tags?.constraints.minItems).toBe(1);
      expect(tags?.constraints.maxItems).toBe(10);
      expect(tags?.constraints.uniqueItems).toBe(true);
    });

    it('应该提取对象约束', () => {
      const schema = {
        type: 'object',
        properties: {
          metadata: {
            type: 'object',
            minProperties: 1,
            maxProperties: 5
          }
        }
      };

      const fields = extractFields(schema);

      const metadata = fields.find(f => f.path === 'metadata');
      expect(metadata?.constraints.minProperties).toBe(1);
      expect(metadata?.constraints.maxProperties).toBe(5);
    });

    it('应该提取 enum 约束', () => {
      const schema = {
        type: 'object',
        properties: {
          status: {
            type: 'string',
            enum: ['active', 'inactive', 'pending']
          }
        }
      };

      const fields = extractFields(schema);

      const status = fields.find(f => f.path === 'status');
      expect(status?.constraints.enum).toEqual(['active', 'inactive', 'pending']);
    });
  });

  describe('嵌套结构提取', () => {
    it('应该递归提取嵌套对象字段', () => {
      const schema = {
        type: 'object',
        properties: {
          user: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              address: {
                type: 'object',
                properties: {
                  city: { type: 'string' },
                  zipCode: { type: 'string' }
                }
              }
            }
          }
        }
      };

      const fields = extractFields(schema);

      expect(fields.find(f => f.path === 'user')).toBeDefined();
      expect(fields.find(f => f.path === 'user.name')).toBeDefined();
      expect(fields.find(f => f.path === 'user.address')).toBeDefined();
      expect(fields.find(f => f.path === 'user.address.city')).toBeDefined();
      expect(fields.find(f => f.path === 'user.address.zipCode')).toBeDefined();
    });

    it('应该提取数组项的字段', () => {
      const schema = {
        type: 'object',
        properties: {
          users: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                email: { type: 'string' }
              }
            }
          }
        }
      };

      const fields = extractFields(schema);

      expect(fields.find(f => f.path === 'users')).toBeDefined();
      expect(fields.find(f => f.path === 'users[].name')).toBeDefined();
      expect(fields.find(f => f.path === 'users[].email')).toBeDefined();
    });

    it('应该处理深度嵌套并限制递归深度', () => {
      // 创建一个深度为 15 的嵌套结构
      let deepSchema: any = { type: 'string' };
      for (let i = 0; i < 15; i++) {
        deepSchema = {
          type: 'object',
          properties: {
            nested: deepSchema
          }
        };
      }

      const schema = {
        type: 'object',
        properties: {
          deep: deepSchema
        }
      };

      const fields = extractFields(schema, 10); // 最大深度 10

      // 应该停在深度 10
      expect(fields.length).toBeLessThan(15);
    });
  });

  describe('必需字段标记', () => {
    it('应该正确标记必需字段', () => {
      const schema = {
        type: 'object',
        required: ['name', 'email'],
        properties: {
          name: { type: 'string' },
          email: { type: 'string' },
          age: { type: 'integer' }
        }
      };

      const fields = extractFields(schema);

      expect(fields.find(f => f.path === 'name')?.required).toBe(true);
      expect(fields.find(f => f.path === 'email')?.required).toBe(true);
      expect(fields.find(f => f.path === 'age')?.required).toBe(false);
    });

    it('应该处理嵌套对象的 required 字段', () => {
      const schema = {
        type: 'object',
        properties: {
          user: {
            type: 'object',
            required: ['name'],
            properties: {
              name: { type: 'string' },
              email: { type: 'string' }
            }
          }
        }
      };

      const fields = extractFields(schema);

      expect(fields.find(f => f.path === 'user.name')?.required).toBe(true);
      expect(fields.find(f => f.path === 'user.email')?.required).toBe(false);
    });
  });

  describe('边界情况', () => {
    it('应该处理空 Schema', () => {
      const schema = {
        type: 'object'
      };

      const fields = extractFields(schema);

      expect(fields).toHaveLength(0);
    });

    it('应该处理无 properties 的对象', () => {
      const schema = {
        type: 'object',
        additionalProperties: true
      };

      const fields = extractFields(schema);

      expect(fields).toHaveLength(0);
    });

    it('应该处理 null schema', () => {
      const fields = extractFields(null);

      expect(fields).toHaveLength(0);
    });

    it('应该处理包含 description 的字段', () => {
      const schema = {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            description: '用户姓名'
          }
        }
      };

      const fields = extractFields(schema);

      expect(fields[0].description).toBe('用户姓名');
    });

    it('应该处理多类型字段', () => {
      const schema = {
        type: 'object',
        properties: {
          value: {
            type: ['string', 'null']
          }
        }
      };

      const fields = extractFields(schema);

      // 应该取第一个类型
      expect(fields.find(f => f.path === 'value')?.type).toBe('string');
    });

    it('应该处理无类型字段（Story 1.4 前的行为）', () => {
      resetWarningCollector();

      const schema = {
        type: 'object',
        properties: {
          anything: {}
        }
      };

      const fields = extractFields(schema);

      // Story 1.4: 缺失类型应该默认为 string
      expect(fields.find(f => f.path === 'anything')?.type).toBe('string');

      // 应该产生警告
      const collector = getWarningCollector();
      const warnings = collector.getAll();
      expect(warnings.length).toBeGreaterThan(0);
      expect(warnings[0].message).toContain('缺失 type 定义');
    });
  });

  describe('Story 1.4: 缺失类型容错', () => {
    beforeEach(() => {
      resetWarningCollector();
    });

    it('应该默认缺失类型的字段为 string', () => {
      const schema = {
        type: 'object',
        properties: {
          name: {
            minLength: 1
          }
        }
      };

      const fields = extractFields(schema);

      expect(fields).toHaveLength(1);
      expect(fields[0].type).toBe('string');
    });

    it('应该为缺失类型产生警告', () => {
      const schema = {
        type: 'object',
        properties: {
          unknownField: {
            description: 'A field without type'
          }
        }
      };

      extractFields(schema);

      const collector = getWarningCollector();
      const warnings = collector.getAll();

      expect(warnings).toHaveLength(1);
      expect(warnings[0].message).toContain('缺失 type 定义');
      expect(warnings[0].message).toContain('unknownField');
    });

    it('应该为多个缺失类型的字段产生多个警告', () => {
      const schema = {
        type: 'object',
        properties: {
          field1: { minLength: 1 },
          field2: { minimum: 0 },
          field3: { format: 'email' }
        }
      };

      extractFields(schema);

      const collector = getWarningCollector();
      const warnings = collector.getAll();

      expect(warnings.length).toBe(3);
    });
  });

  describe('Story 1.4: 深度嵌套警告', () => {
    beforeEach(() => {
      resetWarningCollector();
    });

    it('应该在深度超过 5 层时产生警告', () => {
      // 创建6层嵌套
      const schema = {
        type: 'object',
        properties: {
          level1: {
            type: 'object',
            properties: {
              level2: {
                type: 'object',
                properties: {
                  level3: {
                    type: 'object',
                    properties: {
                      level4: {
                        type: 'object',
                        properties: {
                          level5: {
                            type: 'object',
                            properties: {
                              level6: { type: 'string' }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      };

      extractFields(schema);

      const collector = getWarningCollector();
      const warnings = collector.getAll();

      const depthWarning = warnings.find(w => w.message.includes('嵌套深度超过 5 层'));
      expect(depthWarning).toBeDefined();
    });

    it('应该在达到最大深度时停止解析并警告', () => {
      // 创建深度 15 的嵌套
      let deepSchema: any = { type: 'string' };
      for (let i = 0; i < 15; i++) {
        deepSchema = {
          type: 'object',
          properties: {
            nested: deepSchema
          }
        };
      }

      const schema = {
        type: 'object',
        properties: {
          deep: deepSchema
        }
      };

      const fields = extractFields(schema, 10); // maxDepth = 10

      const collector = getWarningCollector();
      const warnings = collector.getAll();

      const maxDepthWarning = warnings.find(w => w.message.includes('最大递归深度'));
      expect(maxDepthWarning).toBeDefined();
    });

    it('深度未超过 5 层时不应产生深度警告', () => {
      const schema = {
        type: 'object',
        properties: {
          level1: {
            type: 'object',
            properties: {
              level2: {
                type: 'object',
                properties: {
                  level3: { type: 'string' }
                }
              }
            }
          }
        }
      };

      extractFields(schema);

      const collector = getWarningCollector();
      const warnings = collector.getAll();

      const depthWarning = warnings.find(w => w.message.includes('嵌套深度'));
      expect(depthWarning).toBeUndefined();
    });
  });
});
