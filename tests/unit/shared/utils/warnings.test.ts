import { describe, it, expect, beforeEach } from 'vitest';
import {
  WarningCollector,
  WarningLevel,
  getWarningCollector,
  resetWarningCollector
} from '../../../../src/shared/utils/warnings.js';
import { Writable } from 'stream';

describe('WarningCollector', () => {
  let collector: WarningCollector;

  beforeEach(() => {
    collector = new WarningCollector();
  });

  describe('基本功能', () => {
    it('应该添加警告', () => {
      collector.add('Test warning');

      const warnings = collector.getAll();
      expect(warnings).toHaveLength(1);
      expect(warnings[0].message).toBe('Test warning');
      expect(warnings[0].level).toBe(WarningLevel.WARN);
    });

    it('应该添加不同级别的警告', () => {
      collector.add('Info message', WarningLevel.INFO);
      collector.add('Warn message', WarningLevel.WARN);

      const warnings = collector.getAll();
      expect(warnings).toHaveLength(2);
      expect(warnings[0].level).toBe(WarningLevel.INFO);
      expect(warnings[1].level).toBe(WarningLevel.WARN);
    });

    it('应该添加上下文信息', () => {
      collector.add('Test', WarningLevel.WARN, { field: 'test', value: 123 });

      const warnings = collector.getAll();
      expect(warnings[0].context).toEqual({ field: 'test', value: 123 });
    });

    it('应该清除所有警告', () => {
      collector.add('Warning 1');
      collector.add('Warning 2');

      collector.clear();

      expect(collector.getAll()).toHaveLength(0);
    });

    it('应该正确检测是否有警告', () => {
      expect(collector.hasWarnings()).toBe(false);

      collector.add('Test warning');

      expect(collector.hasWarnings()).toBe(true);
    });
  });

  describe('输出功能', () => {
    it('应该输出警告到流', () => {
      const chunks: Buffer[] = [];
      const mockStream = new Writable({
        write(chunk, encoding, callback) {
          chunks.push(chunk);
          callback();
        }
      });

      collector.add('Test warning', WarningLevel.WARN);
      collector.output(mockStream as unknown as NodeJS.WriteStream);

      const output = Buffer.concat(chunks).toString();
      expect(output).toContain('⚠');
      expect(output).toContain('Test warning');
    });

    it('应该使用不同的图标标记不同级别', () => {
      const chunks: Buffer[] = [];
      const mockStream = new Writable({
        write(chunk, encoding, callback) {
          chunks.push(chunk);
          callback();
        }
      });

      collector.add('Info', WarningLevel.INFO);
      collector.add('Warning', WarningLevel.WARN);
      collector.output(mockStream as unknown as NodeJS.WriteStream);

      const output = Buffer.concat(chunks).toString();
      expect(output).toContain('ℹ Info');
      expect(output).toContain('⚠ Warning');
    });

    it('应该输出多个警告', () => {
      const chunks: Buffer[] = [];
      const mockStream = new Writable({
        write(chunk, encoding, callback) {
          chunks.push(chunk);
          callback();
        }
      });

      collector.add('Warning 1');
      collector.add('Warning 2');
      collector.add('Warning 3');
      collector.output(mockStream as unknown as NodeJS.WriteStream);

      const output = Buffer.concat(chunks).toString();
      expect(output).toContain('Warning 1');
      expect(output).toContain('Warning 2');
      expect(output).toContain('Warning 3');
    });
  });

  describe('全局收集器', () => {
    it('应该提供全局收集器', () => {
      const global1 = getWarningCollector();
      const global2 = getWarningCollector();

      expect(global1).toBe(global2); // 同一个实例
    });

    it('应该重置全局收集器', () => {
      const collector1 = getWarningCollector();
      collector1.add('Test');

      expect(collector1.getAll()).toHaveLength(1);

      resetWarningCollector();

      const collector2 = getWarningCollector();
      expect(collector2.getAll()).toHaveLength(0);
    });

    it('重置后应该是新的实例', () => {
      const collector1 = getWarningCollector();
      collector1.add('Test');

      resetWarningCollector();

      const collector2 = getWarningCollector();

      // 新实例不应该包含旧警告
      expect(collector2.getAll()).toHaveLength(0);

      // 旧实例仍然保持其状态
      expect(collector1.getAll()).toHaveLength(1);
    });
  });
});
