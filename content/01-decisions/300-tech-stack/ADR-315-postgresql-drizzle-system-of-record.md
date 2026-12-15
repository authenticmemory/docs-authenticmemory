---
version: 0.1
modified: 2026-12-14
---
# PostgreSQL with Drizzle as the system of record
Architectural Decision Record (ADR) **315**

## Description

Keep all service state (proof records, institutions, users, identity history, job state and the queue) in one PostgreSQL database, accessed through Drizzle ORM.

## Status

Accepted

## Context / Requirement Reference

The service holds millions of small proof records (1–3 KB each) and must:

- find every record for a file by its SHA-256 hash, quickly, for the public verifier;
- keep the exact signed JSON of each record, because the stored bytes must equal the signed bytes;
- track multi-step bulk jobs (import, sign, stamp, upgrade) so they survive restarts;
- hold each institution's DID log and wrapped update keys.

Validity never depends on the database: a record verifies from the file, the record, the institution's DID and Bitcoin alone. The database matters for discovery and for keeping the service's own copies safe.

## Decision

- **PostgreSQL 18** (`postgres:18-alpine` in Compose) is the only database.
- **Drizzle ORM** defines the schema in TypeScript (`src/lib/db/schema.ts`) and is used with the `pg` driver.
- **`gprs.data` [superceded by oapr.data] holds the whole record as JSON text and is the source of truth.** Status, file hash, filename, collection and Merkle root are denormalised into indexed columns. `file_hash` is indexed but **not unique**, because several institutions may anchor the same file.
- **The job queue lives in the same database**.
- **A JSON file per record** is also written to a directory as a derived copy. It is not durable in production; PostgreSQL and its backups are the only durable store.
- **Large-table tuning** (lz4 compression on `gprs.data`, autovacuum settings for million-row jobs) is applied by an idempotent operations script, because Drizzle does not manage storage parameters.

## Rationale

- **The workload is relational and transactional.** Bulk signing must write a signature and its key fields in one transaction and refuse a record whose leaf is not the one signed. Job claiming needs row locks and advisory locks.
- **A hash lookup is an ordinary B-tree query.** The design estimate is under 1 ms at 100 million records on one server; this has not yet been measured.
- **One database means one backup, one restore and one thing to secure.** Putting the queue in it as well avoided a new service
- **Drizzle keeps the schema in TypeScript**, next to the code that uses it, in the one language of the service (ADR-305).
- PostgreSQL is open source and widely hosted. No comparison with other databases is recorded for the portal. For GAMI Local, a measured comparison with SQLite kept PostgreSQL (ADR-390).

## Assumptions

- One PostgreSQL server meets lookup latency and write throughput at target scale.
- Nightly VPS backups include Postgress, and point-in-time recovery where configured, are restorable. 

## Alternatives Considered

- **Storing records only as files** (the file store). Kept as a derived copy, not as the record of truth.
- **A separate queue store** such as Redis. Rejected for the queue.
- **SQLite.** Measured for GAMI Local, not for the portal.