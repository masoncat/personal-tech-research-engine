# Inoreader OPML Upstream Design

## Purpose

This document records the recommended way to use Inoreader as an RSS upstream for `personal-tech-research-engine`.

The chosen direction is:

`Inoreader for subscription management -> OPML export -> local import into project sources`

## Why OPML First

`import-opml` means the project can read a subscription export file from a feed reader and turn it into local source configuration.

This should be the first Inoreader-related integration because it has the lowest coupling.

Benefits:

- does not require Inoreader API access
- works with Inoreader, Feedly, NewsBlur, and other OPML-capable readers
- keeps the research engine in control of fetching, scoring, deduplication, and Obsidian sync
- allows the feed reader to remain an upstream source manager instead of becoming core infrastructure

## Role Of Inoreader

Inoreader should be treated as:

- a feed discovery tool
- a feed organization UI
- an optional upstream monitoring layer

It should not be treated as:

- the primary article database
- the long-term knowledge store
- the system of record for research assets

## Recommended Data Flow

The preferred flow is:

`Inoreader subscriptions -> OPML export -> sources import-opml -> local rssFeeds config -> collect/ingest/score/sync`

This keeps the project architecture aligned with the local-first design:

- Inoreader owns source curation convenience
- this project owns ingestion and knowledge production

## Command Shape

The next CLI addition should be:

```bash
sources import-opml --path ./subscriptions.opml
```

Expected behavior:

1. parse the OPML file
2. extract feed title, XML URL, HTML URL, and folder/category path when available
3. normalize feeds into local source definitions
4. merge them into project config without duplicating existing feed URLs
5. print a summary of imported, skipped, and updated feeds

## Scope For First Implementation

The first implementation of `sources import-opml` should support:

- OPML files exported from Inoreader
- nested outlines used as folders/categories
- feed URL deduplication by XML URL
- safe merge into the existing config file

It should not initially require:

- live Inoreader API authentication
- article import from Inoreader stream contents
- unread-state sync
- bidirectional sync back into Inoreader

## Config Mapping

Imported OPML subscriptions should map into the local RSS source configuration.

Recommended fields per feed:

```json
{
  "url": "https://example.com/feed.xml",
  "title": "Example Feed",
  "siteUrl": "https://example.com",
  "folder": "AI Coding/Agents"
}
```

If the OPML file lacks some fields, the importer should preserve the feed URL and populate the rest only when available.

## Architectural Rule

Even after `import-opml` exists, the project should continue to fetch the original RSS feeds directly.

The engine should not depend on Inoreader article payloads for the main ingestion path unless a later use case explicitly requires:

- newsletter feeds
- monitoring feeds
- web feeds for sites without RSS
- social source bridges exposed only through Inoreader

## Follow-Up Path

The recommended integration order is:

1. `sources import-opml`
2. config editing helpers such as `sources list`, `sources add`, and `sources remove`
3. optional `sources sync-inoreader` if API-based subscription sync becomes necessary later

This sequence preserves portability while still leaving room for deeper integration in the future.
