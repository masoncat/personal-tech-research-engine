# OPML Import Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `sources import-opml` so OPML exports from Inoreader can become local RSS source configuration.

**Architecture:** Parse OPML outlines into normalized feed definitions, then merge them into the JSON project config using feed URL deduplication. Keep this import path focused on config management, not article ingestion.

**Tech Stack:** TypeScript, Node.js, existing config layer, Vitest, `fast-xml-parser`.

---

## File Structure

- Create: `src/opml.ts`
- Modify: `src/projectConfig.ts`
- Modify: `src/cli.ts`
- Create: `tests/opml.test.ts`
- Modify: `tests/cliConfig.test.ts`

### Task 1: OPML Parsing

**Files:**
- Create: `src/opml.ts`
- Test: `tests/opml.test.ts`

- [ ] **Step 1: Write a failing test for nested outline parsing**
- [ ] **Step 2: Run it and verify failure**
- [ ] **Step 3: Implement minimal OPML parsing**
- [ ] **Step 4: Run test and verify pass**

### Task 2: Config Merge And CLI Import

**Files:**
- Modify: `src/projectConfig.ts`
- Modify: `src/cli.ts`
- Modify: `tests/cliConfig.test.ts`

- [ ] **Step 1: Write failing CLI tests for `sources import-opml`**
- [ ] **Step 2: Run them and verify failure**
- [ ] **Step 3: Implement config merge and import command**
- [ ] **Step 4: Run targeted tests and verify pass**

### Task 3: Final Verification

**Files:**
- Verify: repository-wide

- [ ] **Step 1: Run `npm test`**
- [ ] **Step 2: Run `npm run build`**
- [ ] **Step 3: Smoke-test `sources import-opml`**
