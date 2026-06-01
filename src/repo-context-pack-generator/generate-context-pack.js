export function generateContextPackMarkdown(analysis) {
  assertAnalysisObject(analysis);

  const lines = [
    `# ${analysis.projectName} Context Pack`,
    '',
    'Generated from repository structure and safe metadata only.',
    '',
    '## Project Snapshot',
    '',
    `- Project name: ${analysis.projectName}`,
    `- Package manager: ${formatNullable(analysis.packageManager)}`,
    `- Primary frameworks: ${formatList(analysis.primaryFrameworks)}`,
    `- Included files: ${analysis.includedFileCount}`,
    `- Ignored files: ${analysis.ignoredFileCount}`,
    '',
    '## Common Commands',
    '',
    ...renderCommands(analysis),
    '',
    '## Repository Structure',
    '',
    `- Source directories: ${formatCodeList(analysis.sourceDirectories)}`,
    `- Test directories: ${formatCodeList(analysis.testDirectories)}`,
    `- Documentation: ${formatCodeList(analysis.docs)}`,
    '',
    '## Languages',
    '',
    ...renderLanguages(analysis.languageCounts),
    '',
    '## Agent Instructions',
    '',
    '- Read this context pack before making changes.',
    '- Prefer existing scripts from Common Commands for verification.',
    '- Keep changes scoped to the relevant source and test directories.',
    '- Do not read or include `.env` files, dependency directories, build outputs, or VCS internals in generated context.',
    '- Treat this file as a starting point; update it when repository structure or commands change.',
  ];

  return `${lines.join('\n')}\n`;
}

function renderCommands(analysis) {
  if (!Array.isArray(analysis.scripts) || analysis.scripts.length === 0) {
    return ['- No package scripts detected.'];
  }

  return analysis.scripts.map(({ name, command }) => {
    const runnableCommand = name === 'test'
      ? `${analysis.packageManager ?? 'npm'} test`
      : `${analysis.packageManager ?? 'npm'} run ${name}`;

    return `- \`${runnableCommand}\` - \`${command}\``;
  });
}

function renderLanguages(languageCounts) {
  if (!Array.isArray(languageCounts) || languageCounts.length === 0) {
    return ['- No recognized language files detected.'];
  }

  return languageCounts.map(({ language, files }) => `- ${language}: ${files}`);
}

function formatCodeList(values) {
  if (!Array.isArray(values) || values.length === 0) {
    return 'none detected';
  }

  return values.map((value) => `\`${value}\``).join(', ');
}

function formatList(values) {
  if (!Array.isArray(values) || values.length === 0) {
    return 'none detected';
  }

  return values.join(', ');
}

function formatNullable(value) {
  return value ?? 'unknown';
}

function assertAnalysisObject(analysis) {
  if (!analysis || typeof analysis !== 'object' || Array.isArray(analysis)) {
    throw new TypeError('analysis must be an object');
  }

  if (typeof analysis.projectName !== 'string' || analysis.projectName.length === 0) {
    throw new TypeError('analysis.projectName must be a non-empty string');
  }
}
