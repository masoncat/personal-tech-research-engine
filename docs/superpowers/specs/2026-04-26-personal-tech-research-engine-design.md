# Personal Tech Research Engine Design

## Background

`personal-tech-research-engine` is an independent project that serves the production side of a personal writing workflow.

It does not own article drafting or rewrite workflows. Its job is to continuously collect, evaluate, organize, and synthesize research materials so that a separate writing system can consume higher-quality inputs.

The project is designed around two primary outcomes:

- a sustainable personal knowledge base
- topic-specific deep research packages

The user has already fixed several core constraints for the first version:

- final knowledge assets should be stored in Obsidian
- source priority is `papers/blogs/docs -> news/RSS -> GitHub`
- the system should support both subscription-driven accumulation and manually triggered deep research
- high-scoring materials should be auto-ingested without review
- manual research tasks may require pre-ingestion review for gray-area materials
- weekly curation is required to prevent knowledge quality decay
- the primary operator interface is CLI
- runtime is local-first, but external APIs and model providers are allowed
- input support should cover structured sources plus normal web extraction and PDF text extraction
- the research agent should be proactive, but with layered guardrails

## Goal

Build an Obsidian-first personal research production engine that can:

- continuously collect materials from selected external sources
- score and route materials through a quality gate
- write durable research assets into Obsidian
- run a deep research workflow for a specific question
- produce a weekly curation package that keeps the knowledge base coherent

The first version is successful if it creates a stable, reusable research inventory rather than a one-off search demo.

## Chosen Approach

The approved approach is:

**Obsidian-first + CLI orchestration + layered proactive research agent**

This means:

- Obsidian is the final knowledge base and long-term asset store
- the project keeps its own task and pipeline state locally
- CLI is the main control surface for collection, scoring, research, and curation
- external APIs may be used for extraction, scoring, classification, and synthesis
- the agent expands research paths actively, but only within a bounded search policy

Rejected alternatives:

- **database-first research backend**
  - too heavy for the first version
  - risks turning Obsidian into a secondary export target
- **agent-first research explorer**
  - strong on exploration, weak on long-term knowledge discipline
  - too likely to create ungoverned note sprawl

## Product Definition

The project should be treated as:

`a content-production operating system for a personal research-driven writer`

Its responsibilities are:

1. continuous collection
2. quality gating
3. research synthesis
4. weekly knowledge governance

It is explicitly not responsible for the writing-stage content generation workflow.

## Scope

### In Scope

- source collection for:
  - papers
  - blogs
  - technical documentation
  - news and RSS
  - GitHub repositories and related metadata
  - manual URL, PDF, and Markdown inputs
- text extraction from ordinary web pages
- text extraction from PDFs
- metadata normalization
- material scoring by:
  - relevance
  - quality
  - novelty
- duplicate detection
- conflict detection
- Obsidian write-back for durable assets
- topic-oriented deep research tasks
- weekly curation output
- CLI-based operation

### Out of Scope

- Web UI
- multi-user collaboration
- complex anti-bot scraping
- image-centric ingestion pipelines
- OCR as a first-class MVP flow
- database-first architecture
- automated publishing into the writing-side project

## Primary Outputs

The first version should produce the following persistent artifacts:

1. `Source Card`
   - one note per ingested material
   - records source metadata, extracted summary, score, evidence, and topic links

2. `Research Summary`
   - a synthesized note for one question domain
   - records claims, evidence, conflicts, open questions, and topic candidates

3. `Topic Index`
   - the long-term entry page for one question domain
   - links source cards, research summaries, and related questions

4. `Weekly Digest`
   - summarizes new insights and changes across topics each week

5. `Weekly Triage`
   - lists duplicates, conflicts, low-confidence items, metadata gaps, and stale inventory

## Information Architecture

The approved topic model is:

`long-term research direction -> question domain -> research assets`

This avoids relying only on tags and creates a stable hierarchy for long-term maintenance.

Recommended examples:

- `AI Coding -> Why Agent Workflow Fails`
- `AI Coding -> MCP Real Adoption Value`
- `Knowledge Management -> Personal Research Operating Systems`

## Obsidian Storage Layout

The first version should use an explicit folder structure:

```text
Vault/
  00 Inbox/
  01 Topics/
    AI Coding/
      README.md
      Why-Agent-Workflow-Fails/
        Topic Index.md
        Research Summary.md
  02 Sources/
    Articles/
    Papers/
    Docs/
    News/
    GitHub/
  03 Weekly/
  04 Reviews/
```

Design intent:

- folders express durable structure
- frontmatter expresses machine-readable metadata
- internal links connect materials, summaries, and topic indexes

## Obsidian Metadata Contract

Every persisted note should include a stable metadata layer. The minimum schema is:

