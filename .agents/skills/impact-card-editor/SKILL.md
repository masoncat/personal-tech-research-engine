---
name: impact-card-editor
description: Use when reviewing pending impact-card drafts and deciding whether to approve, watch, or reject a workplace-news writing candidate.
---

# Impact Card Editor

Review pending cards quickly.

## Commands

- `node --import tsx src/cli.ts impact-cards list --status pending --config research-engine.config.json`
- `node --import tsx src/cli.ts impact-cards review --id impact-material-1 --decision approve --note "Write this as a short office-worker brief." --config research-engine.config.json`
