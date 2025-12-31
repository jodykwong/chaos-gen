import { describe, it, expect, vi, beforeEach } from 'vitest';
import { examplesCommand } from '../../../../src/cli/commands/examples.js';
import { docsCommand } from '../../../../src/cli/commands/docs.js';

describe('examplesCommand', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(process, 'exit').mockImplementation(() => undefined as never);
  });

  describe('without example name', () => {
    it('should display all examples when no name provided', async () => {
      await examplesCommand();

      expect(console.log).toHaveBeenCalled();
      const output = (console.log as any).mock.calls[0][0];
      expect(output).toContain('示例');
    });

    it('should exit with code 0', async () => {
      await examplesCommand();
      expect(process.exit).toHaveBeenCalledWith(0);
    });
  });

  describe('with valid example name', () => {
    it('should display specific example details', async () => {
      await examplesCommand('Basic Types');

      expect(console.log).toHaveBeenCalled();
      const output = (console.log as any).mock.calls[0][0];
      expect(output).toContain('Basic Types');
    });

    it('should exit with code 0', async () => {
      await examplesCommand('Basic Types');
      expect(process.exit).toHaveBeenCalledWith(0);
    });

    it('should work with case-insensitive names', async () => {
      await examplesCommand('basic types');

      expect(console.log).toHaveBeenCalled();
      expect(process.exit).toHaveBeenCalledWith(0);
    });

    it('should display nested example', async () => {
      await examplesCommand('Nested Objects');

      expect(console.log).toHaveBeenCalled();
      const output = (console.log as any).mock.calls[0][0];
      expect(output).toContain('Nested Objects');
    });

    it('should display schema JSON', async () => {
      await examplesCommand('Basic Types');

      expect(console.log).toHaveBeenCalled();
      const output = (console.log as any).mock.calls[0][0];
      expect(output).toContain('properties');
    });
  });

  describe('with invalid example name', () => {
    it('should show error for non-existent example', async () => {
      await examplesCommand('Non Existent');

      expect(console.error).toHaveBeenCalled();
      const errorOutput = (console.error as any).mock.calls[0][0];
      expect(errorOutput).toContain('找不到');
    });

    it('should suggest available examples', async () => {
      await examplesCommand('Invalid');

      expect(console.error).toHaveBeenCalled();
      const output = (console.error as any).mock.calls.join(' ');
      expect(output).toContain('Basic Types');
    });

    it('should exit with code 1', async () => {
      await examplesCommand('Invalid');
      expect(process.exit).toHaveBeenCalledWith(1);
    });
  });

  describe('error handling', () => {
    it('should handle unexpected errors', async () => {
      vi.spyOn(console, 'log').mockImplementationOnce(() => {
        throw new Error('Test error');
      });

      await examplesCommand();

      expect(console.error).toHaveBeenCalled();
      expect(process.exit).toHaveBeenCalledWith(1);
    });
  });

  describe('Story 5.4 Integration', () => {
    it('should display basic type examples', async () => {
      await examplesCommand('Basic Types');
      expect(console.log).toHaveBeenCalled();
      expect(process.exit).toHaveBeenCalledWith(0);
    });

    it('should display constraint examples', async () => {
      await examplesCommand('With Constraints');
      expect(console.log).toHaveBeenCalled();
      expect(process.exit).toHaveBeenCalledWith(0);
    });

    it('should display nested examples', async () => {
      await examplesCommand('Nested Objects');
      expect(console.log).toHaveBeenCalled();
      expect(process.exit).toHaveBeenCalledWith(0);
    });

    it('should list all examples', async () => {
      await examplesCommand();
      expect(console.log).toHaveBeenCalled();
      expect(process.exit).toHaveBeenCalledWith(0);
    });
  });
});

describe('docsCommand', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(process, 'exit').mockImplementation(() => undefined as never);
  });

  describe('basic functionality', () => {
    it('should display documentation links', async () => {
      await docsCommand();

      expect(console.log).toHaveBeenCalled();
      const output = (console.log as any).mock.calls[0][0];
      expect(output).toContain('文档');
    });

    it('should exit with code 0', async () => {
      await docsCommand();
      expect(process.exit).toHaveBeenCalledWith(0);
    });

    it('should include chaos-gen.dev links', async () => {
      await docsCommand();

      const output = (console.log as any).mock.calls[0][0];
      expect(output).toContain('chaos-gen.dev');
    });

    it('should include GitHub links', async () => {
      await docsCommand();

      const output = (console.log as any).mock.calls[0][0];
      expect(output).toContain('github');
    });

    it('should include FAQ reference', async () => {
      await docsCommand();

      const output = (console.log as any).mock.calls[0][0];
      expect(output).toContain('faq');
    });
  });

  describe('command references', () => {
    it('should show local help commands', async () => {
      await docsCommand();

      const output = (console.log as any).mock.calls[0][0];
      expect(output).toContain('chaos-gen');
      expect(output).toContain('--help');
    });

    it('should show examples command', async () => {
      await docsCommand();

      const output = (console.log as any).mock.calls[0][0];
      expect(output).toContain('examples');
    });

    it('should show quick start', async () => {
      await docsCommand();

      const output = (console.log as any).mock.calls[0][0];
      expect(output).toContain('快速开始');
    });
  });

  describe('error handling', () => {
    it('should handle unexpected errors', async () => {
      vi.spyOn(console, 'log').mockImplementationOnce(() => {
        throw new Error('Test error');
      });

      await docsCommand();

      expect(console.error).toHaveBeenCalled();
      expect(process.exit).toHaveBeenCalledWith(1);
    });
  });

  describe('Story 5.4 Integration', () => {
    it('should provide online documentation URL', async () => {
      await docsCommand();
      const output = (console.log as any).mock.calls[0][0];
      expect(output).toContain('https://chaos-gen.dev/docs');
      expect(process.exit).toHaveBeenCalledWith(0);
    });

    it('should provide FAQ link', async () => {
      await docsCommand();
      const output = (console.log as any).mock.calls[0][0];
      expect(output).toContain('FAQ');
      expect(process.exit).toHaveBeenCalledWith(0);
    });

    it('should provide GitHub repository link', async () => {
      await docsCommand();
      const output = (console.log as any).mock.calls[0][0];
      expect(output).toContain('github.com');
      expect(process.exit).toHaveBeenCalledWith(0);
    });

    it('should provide quick start instructions', async () => {
      await docsCommand();
      const output = (console.log as any).mock.calls[0][0];
      expect(output).toContain('快速开始');
      expect(process.exit).toHaveBeenCalledWith(0);
    });
  });
});
