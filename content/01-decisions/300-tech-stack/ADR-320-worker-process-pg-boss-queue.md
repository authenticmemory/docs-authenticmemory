---
version: 0.1
modified: 2026-12-14
---
# Separate worker process with a pg-boss queue
Architectural Decision Record (ADR) **320**

## Description

Run bulk import, bulk signing fan-out, anchoring, upgrade sweeps and deletions in a separate worker process, built from the same image as the web application, with work delivered by pg-boss queues stored in the existing PostgreSQL database.

## Status

Accepted. 

## Context / Requirement Reference

Institutions import manifests of up to about a million rows. Building, signing, stamping and upgrading that many records is CPU-bound work lasting minutes.

At first this work ran inside the web process. The event loop that answers health probes and officers was also hashing tens of thousands of records. After a first split to a worker, each bulk job still ran as one long task on one core, with no retry limit, no back-off, no expiry for a chunk whose worker had died and no record of which part had failed.

The design therefore has to:

- keep request handling responsive while bulk work runs;
- let work be spread over several processes or hosts;
- survive restarts without anyone acting, and never submit the same batch to the OpenTimestamps calendars twice;
- add no secrets or signing capability to the process doing the work.

## Decision

- **Worker process.** `gami-worker` runs `src/worker/index.ts` from the same image as `gami-webapp`. The web process sets `RUN_BACKGROUND_JOBS=false`. With the flag unset, the web process runs the same jobs itself, which is the rollback path.
- **Queue.** **pg-boss** (`12.35.1`, pinned exactly) in the existing PostgreSQL, in its own `pgboss` schema. One queue per stage: import, delete, sign chunk, stamp chunk root, stamp submit, stamp chunk, upgrade chunk, OpenTimestamps sweep (hourly) and upload sweep.
- **One job per chunk.** A singleton key per chunk prevents duplicate queueing. Every write is conditional on the record's current status, so a duplicate delivery changes nothing.
- **The reconciler is the only thing that enqueues.** Routes and fan-ins only change job rows. Every two seconds the reconciler reads those rows and queues what is due. The job rows stay the source of truth; a lost queue row is recovered on the next pass.
- **Scaling.** One CPU-bound job per process. Run more worker containers to parallelise. In production the worker can run on its own server.
- **No secrets beyond need.** The worker holds the database URL, SMTP and bucket credentials. It holds no session secret and no key material.

## Rationale

From the plan's decision table and requirements:

- **pg-boss over BullMQ and Redis:** job state already lives in PostgreSQL; no new service is needed; a state change and its enqueue can share the database. Reverse if throughput needs grow far beyond about 70 chunk jobs per million records.
- **Reconciler as sole enqueuer:** no state change can lose its enqueue, and no route has to share a transaction with the queue library. Up to two seconds of latency does not matter for jobs that run for minutes.
- **Fan-in by the application's own conditional state:** correctness should not rest on an unverified library feature.
- **No signing in the worker:** signing happens on the officer's hardware key; a worker that could sign would add attack surface for no gain.

## Assumptions

- PostgreSQL can carry both the records and the queue at target volume. 
- Workers and web process always run the same commit. The production deploy workflow redeploys the worker server to the commit the web application reports.

## Alternatives Considered

- **BullMQ on Redis.** Rejected: a new stateful service, and enqueue could not share a transaction with the job rows.
- **Keep work in the web process.** Rejected: probes and officers would wait on bulk work.
- **The first worker's own polling loop** Replaced: no retry, back-off, expiry or per-chunk failure record.