# Repo Context Pack Generator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a dependency-free Node.js CLI that scans a local repository and generates a concise AI coding context pack Markdown file.

**Architecture:** Keep repository analysis, Markdown generation, and CLI/filesystem I/O separate. The analyzer reads file names and selected safe metadata such as `package.json`; it does not ingest source file contents, environment files, or ignored dependency directories.

**Tech Stack:** Node.js ESM, `node:test`, `node:assert/strict`, `node:fs/promises`, `node:path`, `node:process`.

---

### Task 1: Repository Analyzer

**Files:**
- Create: `src/repo-context-pack-generator/analyze-repo.js`
- Test: `test/repo-context-pack-generator.test.js`

- [ ] **Step 1: Write failing tests**

Add tests for detecting project name, scripts, source directories, test directories, docs, language counts, and ignored sensitive/dependency paths.

- [ ] **Step 2: Verify RED**

Run: `node --test test/repo-context-pack-generator.test.js`

Expected: FAIL because `analyze-repo.js` does not exist.

- [ ] **Step 3: Implement minimal analyzer**

Implement a pure `analyzeRepositorySnapshot({ rootName, files, packageJsonText })` function that returns immutable structured metadata.

- [ ] **Step 4: Verify GREEN**

Run: `node --test test/repo-context-pack-generator.test.js`

Expected: PASS.

### Task 2: Markdown Generator

**Files:**
- Create: `src/repo-context-pack-generator/generate-context-pack.js`
- Modify: `test/repo-context-pack-generator.test.js`

- [ ] **Step 1: Write failing Markdown tests**

Assert the generated Markdown includes project overview, commands, structure, test guidance, and agent instructions.

- [ ] **Step 2: Verify RED**

Run: `node --test test/repo-context-pack-generator.test.js`

Expected: FAIL because `generate-context-pack.js` does not exist.

- [ ] **Step 3: Implement generator**

Render deterministic Markdown from analysis metadata with no raw source content.

- [ ] **Step 4: Verify GREEN**

Run: `node --test test/repo-context-pack-generator.test.js`

Expected: PASS.

### Task 3: CLI and Filesystem Scanner

**Files:**
- Create: `src/repo-context-pack-generator/cli.js`
- Create: `src/repo-context-pack-generator/filesystem-snapshot.js`
- Modify: `test/repo-context-pack-generator.test.js`
- Create: `package.json`

- [ ] **Step 1: Write failing CLI tests**

Use injected filesystem dependencies to assert stdout default behavior, `--output <path>`, `--root <path>`, and `--help`.

- [ ] **Step 2: Verify RED**

Run: `node --test test/repo-context-pack-generator.test.js`

Expected: FAIL because CLI modules do not exist.

- [ ] **Step 3: Implement CLI**

Implement dependency-injected runner plus real direct execution. Default to stdout and only write when `--output` is explicitly provided.

- [ ] **Step 4: Verify GREEN**

Run: `node --test test/repo-context-pack-generator.test.js`

Expected: PASS.

### Task 4: Publish Prep

**Files:**
- Create: `README.md`
- Create: `.gitignore`
- Create: `LICENSE`

- [ ] **Step 1: Add docs and metadata**

Document install, usage, security behavior, and exit codes.

- [ ] **Step 2: Verify full project**

Run: `npm test`

Expected: PASS.

- [ ] **Step 3: Secret/path safety scan**

Run a local `rg` scan for provider-looking secrets and verify the published repo contains only intended files.

- [ ] **Step 4: Commit and publish**

Initialize git, commit, create public GitHub repo `heavensnight0729/repo-context-pack-generator`, and push `main`.
