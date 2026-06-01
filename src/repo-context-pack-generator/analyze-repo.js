const IGNORED_PATH_SEGMENTS = Object.freeze([
  '.git',
  '.hg',
  '.svn',
  'node_modules',
  'vendor',
  'dist',
  'build',
  'coverage',
  '.next',
  '.nuxt',
  '.turbo',
]);

const IGNORED_FILE_NAMES = Object.freeze([
  '.env',
  '.env.local',
  '.env.development',
  '.env.production',
  '.DS_Store',
]);

const SOURCE_DIRECTORY_NAMES = Object.freeze([
  'app',
  'lib',
  'packages',
  'server',
  'src',
]);

const TEST_DIRECTORY_NAMES = Object.freeze([
  '__tests__',
  'e2e',
  'spec',
  'test',
  'tests',
]);

const DOC_EXTENSIONS = Object.freeze([
  '.md',
  '.mdx',
  '.rst',
]);

const LANGUAGE_BY_EXTENSION = deepFreeze({
  '.cjs': 'JavaScript',
  '.css': 'CSS',
  '.go': 'Go',
  '.html': 'HTML',
  '.java': 'Java',
  '.js': 'JavaScript',
  '.json': 'JSON',
  '.jsx': 'JavaScript',
  '.kt': 'Kotlin',
  '.md': 'Markdown',
  '.mdx': 'Markdown',
  '.mjs': 'JavaScript',
  '.py': 'Python',
  '.rs': 'Rust',
  '.rb': 'Ruby',
  '.sh': 'Shell',
  '.sql': 'SQL',
  '.swift': 'Swift',
  '.toml': 'TOML',
  '.ts': 'TypeScript',
  '.tsx': 'TypeScript',
  '.yaml': 'YAML',
  '.yml': 'YAML',
});

const FRAMEWORK_DEPENDENCIES = Object.freeze([
  '@angular/core',
  '@nestjs/core',
  '@sveltejs/kit',
  'astro',
  'django',
  'express',
  'fastify',
  'hono',
  'next',
  'nuxt',
  'react',
  'remix',
  'svelte',
  'vue',
]);

export function analyzeRepositorySnapshot({
  rootName,
  files,
  packageJsonText = null,
}) {
  assertRootName(rootName);
  assertFiles(files);

  const includedFiles = files
    .map(normalizeFilePath)
    .filter((filePath) => filePath.length > 0)
    .filter((filePath) => !shouldIgnoreFile(filePath))
    .sort(compareStrings);
  const packageJson = parsePackageJson(packageJsonText);

  return deepFreeze({
    schemaVersion: 'repo_context_pack.analysis/v1',
    projectName: packageJson?.name ?? rootName,
    packageManager: detectPackageManager(includedFiles),
    scripts: getPackageScripts(packageJson),
    primaryFrameworks: detectPrimaryFrameworks(packageJson),
    sourceDirectories: detectDirectories(includedFiles, SOURCE_DIRECTORY_NAMES),
    testDirectories: detectDirectories(includedFiles, TEST_DIRECTORY_NAMES),
    docs: detectDocs(includedFiles),
    languageCounts: countLanguages(includedFiles),
    includedFileCount: includedFiles.length,
    ignoredFileCount: files.length - includedFiles.length,
  });
}

function parsePackageJson(packageJsonText) {
  if (packageJsonText === null || packageJsonText === undefined || packageJsonText === '') {
    return null;
  }

  if (typeof packageJsonText !== 'string') {
    throw new TypeError('packageJsonText must be a string or null');
  }

  try {
    const parsed = JSON.parse(packageJsonText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    return parsed;
  } catch (error) {
    throw new SyntaxError(`packageJsonText must be valid JSON: ${error.message}`);
  }
}

function getPackageScripts(packageJson) {
  const scripts = packageJson?.scripts;
  if (!scripts || typeof scripts !== 'object' || Array.isArray(scripts)) {
    return [];
  }

  return Object.entries(scripts)
    .filter(([, command]) => typeof command === 'string')
    .map(([name, command]) => ({ name, command }))
    .sort((left, right) => compareStrings(left.name, right.name));
}

function detectPrimaryFrameworks(packageJson) {
  const dependencies = {
    ...objectOrEmpty(packageJson?.dependencies),
    ...objectOrEmpty(packageJson?.devDependencies),
  };

  return FRAMEWORK_DEPENDENCIES
    .filter((dependencyName) => Object.hasOwn(dependencies, dependencyName))
    .sort(compareStrings);
}

function detectPackageManager(files) {
  if (files.includes('bun.lockb') || files.includes('bun.lock')) {
    return 'bun';
  }
  if (files.includes('pnpm-lock.yaml')) {
    return 'pnpm';
  }
  if (files.includes('yarn.lock')) {
    return 'yarn';
  }
  if (files.includes('package-lock.json') || files.includes('package.json')) {
    return 'npm';
  }

  return null;
}

function detectDirectories(files, targetDirectoryNames) {
  return [...new Set(files
    .map((filePath) => filePath.split('/')[0])
    .filter((directoryName) => targetDirectoryNames.includes(directoryName)))]
    .sort(compareStrings);
}

function detectDocs(files) {
  return files
    .filter((filePath) => DOC_EXTENSIONS.some((extension) => filePath.endsWith(extension)))
    .sort(compareDocPaths);
}

function countLanguages(files) {
  const counts = new Map();

  for (const filePath of files) {
    const language = LANGUAGE_BY_EXTENSION[getExtension(filePath)];
    if (language) {
      counts.set(language, (counts.get(language) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .map(([language, fileCount]) => ({ language, files: fileCount }))
    .sort((left, right) => right.files - left.files || compareStrings(left.language, right.language));
}

function shouldIgnoreFile(filePath) {
  const segments = filePath.split('/');
  const fileName = segments.at(-1);

  return segments.some((segment) => IGNORED_PATH_SEGMENTS.includes(segment))
    || IGNORED_FILE_NAMES.includes(fileName)
    || fileName.startsWith('.env.');
}

function normalizeFilePath(filePath) {
  if (typeof filePath !== 'string') {
    throw new TypeError('files must contain strings');
  }

  return filePath.replaceAll('\\', '/').replace(/^\.\/+/, '').replace(/\/+$/, '');
}

function getExtension(filePath) {
  const match = filePath.match(/(\.[A-Za-z0-9]+)$/);
  return match?.[1]?.toLowerCase() ?? '';
}

function objectOrEmpty(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }

  return value;
}

function compareStrings(left, right) {
  return left.localeCompare(right);
}

function compareDocPaths(left, right) {
  const leftIsReadme = /^readme\./i.test(left);
  const rightIsReadme = /^readme\./i.test(right);

  if (leftIsReadme !== rightIsReadme) {
    return leftIsReadme ? -1 : 1;
  }

  return compareStrings(left, right);
}

function assertRootName(rootName) {
  if (typeof rootName !== 'string' || rootName.trim() === '') {
    throw new TypeError('rootName must be a non-empty string');
  }
}

function assertFiles(files) {
  if (!Array.isArray(files)) {
    throw new TypeError('files must be an array');
  }
}

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) {
    return value;
  }

  for (const childValue of Object.values(value)) {
    deepFreeze(childValue);
  }

  return Object.freeze(value);
}
