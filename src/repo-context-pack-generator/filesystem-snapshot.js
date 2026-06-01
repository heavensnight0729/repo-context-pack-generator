import { readdir, readFile } from 'node:fs/promises';
import { basename, join, relative } from 'node:path';

const SKIP_DIRECTORIES = Object.freeze([
  '.git',
  '.hg',
  '.svn',
  '.next',
  '.nuxt',
  '.turbo',
  'build',
  'coverage',
  'dist',
  'node_modules',
  'vendor',
]);

export async function createFilesystemSnapshot(rootPath) {
  assertRootPath(rootPath);

  const files = await collectFiles(rootPath, rootPath);
  const packageJsonText = files.includes('package.json')
    ? await readFile(join(rootPath, 'package.json'), 'utf8')
    : null;

  return {
    rootName: basename(rootPath),
    files: files.sort((left, right) => left.localeCompare(right)),
    packageJsonText,
  };
}

async function collectFiles(rootPath, currentPath) {
  const entries = await readdir(currentPath, {
    withFileTypes: true,
  });
  const files = [];

  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRECTORIES.includes(entry.name)) {
        files.push(...await collectFiles(rootPath, join(currentPath, entry.name)));
      }
      continue;
    }

    if (entry.isFile()) {
      files.push(relative(rootPath, join(currentPath, entry.name)).replaceAll('\\', '/'));
    }
  }

  return files;
}

function assertRootPath(rootPath) {
  if (typeof rootPath !== 'string' || rootPath.trim() === '') {
    throw new TypeError('rootPath must be a non-empty string');
  }
}