```yaml
type: source-card | research-summary | topic-index | weekly-digest | weekly-triage
topic: AI Coding
question: Why Agent Workflow Fails
source_type: paper | article | doc | news | github
status: auto-ingested | pending-review | curated
score:
  relevance: 0-100
  quality: 0-100
  novelty: 0-100
  total: 0-100
source_url: https://example.com
published_at: 2026-04-20T00:00:00.000Z
collected_at: 2026-04-26T00:00:00.000Z
tags:
  - ai-coding
  - agent-workflow
```

Rules:

- `Source Card` and `Research Summary` remain separate artifacts
- AI-generated synthesis must not replace source traceability
- summaries must preserve explicit source references

## System Architecture

The first version should be decomposed into six modules.

### 1. Source Connectors

Responsibilities:

- connect to supported source types
- fetch raw source payloads and source metadata
- enforce source-specific access rules

Non-responsibilities:

- scoring
- synthesis
- Obsidian write-back

### 2. Ingestion Pipeline

Responsibilities:

- extract body text from web pages
- extract text from PDFs
- normalize metadata
- clean and standardize material content
- output a unified material object

### 3. Evaluation Engine

Responsibilities:

- compute relevance, quality, and novelty scores
- detect duplicates
- detect conflicting claims or evidence
- route materials into downstream states

### 4. Knowledge Writer

Responsibilities:

- write source cards into Obsidian
- update topic indexes
- write research summaries
- write weekly digest and weekly triage outputs

This module owns vault paths, naming, frontmatter, and internal links.

### 5. Research Agent

Responsibilities:

- run a question-oriented research workflow
- reuse local inventory first
- expand search paths under source policy constraints
- assemble a topic research package

### 6. Weekly Curator

Responsibilities:

- scan new inventory by week
- generate `Weekly Triage`
- generate `Weekly Digest`
- surface deterioration risks in the knowledge base

## CLI Surface

The recommended first-version command surface is:

- `collect`
  - collect new materials from configured sources
- `ingest`
  - run extraction, cleaning, and normalization on raw materials
- `score`
  - run evaluation, duplicate detection, and conflict detection
- `review`
  - inspect gray-area materials for manual research tasks
- `sync`
  - write approved or auto-approved assets into Obsidian
- `research run`
  - start a deep research task for one question domain
- `research refresh`
  - refresh an existing topic with new inventory and new search passes
- `weekly digest`
  - generate weekly research summary output
- `weekly triage`
  - generate weekly cleanup and review output
- `topics`
  - manage long-term directions and question domains
- `sources`
  - manage source definitions, whitelists, RSS lists, and GitHub targets

## Domain Model

The domain should stay compact, but reflect the real workflow.

### Topic

- `id`
- `name`
- `slug`
- `parentDirectionId`
- `status`
- `createdAt`
- `updatedAt`

### QuestionDomain

- `id`
- `topicId`
- `title`
- `slug`
- `summary`
- `status`
- `createdAt`
- `updatedAt`

### Material

- `id`
- `sourceType`
- `sourceUrl`
- `title`
- `content`
- `publishedAt`
- `collectedAt`
- `normalizedMetadata`
- `topicCandidates[]`
- `questionCandidates[]`

### MaterialEvaluation

- `materialId`
- `relevanceScore`
- `qualityScore`
- `noveltyScore`
- `totalScore`
- `duplicateOf[]`
- `conflictFlags[]`
- `route`

Supported first-version routes:

- `auto-ingest`
- `review`
- `archive`
- `reject`

### ResearchTask

- `id`
- `questionDomainId`
- `mode`
- `status`
- `sourceScope`
- `createdAt`
- `updatedAt`

Supported first-version task modes:

- `subscription`
- `manual`

### ResearchSummary

- `id`
- `questionDomainId`
- `claimBlocks[]`
- `supportingEvidence[]`
- `conflictingEvidence[]`
- `openQuestions[]`
- `topicCandidates[]`
- `generatedAt`

### WeeklyCurationRecord

- `id`
- `weekStart`
- `digestPath`
- `triagePath`
- `coveredTopics[]`
- `generatedAt`

## Task Types

The system must distinguish between two task classes.

### Subscription Tasks

Purpose:

- continuously accumulate inventory

Recommended flow:

`source poll -> collect -> ingest -> score -> route -> sync -> weekly curate`

Rules:

- high-scoring materials are auto-ingested
- low-value items should not interrupt the user
- daily flow should minimize manual friction

### Manual Research Tasks

Purpose:

- produce a usable research package for a specific question domain

Recommended flow:

`define question -> collect from local stock -> targeted search -> ingest -> score -> review if needed -> sync -> synthesize -> research package`

Rules:

- local inventory is reused before external expansion
- high-scoring materials are still auto-ingested
- only gray-area materials require pre-ingestion review

## Material Routing Rules

The first version should use four explicit routing outcomes:

1. `auto-ingest`
   - high score
   - immediately written into the durable knowledge flow

2. `review`
   - borderline score
   - only relevant to manual tasks

3. `archive`
   - low priority but worth remembering for deduplication or later reference

