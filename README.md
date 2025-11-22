# Knovator Task - README & Documentation

## Overview
This repository contains a Next.js client and a Node.js server for importing, processing and tracking jobs. The layout is:

- server/ — Node.js API, job processing, cron and queue integration
- client/ — Next.js frontend (app directory)

## Prerequisites
- Node.js 18+ (or LTS)
- npm or yarn
- Redis (for job queue)
- A database (as used by the server; provide connection string via environment variables)

## Setup

1. Clone the repository.
2. Install dependencies:
   - Server: cd server && npm install
   - Client: cd client && npm install
3. Configure environment:
   - Copy server/.env.example to server/.env (if present) and set required variables. Typical keys:
     - PORT — server port (e.g. 3001)
     - DATABASE_URL or DB_CONNECTION — database connection string
     - REDIS_URL — Redis connection
     - Other keys used by cron, job processing or authentication as required

## Development

- Start server (development):
  - cd server
  - npm run dev
  - Or: node src/index.js (if package scripts are not defined)
- Start client (development):
  - cd client
  - npm run dev

## Production

- Build client:
  - cd client && npm run build && npm start
- Start server:
  - cd server && npm run build && npm start
- Ensure Redis and database services are available and .env is configured.

## Server Structure (high level)
- src/index.js — server entry
- src/cron/importCron.js — cron jobs that schedule import tasks
- src/queue/jobQueue.js — job queue setup
- src/lib/db.js — database connectivity
- src/models — Mongoose/ORM models (ImportLog.js, Job.js)
- src/routes — API route handlers (health.js, importLogs.js)
- src/services/jobSourceService.js — logic to fetch/process job sources

## API (examples)
- GET /health — health check
- GET /import-logs or GET /api/import-logs — fetch import logs (see routes/importLogs.js)
Refer to route files for exact paths and query parameters.

## Job Processing
- Jobs are enqueued via jobQueue and processed by workers.
- Cron schedules (importCron.js) enqueue recurring import jobs.
- Ensure Redis is reachable for the job queue to work.

## Logs & Monitoring
- Import logs are persisted via models/ImportLog.js.
- Monitor queue size and job failures through your Redis/queue monitoring tools.

## Contributing
- Follow existing code patterns.
- Keep changes small and focused; add tests where applicable.
- Update documentation and README when adding or changing features.

## Troubleshooting
- Check server logs for startup errors.
- Verify environment variables and connections (DB & Redis).
- If jobs are not running, confirm cron schedule and queue worker are active.

---

This README provides a concise guide to get started and where to look for implementation details. For file-level documentation, consult the relevant files under server/src and client/src/app.