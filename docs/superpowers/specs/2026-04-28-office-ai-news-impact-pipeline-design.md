# Office AI News Impact Pipeline Design

## Background

The current workspace already contains two useful but separate systems:

- `personal-tech-research-engine`
  - collects and normalizes external materials
  - scores and syncs research assets
  - is designed to support durable research inventory
- `personal-tech-writing-engine`
  - turns structured local materials into technical writing drafts
  - already has a high-level writing entrypoint design for project-based articles

These systems are individually useful, but they do not yet support the intended content workflow:

`official AI workplace news -> topic selection -> plain-language explainer draft`

The target editorial direction is also now clear:

- audience: ordinary office workers
- value: explain AI news in plain language
- scope: only news that changes work, roles, or workflow
- source bias: official product sources first
- first source domain: workplace product updates

The missing piece is not collection and not drafting. The missing piece is a stable editorial bridge between raw source materials and publishable writing.

## Goal

Design a three-stage pipeline that:

1. collects official workplace AI product updates
2. converts candidate updates into structured `Impact Card` drafts
3. lets the operator confirm which cards are worth writing
4. turns confirmed cards into plain-language explainers for ordinary office workers

The system should help answer:

`what changed, which work action changed, who is affected, and whether this is worth writing now`

## Non-Goals

This design does **not** aim to:

- cover all AI news sources in the first phase
- automate final publishing
- fully automate editorial judgment
- replace either existing project with a new monolith
- support developer-facing technical writing as the primary output
- build a web UI
- solve broad social-media distribution strategy

## Product Strategy

The chosen content strategy is:

`official workplace product updates -> workflow impact interpretation -> office-worker explainer`

Why this strategy:

- official sources are more trustworthy and easier to summarize responsibly
- workplace product updates map directly to everyday office actions
- this better matches the intended audience than model benchmarks or developer-platform news
- it creates a repeatable filter for what is worth covering

The first phase should prioritize official updates from tools such as:

- Microsoft 365
- Google Workspace
- Notion
- Feishu
- Slack
- Zoom

Model-company announcements may be used as supporting context later, but they are not the primary first-phase collection target.

## Chosen Architecture

The approved architecture is:

`research-engine -> impact-card layer -> writing-engine`

This avoids two bad extremes:

- raw research items flowing directly into writing with no editorial structure
- a writing system that has to rediscover relevance and audience fit from scratch

Each layer has one clear responsibility.

## System Boundaries

### 1. `personal-tech-research-engine`

Responsibilities:

- collect official update sources
- ingest and normalize raw source materials
- score and deduplicate materials
- classify candidate items into workplace-oriented product areas
- generate `Impact Card` drafts
- maintain a pending review pool for draft cards

Non-responsibilities:

- final article generation
- public-facing editorial polish
- final publication decisions without operator confirmation

### 2. `Impact Card` layer

Responsibilities:

- convert source material into a stable editorial decision object
- capture the work-action change implied by the update
- preserve the operator's review decision
- provide the only formal handoff into writing

Non-responsibilities:

- long-form article writing
- source collection
- generic project-writing orchestration

### 3. `personal-tech-writing-engine`

Responsibilities:

- read confirmed `Impact Card` inputs
- produce structured explainer drafts
- preserve audience-appropriate tone and article structure
- reuse the existing writing workflow where possible

Non-responsibilities:

- rediscover whether a news item is worth writing
- act as the primary research inventory
- infer editorial priority from raw source text alone

## Impact Card Definition

The `Impact Card` is the central product interface of this design.

It is not a source card and not an article draft.

It is a structured editorial bridge whose purpose is:

`help the operator decide whether a source update should become a plain-language workplace explainer`

### Required Fields

Each `Impact Card` must include at least:

- `id`
- `source_title`
- `source_url`
- `source_type`
  - `blog | docs | release | changelog`
- `publisher`
- `published_at`
- `update_summary`
- `product_area`
  - `search | writing | meetings | spreadsheets | collaboration | knowledge-management | automation | other`
- `changed_workflow_action`
- `target_worker_types`
- `why_it_matters`
- `actionability`
  - `now | watch | ignore`
- `write_priority`
  - `high | medium | low`
- `confidence`
- `editor_status`
  - `pending | approved | watch | rejected`
- `editor_note`

### Editorial Rule

The first-phase hard gate is:

`If the system cannot clearly state the changed_workflow_action, the card must not advance to writing.`

This keeps the pipeline aligned with the content strategy of explaining concrete workplace change rather than abstract AI hype.

## Human Review Model

The first phase must use:

`machine-generated draft cards + operator confirmation before writing`

This review loop should stay intentionally small.

The operator only needs to answer:

1. Did this update clearly change a real work action?
2. Is this worth explaining to ordinary office workers?
3. Should this be written now, watched, or ignored?

The operator is not expected to rewrite the entire card from scratch.

## Research-Engine Additions

