import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  analyzeRepositorySnapshot,
} from '../src/repo-context-pack-generator/analyze-repo.js';
import {
  generateContextPackMarkdown,
} from '../src/repo-context-pack-generator/generate-context-pack.js';
import {
  runRepoContextPackGeneratorCli,
} from '../src/repo-context-pack-generator/cli.js';

test('analyzes repository structure from safe file metadata', () => {
  const analysis = analyzeRepositorySnapshot({
    rootName: 'sample-api',
    files: [
      'package.json',
      'README.md',
      'docs/architecture.md',
      'src/index.js',
      'src/http/routes.js',
      'test/routes.test.js',
      'node_modules/ignored/index.js',
      '.env',
      '.git/config',
    ],
    packageJsonText: JSON.stringify({
      name: 'sample-api',
      scripts: {
        test: 'node --test',
        lint: 'eslint .',
        start: 'node src/index.js',
      },
      dependencies: {
        express: '^5.0.0',
      },
    }),
  });

  assert.equal(analysis.projectName, 'sample-api');
  assert.deepEqual(analysis.scripts, [
    { name: 'lint', command: 'eslint .' },
    { name: 'start', command: 'node src/index.js' },
    { name: 'test', command: 'node --test' },
  ]);
  assert.deepEqual(analysis.sourceDirectories, ['src']);
  assert.deepEqual(analysis.testDirectories, ['test']);
  assert.deepEqual(analysis.docs, ['README.md', 'docs/architecture.md']);
  assert.deepEqual(analysis.languageCounts, [
    { language: 'JavaScript', files: 3 },
    { language: 'Markdown', files: 2 },
    { language: 'JSON', files: 1 },
  ]);
  assert.equal(analysis.packageManager, 'npm');
  assert.equal(analysis.primaryFrameworks.includes('express'), true);
  assert.equal(analysis.includedFileCount, 6);
  assert.equal(analysis.ignoredFileCount, 3);
  assert.equal(Object.isFrozen(analysis), true);
  assert.equal(Object.isFrozen(analysis.scripts), true);
});

test('falls back to root name and empty metadata for non Node repositories', () => {
  const analysis = analyzeRepositorySnapshot({
    rootName: 'small-tool',
    files: [
      'README.md',
      'src/main.py',
      'tests/test_main.py',
      'pyproject.toml',
    ],
    packageJsonText: null,
  });

  assert.equal(analysis.projectName, 'small-tool');
  assert.deepEqual(analysis.scripts, []);
  assert.deepEqual(analysis.sourceDirectories, ['src']);
  assert.deepEqual(analysis.testDirectories, ['tests']);
  assert.deepEqual(analysis.languageCounts, [
    { language: 'Python', files: 2 },
    { language: 'Markdown', files: 1 },
    { language: 'TOML', files: 1 },
  ]);
  assert.equal(analysis.packageManager, null);
  assert.deepEqual(analysis.primaryFrameworks, []);
});

test('generates deterministic AI coding context pack markdown', () => {
  const analysis = analyzeRepositorySnapshot({
    rootName: 'sample-api',
    files: [
      'package.json',
      'README.md',
      'docs/architecture.md',
      'src/index.js',
      'test/routes.test.js',
      'package-lock.json',
    ],
    packageJsonText: JSON.stringify({
      name: 'sample-api',
      scripts: {
        test: 'node --test',
        start: 'node src/index.js',
      },
      dependencies: {
        express: '^5.0.0',
      },
    }),
  });

  const markdown = generateContextPackMarkdown(analysis);

  assert.match(markdown, /^# sample-api Context Pack/);
  assert.match(markdown, /## Project Snapshot/);
  assert.match(markdown, /- Package manager: npm/);
  assert.match(markdown, /- Primary frameworks: express/);
  assert.match(markdown, /## Common Commands/);
  assert.match(markdown, /- `npm run start` - `node src\/index\.js`/);
  assert.match(markdown, /- `npm test` - `node --test`/);
  assert.match(markdown, /## Repository Structure/);
  assert.match(markdown, /- Source directories: `src`/);
  assert.match(markdown, /- Test directories: `test`/);
  assert.match(markdown, /## Agent Instructions/);
  assert.match(markdown, /Do not read or include `.env` files/);
  assert.doesNotMatch(markdown, /node_modules/);
});

test('cli writes generated context pack to stdout by default', async () => {
  const writes = [];
  const exitCode = await runRepoContextPackGeneratorCli({
    argv: [],
    cwd: '/work/sample-api',
    createSnapshot: async (rootPath) => ({
      rootName: rootPath.split('/').at(-1),
      files: ['package.json', 'src/index.js', 'test/index.test.js'],
      packageJsonText: JSON.stringify({
        name: 'sample-api',
        scripts: { test: 'node --test' },
      }),
    }),
    writeFile: async () => {
      throw new Error('writeFile should not be called');
    },
    writeOutput: (value) => writes.push(value),
  });

  assert.equal(exitCode, 0);
  assert.equal(writes.length, 1);
  assert.match(writes[0], /^# sample-api Context Pack/);
  assert.match(writes[0], /`npm test` - `node --test`/);
});

test('cli supports --root and --output', async () => {
  const writeCalls = [];
  const roots = [];

  const exitCode = await runRepoContextPackGeneratorCli({
    argv: ['--root', '/repos/tooling', '--output', 'CONTEXT_PACK.md'],
    cwd: '/work/sample-api',
    createSnapshot: async (rootPath) => {
      roots.push(rootPath);
      return {
        rootName: rootPath.split('/').at(-1),
        files: ['README.md', 'src/index.js'],
        packageJsonText: null,
      };
    },
    writeFile: async (filePath, content) => {
      writeCalls.push({ filePath, content });
    },
    writeOutput: () => {
      throw new Error('writeOutput should not be called');
    },
  });

  assert.equal(exitCode, 0);
  assert.deepEqual(roots, ['/repos/tooling']);
  assert.equal(writeCalls.length, 1);
  assert.equal(writeCalls[0].filePath, 'CONTEXT_PACK.md');
  assert.match(writeCalls[0].content, /^# tooling Context Pack/);
});

test('cli renders help without scanning the filesystem', async () => {
  const writes = [];

  const exitCode = await runRepoContextPackGeneratorCli({
    argv: ['--help'],
    cwd: '/work/sample-api',
    createSnapshot: async () => {
      throw new Error('createSnapshot should not be called');
    },
    writeFile: async () => {
      throw new Error('writeFile should not be called');
    },
    writeOutput: (value) => writes.push(value),
  });

  assert.equal(exitCode, 0);
  assert.match(writes[0], /Usage: repo-context-pack-generator/);
});
