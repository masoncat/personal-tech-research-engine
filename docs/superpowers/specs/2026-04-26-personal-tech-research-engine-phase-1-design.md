# Personal Tech Research Engine Phase 1 Design

## Purpose

This document narrows the broader product design into a first executable implementation slice.

Phase 1 exists to deliver one reliable production chain:

`collect -> ingest -> score -> sync`

The output of this phase is a local CLI that can accept supported inputs, normalize them into durable materials, evaluate them with a deterministic scoring pipeline, and write approved `Source Card` notes into an Obsidian vault.

## Relationship To The Base Design

This document does not replace `2026-04-26-personal-tech-research-engine-design.md`.

It constrains the first implementation so the project ships a stable vertical slice before adding:

- manual deep research orchestration
- weekly digest generation
- weekly triage generation
- full topic index automation
- LLM-dependent synthesis

## Phase 1 Goals

Phase 1 must provide:

1. a runnable local CLI
2. supported input collection from:
   - manual URL
   - manual PDF
   - manual Markdown
   - RSS feed items
3. a unified `Material` representation
4. deterministic ingestion and normalization
5. rules-based scoring and routing
6. Obsidian write-back for `Source Card` notes
7. extension points for future LLM scoring and summarization

Phase 1 is successful if repeated runs produce a growing, deduplicated, traceable source inventory inside Obsidian without requiring external model access.

## Explicit Non-Goals

Phase 1 will not implement:

- `research run`
- `research refresh`
- `weekly digest`
- `weekly triage`
- automatic `Research Summary` generation
- automatic `Topic Index` synthesis beyond link placeholders
- GitHub source ingestion
- paper-specific connectors beyond generic URL or feed ingestion
- browser automation or anti-bot collection
- mandatory external API dependencies

These are intentionally deferred so the first slice remains locally testable and operationally simple.

## Technical Direction

Phase 1 will use:

- `TypeScript`
- `Node.js`
- a local CLI entrypoint
- local filesystem state
- Markdown output for Obsidian assets

The implementation should avoid a database in this phase.

Persistent runtime state should live in project-local files so that:

- retries are possible
- deduplication can compare against prior runs
- sync can be idempotent
- users can inspect and back up state without extra tooling

## Module Boundaries

Phase 1 will implement five modules.

### 1. CLI

Responsibilities:

- expose command entrypoints
- validate user input
- coordinate pipeline stages
- print human-readable run results

Initial command surface:

- `collect`
- `ingest`
- `score`
- `sync`
- `run-once`

`run-once` executes the full phase-1 chain in order for a selected input source or configured feed set.

### 2. Source Connectors

Responsibilities:

- accept manual URL input
- accept manual PDF path input
- accept manual Markdown path input
- poll RSS feeds
- produce raw source records with source metadata

Connector scope rules:

- URL collection supports ordinary article and documentation pages
- PDF collection starts from local files only
- Markdown collection starts from local files only
- RSS collection fetches feed metadata and linked item URLs

### 3. Ingestion Pipeline

Responsibilities:

- fetch or read source payloads
- extract readable text
- normalize metadata
- clean content into a shared shape

The ingestion output must be a unified `Material` object with at least:

- `id`
- `sourceType`
- `sourceUrl`
- `title`
- `content`
- `publishedAt`
- `collectedAt`
- `normalizedMetadata`

Extraction rules:

- URL sources use web-page readability extraction
- PDF sources use local PDF text extraction
- Markdown sources preserve the original text as the canonical body
- RSS items use feed metadata when present, then enrich from the linked page when available

### 4. Evaluation Engine

Responsibilities:

- compute `relevance`, `quality`, and `novelty`
- compute a `totalScore`
- detect exact duplicates
- assign a routing decision

Phase 1 scoring is rules-first.

The first implementation should rely on deterministic signals such as:

- title and body keyword overlap
- source type weighting
- content length and structure heuristics
- source recency when available
- duplicate URL or duplicate content hash

Phase 1 routes:

- `auto-ingest`
- `archive`
- `reject`

`review` is deferred until manual research workflows exist. Borderline materials should be routed to `archive` in this phase to keep behavior deterministic.

The evaluation layer must expose interfaces that allow later drop-in LLM-assisted scoring without rewriting pipeline orchestration.

### 5. Knowledge Writer

Responsibilities:

- map approved materials into Obsidian folder targets
- render `Source Card` Markdown files
- write frontmatter and traceable evidence fields
- avoid duplicate note creation on repeated syncs

Initial vault output targets:

- `02 Sources/Articles/`
- `02 Sources/Papers/`
- `02 Sources/Docs/`
- `02 Sources/News/`

If a material cannot be confidently mapped to a narrower bucket, it should default to the source-type bucket rather than inventing a topic folder.

## Local State Model

Phase 1 should maintain local project state for:

- collected raw source records
- normalized materials
- evaluations
- sync history

State shape can remain file-based, but it must preserve stable identifiers so repeated runs do not duplicate downstream notes.

Recommended state directories:

```text
data/
  raw/
  materials/
  evaluations/
  sync/
```

This state is operational, not the long-term knowledge base. Obsidian remains the durable knowledge destination.

## Material Routing Policy

Phase 1 routing behavior is intentionally simple.

### `auto-ingest`

Conditions:

- score exceeds the configured ingest threshold
- material is not a duplicate
- extracted content is non-empty

Behavior:

- material becomes eligible for Obsidian sync immediately

### `archive`

Conditions:

- material is usable but below ingest threshold
- or material is a duplicate worth retaining for provenance

Behavior:

- material is persisted locally
- material is not written into Obsidian in phase 1

### `reject`

Conditions:

- extraction failed beyond recovery
- content is empty or clearly irrelevant
- source is malformed or unsupported after normalization

Behavior:

- failure is recorded locally
- no Obsidian write occurs

## Obsidian Output Contract

Each synced `Source Card` must contain:

- required frontmatter from the base spec where applicable
- deterministic file naming
- source URL or local file provenance
- score breakdown
- short machine-generated extraction summary placeholder
- raw evidence excerpt or content preview

Phase 1 may generate the summary placeholder with deterministic truncation rather than model synthesis.

The writer must preserve traceability over elegance. Missing fields should be omitted only when the source genuinely does not provide them.

## Acceptance Criteria

Phase 1 is complete when all of the following are true:

1. `collect` can accept manual URL, PDF path, Markdown path, and RSS configuration input
2. `ingest` produces normalized materials with extracted text for each supported source type
3. `score` assigns deterministic scores and a route for every ingested material
4. duplicate URL or duplicate content does not create repeated source cards on `sync`
5. `sync` writes valid Obsidian Markdown notes for `auto-ingest` materials
6. repeated `run-once` execution is idempotent for already-synced materials
7. the codebase can be tested locally without any external API key
8. LLM scoring and summarization can be added later through explicit interfaces rather than a rewrite

## Implementation Consequence

The next implementation plan must optimize for:

- shipping a thin but complete vertical slice
- TDD around extraction, scoring, deduplication, and sync idempotency
- a code structure that can later absorb `research` and `weekly` workflows without discarding phase-1 modules
