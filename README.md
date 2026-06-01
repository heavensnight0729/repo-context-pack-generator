# Repo Context Pack Generator

Dependency-free CLI that generates an AI coding context pack from local repository structure.

The output is designed for Codex, Claude Code, and other coding agents that need a fast orientation layer before making changes.

## What It Generates

- Project snapshot
- Detected package manager and frameworks
- Common package scripts
- Source, test, and documentation directories
- Recognized language counts
- Agent instructions for safe context handling

## Security Model

This tool intentionally avoids reading source file bodies. It uses file paths and selected safe metadata such as `package.json`.

It skips common sensitive or noisy paths, including:

- `.git`
- `.env` files
- dependency directories
- build outputs
- coverage output

No repository data is sent to external services.

## Usage

Print a context pack for the current repository:

```bash
node src/repo-context-pack-generator/cli.js
```

Scan another repository:

```bash
node src/repo-context-pack-generator/cli.js --root ../some-repo
```

Write to a file:

```bash
node src/repo-context-pack-generator/cli.js --output CONTEXT_PACK.md
```

When installed as a package:

```bash
repo-context-pack-generator --output CONTEXT_PACK.md
```

## Development

```bash
npm test
```

## Exit Codes

- `0`: context pack generated successfully
- `2`: CLI/runtime error

## License

MIT
