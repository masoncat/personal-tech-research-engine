# Config-Driven Batch Collection Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add project-level configuration and batch RSS collection so the CLI can run from configured feeds instead of only one-off manual input.

**Architecture:** Introduce a small config loader that resolves runtime defaults and RSS feed definitions from a local JSON file. Extend the CLI and pipeline with config-aware batch helpers while preserving the existing manual `URL / PDF / Markdown` paths unchanged.

**Tech Stack:** TypeScript, Node.js, Vitest, file-based config, existing pipeline modules.

---

## File Structure

- Create: `src/projectConfig.ts`
- Modify: `src/config.ts`
- Modify: `src/cli.ts`
- Modify: `src/pipeline/runOnce.ts`
- Create: `tests/projectConfig.test.ts`
- Create: `tests/cliConfig.test.ts`

### Task 1: Config Loader

**Files:**
- Create: `src/projectConfig.ts`
- Test: `tests/projectConfig.test.ts`

- [ ] **Step 1: Write the failing config loader test**
- [ ] **Step 2: Run it and verify failure**
- [ ] **Step 3: Implement minimal config loading and relative path resolution**
- [ ] **Step 4: Run test and verify pass**

### Task 2: Config-Aware CLI Batch Flow

**Files:**
- Modify: `src/cli.ts`
- Modify: `src/pipeline/runOnce.ts`
- Test: `tests/cliConfig.test.ts`

- [ ] **Step 1: Write failing CLI tests for `sources list`, `collect --from-config`, and `run-once --kind rss --from-config`**
- [ ] **Step 2: Run them and verify failure**
- [ ] **Step 3: Implement minimal config-driven batch helpers**
- [ ] **Step 4: Run targeted tests and verify pass**

### Task 3: Final Verification

**Files:**
- Verify: repository-wide

- [ ] **Step 1: Run `npm test`**
- [ ] **Step 2: Run `npm run build`**
- [ ] **Step 3: Smoke-test CLI config flow**
