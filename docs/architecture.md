# Architecture Overview

This document explains the design of the job import system: data flow, components, and key decisions.

## Goals

- Fetch jobs from multiple external RSS/XML feeds.
- Convert XML to JSON and normalize job data.
- Use a Redis-backed queue to import jobs into MongoDB in the background.
- Track per-import run history and statistics.
- Provide a simple admin UI to inspect import history.

## High-Level Components

- **Backend (`/server`)** – Node.js + Express
  - MongoDB (Mongoose) for persistence
  - Redis + BullMQ for queue and workers
  - Cron-based scheduler to kick off imports
  - REST API for import logs
- **Frontend (`/client`)** – Next.js
  - List view of import logs
  - Detail view per import

## Data Model

### Job

Stored in MongoDB:

- `externalId: string` – unique per source
- `source: string` – e.g. `jobicy`, `higheredjobs`
- `title, company, location, type, category, url, description`
- `publishedAt: Date`
- `raw: object` – original parsed feed item
- `createdAt, updatedAt` (timestamps)

Unique index on `{ externalId, source }` to dedupe.

### ImportLog

Stored in MongoDB (`import_logs` collection):

- `feedUrl: string`
- `source: string`
- `status: 'pending' | 'running' | 'completed' | 'failed'`
- `startedAt, finishedAt`
- `totalFetched`
- `totalEnqueued`
- `totalImported`
- `newJobs`
- `updatedJobs`
- `failedJobs`
- `failures[]` with `{ jobExternalId, reason }`
- `createdAt, updatedAt` (timestamps)

## Import Flow

1. **Cron scheduler** (`node-cron`)
   - Runs on `IMPORT_CRON` (default: hourly).
   - For each configured feed URL:
     - Creates an `ImportLog` with `status: running`.
2. **Fetch & parse feed**
   - `jobSourceService.fetchAndParseFeed(feedUrl)` uses `axios` to fetch XML and `xml2js` to parse.
   - Items are extracted from typical RSS paths (e.g. `rss.channel.item`).
3. **Normalize jobs**
   - `normalizeJob(item, source)` converts a feed-specific item into a common structure.
   - There are source-specific branches for `jobicy` and `higheredjobs`, plus a fallback.
4. **Enqueue jobs**
   - For each normalized job:
     - `enqueueJob(importLogId, feedUrl, source, normalizedJob)` adds a BullMQ job to the `job-import-queue`.
   - `ImportLog.totalFetched` and `totalEnqueued` are updated.
5. **Worker processing**
   - A BullMQ `Worker` consumes jobs from `job-import-queue` with configurable concurrency
     (`JOB_IMPORT_CONCURRENCY`).
   - Each job:
     - Upserts into the `Job` collection on `{ externalId, source }`.
     - Determines whether the operation created a new record or updated an existing one.
     - Atomically increments counters on the corresponding `ImportLog`:
       - `totalImported`
       - `newJobs` or `updatedJobs`
     - On failure, increments `failedJobs` and pushes a failure entry.
6. **Completion detection**
   - After each job (completed or failed), `maybeMarkImportComplete(importLogId)`
     recalculates processed = `newJobs + updatedJobs + failedJobs` and compares
     with `totalEnqueued`.
   - When all jobs are processed, `status` is set to `completed` and `finishedAt` stamped.

## Queue & Retry Strategy

- Queue: `job-import-queue` (BullMQ)
- Backed by Redis (`REDIS_URL`).
- Jobs have configurable retry and exponential backoff:
  - `IMPORT_MAX_RETRIES` (default 3)
  - `IMPORT_BACKOFF_MS` (default 2000 ms)

## API Surface

- `GET /api/import-logs` – Paginated list of import logs
- `GET /api/import-logs/:id` – Single import log with failures
- `POST /api/import-logs/run` – Start a manual import for a single feed URL (simple variant)
- `GET /api/health` – Health check

The Next.js frontend uses these endpoints via `fetch`.

## Frontend UI

- **Imports list** (`/imports`)
  - Table columns:
    - File Name (feed URL)
    - Timestamp (`startedAt`)
    - Status
    - Total (imported)
    - New
    - Updated
    - Failed
  - Each row links to `/imports/[id]`.

- **Import detail** (`/imports/[id]`)
  - Shows core fields: feed URL, source, status, timestamps.
  - Summary stats: total fetched/imported, new/updated/failed.
  - Table of failed jobs with reasons.

## Scalability & Evolution

- **Separation of concerns**
  - Fetching/parsing, queueing, and DB writes are separated into services and worker.
  - This allows future extraction into independent microservices (e.g. fetcher service, importer service).
- **Configuration-driven**
  - Feeds and concurrency are environment-driven, making it easy to adjust per environment.
- **Potential Extensions**
  - Real-time updates via WebSockets or Server-Sent Events by emitting worker events.
  - Dedicated feed configuration collection in MongoDB.
  - More advanced deduplication or conflict resolution logic.

## Assumptions

- External feeds are reachable and in RSS-like XML format.
- `externalId` can be derived from `guid` or `link` fields.
- Exact job field mapping may be adjusted as feeds evolve.
- Single worker process is sufficient for assignment scope; scaling horizontally would
  simply require more worker processes connected to the same Redis instance.
