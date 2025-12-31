// esbuild.config.js
import { build } from 'esbuild';
import { readFileSync } from 'fs';

const pkg = JSON.parse(readFileSync('./package.json', 'utf-8'));

await build({
  entryPoints: ['src/cli/index.ts'],
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  outfile: 'dist/chaos-gen.js',
  banner: {
    js: '#!/usr/bin/env node'
  },
  external: [
    'ajv',
    'commander',
    'chalk',
    'ora',
    '@inquirer/prompts'
  ],  // 外部依赖不打包
  define: {
    'process.env.VERSION': `"${pkg.version}"`
  },
  minify: false,  // MVP 阶段保持可读性
  sourcemap: true
});

console.log('✅ Build complete: dist/chaos-gen.js');
