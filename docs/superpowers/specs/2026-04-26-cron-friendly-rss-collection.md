# Cron-Friendly RSS Collection

## Purpose

This document defines the quick scheduling feature for RSS collection.

The feature is intentionally narrow:

- no internal scheduler
- no daemon process
- no background service management

Instead, the project exposes a stable CLI command for external schedulers.

## Command

```bash
node --import tsx src/cli.ts collect-rss --config ./research-engine.config.json
```

## Intended Use

This command is designed for:

- `cron`
- `launchd`
- other external task schedulers

It should only:

1. load configured RSS feeds
2. collect raw RSS items
3. persist them into local state
4. print a short summary line for logs

## Non-Goals

This command does not:

- run ingestion
- run scoring
- write to Obsidian
- manage scheduling itself

Those stages remain separate on purpose.

## Example Cron

```cron
*/30 * * * * cd /Users/a1234/Workspace/personal-tech-research-engine && node --import tsx src/cli.ts collect-rss --config ./research-engine.config.json >> /tmp/personal-tech-research-engine-rss.log 2>&1
```
