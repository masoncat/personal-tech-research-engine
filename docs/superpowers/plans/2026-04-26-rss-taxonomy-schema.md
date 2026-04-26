# RSS Taxonomy Schema Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extend RSS feed configuration with taxonomy metadata (`folder`, `tier`, `weight`, `siteUrl`) and make scoring use those signals.

**Architecture:** Normalize taxonomy defaults at config-load and OPML-import time, then carry feed metadata through raw records into material evaluation. Keep the scoring change narrow: tier and weight should bias routes without replacing content-based heuristics.

**Tech Stack:** TypeScript, Node.js, existing config/import/pipeline modules, Vitest.

---
