# AI Coding Primary Rules Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add folder-aware keyword bias so `AI Coding/Primary` feeds favor official coding/agents/tooling updates over unrelated official news.

**Architecture:** Extend the scoring engine with a narrow rule set keyed off `feedFolder` and `feedTier`, then surface those feed metadata fields in rendered source cards for traceability.

**Tech Stack:** TypeScript, Node.js, existing scoring and sync modules, Vitest.

---