The research project already supports collection, ingestion, scoring, and sync. To support this pipeline it must add four capabilities.

### 1. Official Workplace Source Configuration

The system needs a source layer that explicitly describes workplace-product sources.

Each configured source should include:

- source name
- publisher
- source URL
- source kind
  - RSS, release feed, docs updates, blog page, manual URL
- product family
- default priority

This allows downstream logic to reason about product ecosystem and source trust level.

### 2. Workplace Action Classification

The research layer must add a lightweight classification pass that maps content into workplace action categories such as:

- searching for information
- writing first drafts
- summarizing meetings
- analyzing spreadsheets
- collaborating on documents
- managing notes and knowledge
- handling tasks or approvals

This classification is a structured hint, not the final editorial decision.

### 3. Impact Card Draft Generation

The research layer must add a new output stage that transforms ingested source materials into `Impact Card` drafts.

This stage may use models, but it must remain auditable and draft-oriented.

The draft generator should aim to extract:

- what changed
- where in the product it changed
- which work action is affected
- whether the change appears actionable now or is better watched

### 4. Pending Impact Queue

Draft cards must be stored in a queue for operator review.

This queue should support at least three outcomes:

- approve
- watch
- reject

The queue is the main editorial control point for the first phase.

## Writing-Engine Additions

The writing project should add a second high-level writing lane alongside project-based writing.

### New High-Level Entry

Add a command shaped like:

```bash
ptce write impact-card \
  --card-path /path/to/card.json \
  --article-type news-brief \
  --reader "ordinary office workers" \
  --stop-at draft \
  --render json
```

The exact transport can evolve, but the writing layer must explicitly accept confirmed `Impact Card` inputs rather than forcing callers to repackage them as project materials.

### Supported First-Phase Article Types

- `news-brief`
  - one official update explained quickly
- `news-explainer`
  - one important update explained in more depth
- `weekly-roundup`
  - several confirmed cards turned into one summary article

### Writing Principle

The writing layer is responsible for expression, not for rediscovering judgment.

That means confirmed cards should provide the main answers to:

- why this matters
- who is affected
- whether the audience should act now or simply watch

The writing layer should focus on turning those decisions into clear and readable prose.

## Draft Structure Rules

The first-phase article structures should be fixed and predictable.

### `news-brief`

- what changed
- what it means in plain language
- which work action changed
- whether ordinary office workers should care now

### `news-explainer`

- what happened
- why this update matters
- which workflow actually changed
- who is affected first
- what judgment the reader should make now

### `weekly-roundup`

- the most important updates this week
- which work actions they changed
- which are worth trying now
- which are worth watching only

These structures should be treated as product rules, not optional stylistic suggestions.

## Skill Design

The design should not collapse into one large skill.

The first-phase skill model should use three skills:

### 1. `official-workflow-research`

Primary home:

- `personal-tech-research-engine`

Purpose:

- run collection for official workplace sources
- generate `Impact Card` drafts
- populate the pending review queue

### 2. `impact-card-editor`

Primary home:

- initially near `personal-tech-research-engine`

Purpose:

- review draft cards
- assign `approved`, `watch`, or `rejected`
- add short editor notes
- prepare confirmed cards for writing

### 3. `work-news-writing`

Primary home:

- `personal-tech-writing-engine`

Purpose:

- turn confirmed cards into `news-brief`, `news-explainer`, and `weekly-roundup` drafts
- preserve the intended plain-language workplace-news tone

## Data Flow

The intended first-phase flow is:

1. collect official workplace updates
2. ingest and normalize source materials
3. score and deduplicate materials
4. classify workplace action hints
5. generate draft `Impact Card` objects
6. place cards into pending review
7. operator marks cards as `approved`, `watch`, or `rejected`
8. writing engine consumes approved cards only
9. writing engine outputs a draft explainer article

## Why This Design

This design is approved because it matches the real product bottleneck.

The problem is not raw information access.

The problem is stable editorial transformation:

`from official update -> to concrete workplace impact -> to readable explanation`

The `Impact Card` layer keeps that transformation explicit, reviewable, and reusable.

It also preserves clean system boundaries:

- research remains about collection and interpretation support
- writing remains about narrative output
- editorial judgment remains visible instead of being hidden inside one opaque prompt

## First-Phase Success Criteria

The first phase is successful if:

- official workplace sources can be collected reliably
- candidate updates can be converted into consistent `Impact Card` drafts
- operator review is fast and lightweight
- approved cards can generate readable explainers for ordinary office workers
- the system reduces time from source discovery to article draft without losing editorial control

## Rejected Alternatives

### Direct research-to-writing handoff

Rejected because writing would receive unstructured source material and be forced to redo editorial selection.

### Single monolithic skill

Rejected because collection, review, and writing evolve at different rates and should remain independently testable.

### Fully automatic publish pipeline

Rejected because first-phase judgment quality matters more than autonomy, and editorial trust is the product.