4. `reject`
   - clearly low-quality or unrelated

This routing model keeps the pipeline legible and simplifies weekly governance.

## Weekly Governance

Weekly governance is a first-class requirement, not a reporting extra.

The system should generate two artifacts every week:

### Weekly Triage

Must include:

- duplicate candidates
- conflicting claims
- low-confidence materials
- metadata gaps
- high-value materials not yet connected to topic indexes or research summaries
- stale materials that never contribute to any research output

### Weekly Digest

Must summarize:

- new topic-level insights
- new supporting or disconfirming evidence
- changes in important question domains
- candidate topics worth upgrading into manual research tasks
- candidate topics worth handing off to the writing-side project

The weekly curation layer exists to prevent:

- duplicate sprawl
- silent contradiction
- high-value material decay into unused inventory

## Research Agent Search Policy

The approved agent behavior is `layered proactivity`.

### Default Mode

Use proactive expansion only inside configured source boundaries:

- whitelisted sites
- approved paper sources
- configured RSS feeds
- configured GitHub targets
- references discovered from already-ingested materials

### Escalation Mode

Switch into broader search only when at least one of these conditions is true:

- evidence is insufficient
- source inventory is too sparse for the question domain
- major claims conflict with each other

This preserves agency without turning the system into an unbounded crawler.

## Scoring Strategy

The scoring system should operate on two levels.

### Material Score

Judges one material by:

- relevance
- quality
- novelty

### Evidence Score

Judges one claim by:

- support from multiple high-quality sources
- presence of disconfirming evidence
- source freshness
- source diversity

This distinction helps prevent research summaries from becoming simple piles of article summaries.

## Deduplication Strategy

Deduplication should happen at three levels:

1. source-level duplication
   - identical URL
   - identical PDF
   - identical GitHub object

2. content-near-duplication
   - different links with materially similar body content

3. claim-near-duplication
   - different sources repeating the same conclusion

The goal is not only to reduce repeated files, but also to reduce repeated ideas.

## Conflict Handling

Conflicts should be explicit.

The system should:

- flag contradictory materials within the same question domain
- preserve both supporting and opposing evidence
- record current provisional judgment
- record unresolved questions for later validation

Every `Research Summary` should distinguish:

- supported claims
- conflicting claims
- unresolved questions
- topic candidates

## Risk Controls

The first version should enforce four hard rules:

1. whitelisted sources are preferred over open-ended search
2. every synthesized conclusion must remain traceable to source cards
3. generated synthesis must distinguish source facts from model inference
4. every research summary must record generation time and source scope

These constraints are required for reliability and future maintenance.

## AI Responsibility Boundary

The first version allows deep AI involvement, but within constrained responsibilities.

The model may:

- summarize sources
- classify materials
- assist scoring
- detect duplicates and conflicts
- expand search paths within policy
- generate research summary drafts
- produce weekly digest drafts

The model may not:

- silently replace source evidence
- treat model inference as confirmed fact
- overwrite durable knowledge assets without traceable provenance

## MVP Boundary

The MVP should stay inside one stable chain:

`source configuration / manual input -> collection -> extraction -> scoring -> Obsidian sync -> manual research task -> research package -> weekly curation`

The MVP must support:

- papers, blogs, technical docs, news/RSS, GitHub, URL/PDF/Markdown input
- ordinary web page extraction
- PDF text extraction
- scoring and routing
- Obsidian note writing
- manual deep research runs
- weekly digest and weekly triage generation

The MVP should not attempt:

- web dashboards
- collaborative review workflows
- advanced anti-bot infrastructure
- image-native pipelines
- writing-side publication automation

## Acceptance Criteria

### Collection Acceptance

- configured sources can be collected repeatedly
- ordinary web pages and PDFs produce usable extracted text
- repeated runs do not create uncontrolled duplicate source cards

### Knowledge Base Acceptance

- high-scoring materials are automatically written into correct Obsidian locations
- source cards contain usable metadata, score fields, and source traceability
- topic indexes connect the right source cards and summaries

### Research Acceptance

- a manual research task reuses local inventory first
- targeted expansion can add new evidence where needed
- generated summaries distinguish supported claims, conflicting claims, open questions, and topic candidates

### Weekly Governance Acceptance

- weekly triage is generated automatically
- weekly digest is generated automatically
- the weekly outputs identify at least some duplicates, conflicts, and stale assets

### Operational Acceptance

- all core workflows are runnable from CLI
- failed tasks can be retried
- external API failure does not corrupt existing Obsidian assets
- every research conclusion is traceable back to source cards

## Next Step

After this design is approved, the next artifact should be an implementation plan for the MVP in `docs/superpowers/plans/`.

That plan should break the work into small tasks covering:

- project scaffolding
- source connector architecture
- ingestion and extraction pipeline
- scoring and routing
- Obsidian writer
- manual research workflow
- weekly curation flow
- verification and acceptance tests
