# Cron-Friendly RSS Collection Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a dedicated `collect-rss` command optimized for external schedulers such as `cron` or `launchd`.

**Architecture:** Reuse the existing config-driven RSS collection path, but expose it as a first-class CLI command with a stable invocation shape for schedulers and logs. Keep scheduling outside the app.

**Tech Stack:** TypeScript, Node.js, existing CLI and RSS collection modules, Vitest.

---
