# RSS Ingest Failure Tolerance Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prevent one article fetch failure from aborting an entire RSS run.

**Architecture:** Keep collection successful even when individual article pages reject body fetches. Convert per-item ingest failures into persisted reject materials so the pipeline can continue, preserve provenance, and avoid writing broken notes.

**Tech Stack:** TypeScript, Node.js, existing pipeline and evaluation modules, Vitest.

---
