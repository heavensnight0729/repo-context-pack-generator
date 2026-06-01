#!/usr/bin/env node
import { writeFile } from 'node:fs/promises';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

import {
  analyzeRepositorySnapshot,
} from './analyze-repo.js';
import {
  createFilesystemSnapshot,
} from './filesystem-snapshot.js';
import {
  generateContextPackMarkdown,
} from './generate-context-pack.js';

const HELP_TEXT = `Usage: repo-context-pack-generator [--root <path>] [--output <path>]

Generates an AI coding context pack from local repository structure.

Options:
  --root <path>     Repository root to scan. Defaults to the current directory.
  --output <path>   Write Markdown to a file. Defaults to stdout.
  --help            Show this help message.
`;

export async function runRepoContextPackGeneratorCli({
  argv = process.argv.slice(2),
  cwd = process.cwd(),
  createSnapshot = createFilesystemSnapshot,
  writeFile: writeFileDependency = writeFile,
  writeOutput = (value) => process.stdout.write(value),
} = {}) {
  const parsedArgs = parseArgs(argv);

  if (parsedArgs.help) {
    writeOutput(HELP_TEXT);
    return 0;
  }

  const rootPath = parsedArgs.rootPath ?? cwd;
  const snapshot = await createSnapshot(rootPath);
  const analysis = analyzeRepositorySnapshot(snapshot);
  const markdown = generateContextPackMarkdown(analysis);

  if (parsedArgs.outputPath) {
    await writeFileDependency(parsedArgs.outputPath, markdown, 'utf8');
  } else {
    writeOutput(markdown);
  }

  return 0;
}

function parseArgs(argv) {
  const parsedArgs = {
    help: false,
    outputPath: null,
    rootPath: null,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === '--help' || arg === '-h') {
      parsedArgs.help = true;
      continue;
    }

    if (arg === '--root') {
      parsedArgs.rootPath = requireValue(argv, index, '--root');
      index += 1;
      continue;
    }

    if (arg === '--output') {
      parsedArgs.outputPath = requireValue(argv, index, '--output');
      index += 1;
      continue;
    }

    throw new RangeError(`Unsupported argument: ${arg}`);
  }

  return parsedArgs;
}

function requireValue(argv, index, flagName) {
  const value = argv[index + 1];

  if (!value || value.startsWith('--')) {
    throw new RangeError(`${flagName} requires a value`);
  }

  return value;
}

if (isDirectExecution()) {
  runRepoContextPackGeneratorCli()
    .then((exitCode) => {
      process.exitCode = exitCode;
    })
    .catch((error) => {
      process.stderr.write(`${error.message}\n`);
      process.exitCode = 2;
    });
}

function isDirectExecution() {
  return process.argv[1]
    && import.meta.url === pathToFileURL(process.argv[1]).href;
}
