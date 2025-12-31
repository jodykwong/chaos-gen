import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

describe('NPM Packaging Tests', () => {
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = dirname(__filename);
  const projectRoot = join(__dirname, '../../');
  const packageJsonPath = join(projectRoot, 'package.json');
  const distPath = join(projectRoot, 'dist');
  const cliPath = join(distPath, 'chaos-gen.js');

  describe('package.json Configuration', () => {
    it('should have valid bin field pointing to dist/chaos-gen.js', () => {
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      expect(packageJson.bin).toBeDefined();
      expect(packageJson.bin['chaos-gen']).toBe('./dist/chaos-gen.js');
    });

    it('should have files field with dist directory', () => {
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      expect(packageJson.files).toBeDefined();
      expect(packageJson.files).toContain('dist');
    });

    it('should have prepublishOnly script for building', () => {
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      expect(packageJson.scripts.prepublishOnly).toBe('npm run build');
    });

    it('should have proper Node.js engine requirement', () => {
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      expect(packageJson.engines).toBeDefined();
      expect(packageJson.engines.node).toBe('>=20.0.0');
    });

    it('should have type: module for ESM', () => {
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      expect(packageJson.type).toBe('module');
    });

    it('should have required metadata fields', () => {
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      expect(packageJson.name).toBeDefined();
      expect(packageJson.version).toBeDefined();
      expect(packageJson.description).toBeDefined();
      expect(packageJson.author).toBeDefined();
      expect(packageJson.license).toBeDefined();
    });

    it('should have keywords for npm discovery', () => {
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      expect(packageJson.keywords).toBeDefined();
      expect(Array.isArray(packageJson.keywords)).toBe(true);
      expect(packageJson.keywords.length).toBeGreaterThan(0);
    });
  });

  describe('CLI Binary', () => {
    it('should have dist/chaos-gen.js file', () => {
      expect(existsSync(cliPath)).toBe(true);
    });

    it('should be executable file', () => {
      const stats = statSync(cliPath);
      // Check if file has execute permission (mode & 0o111)
      expect(stats.mode & 0o111).not.toBe(0);
    });

    it('should have correct shebang at start', () => {
      const content = readFileSync(cliPath, 'utf-8');
      expect(content.startsWith('#!/usr/bin/env node')).toBe(true);
    });

    it('should be valid JavaScript', () => {
      const content = readFileSync(cliPath, 'utf-8');
      // Should not start with invalid syntax after shebang
      const lines = content.split('\n');
      expect(lines.length).toBeGreaterThan(1);
      expect(lines[0]).toBe('#!/usr/bin/env node');
      // Lines after shebang should be valid JS (this is a basic check)
      expect(content).toContain('import');
    });

    it('should be reasonable size (< 500KB)', () => {
      const stats = statSync(cliPath);
      expect(stats.size).toBeLessThan(500 * 1024);
    });

    it('should contain sourcemap reference', () => {
      const content = readFileSync(cliPath, 'utf-8');
      // esbuild adds sourcemap reference
      expect(content).toContain('.map');
    });
  });

  describe('Build Artifacts', () => {
    it('should have sourcemap file', () => {
      const mapPath = cliPath + '.map';
      expect(existsSync(mapPath)).toBe(true);
    });

    it('should only include dist in npm package files', () => {
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      // files should not include src, tests, etc.
      const excludedDirs = ['src', 'tests', 'node_modules', '.git'];
      excludedDirs.forEach(dir => {
        expect(packageJson.files).not.toContain(dir);
      });
    });
  });

  describe('Dependencies Configuration', () => {
    it('should have external dependencies in package.json', () => {
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      expect(packageJson.dependencies).toBeDefined();
      expect(Object.keys(packageJson.dependencies).length).toBeGreaterThan(0);
    });

    it('should not have large number of dependencies', () => {
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      const depsCount = Object.keys(packageJson.dependencies).length;
      expect(depsCount).toBeLessThan(10);
    });

    it('should have test and build tools in devDependencies only', () => {
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      const testTools = ['vitest', 'typescript', 'esbuild', 'eslint'];
      testTools.forEach(tool => {
        expect(packageJson.devDependencies).toHaveProperty(tool);
        expect(packageJson.dependencies).not.toHaveProperty(tool);
      });
    });
  });

  describe('Installation Compatibility', () => {
    it('should support Node.js 20+', () => {
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      expect(packageJson.engines.node).toMatch(/>=\s*20/);
    });

    it('should use ESM format', () => {
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      expect(packageJson.type).toBe('module');
    });

    it('should be compatible with npx', () => {
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      // npx requires bin field
      expect(packageJson.bin).toBeDefined();
    });
  });
});
