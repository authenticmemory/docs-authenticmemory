---
version: 0.1
modified: 2026-12-14
---
# Presigned uploads to object storage for bulk imports
Architectural Decision Record (ADR) **325**

## Description

Send bulk-import manifests (CSV or XLSX) from the officer's browser directly to a private, S3-compatible Hetzner Object Storage bucket through a short-lived presigned URL, and have the worker read them from there.

## Status

Accepted

## Context / Requirement Reference

A manifest of a million files is about 120 MB of CSV. Sent through the application, such a file runs into three limits that grow with its size and that Authentic Memory does not control: Cloudflare's request-body limit, the reverse proxy's timeout and the web container's memory. Officers may also be on slow links: a test from India to the Falkenstein data centre measured 7 to 21 Mbit/s, and four parallel uploads were no faster than one.

Only manifests are uploaded. Collection files themselves never leave the institution.

## Decision

- **Direct upload.** When a bucket is configured, no route receives the file's bytes. The browser `PUT`s to a presigned URL that is valid for 15 minutes and for one object key, which the server chooses (`bulk-imports/<institution>/<job>.<ext>`).
- **Same authorisation as before.** Only a signing officer or above, scoped to their institution, with a Primary key and domain in place, can obtain a URL.
- **Size control.** The declared length is a signed header. After upload the server checks the stored object's size and refuses, deleting it, if it exceeds the cap (default 1 GB, at most 5 GB) or differs from the declared size.
- **Compression.** The browser gzips CSV before upload where `CompressionStream` is available (a million-row CSV shrinks from 121.6 MB to 43.6 MB). The size limit applies to the decompressed file.
- **Integrity.** The worker streams the object, hashes it on first read and checks every resume against that hash and the recorded ETag. A file changed after confirmation fails instead of being imported.
- **Private bucket.** No public read. CORS allows `PUT` and `HEAD` only from the named portal origins.
- **Lifecycle.** Objects are deleted when their import completes, is deleted, cancelled or abandoned. An hourly sweep handles leftovers, because Hetzner Object Storage cannot expire objects itself.
- **Fallback.** Without a bucket, imports go through the application up to 20 MB.

## Rationale

- **Upload size stops depending on limits outside Authentic Memory's control** (from requirement R1).
- **A presigned URL is a write capability**, so its scope, lifetime and size are bounded and checked after the fact.
- **Compression helps because the bottleneck is the officer's connection,** not the server.
- **Hetzner Object Storage** sits in the same location as the server and speaks the S3 API, so the standard AWS SDK client works.

## Assumptions

- The S3 API, accessed through `@aws-sdk/client-s3`, stays compatible with Hetzner's implementation.
- Officers' browsers allow cross-origin `PUT` to the bucket origin; the portal's CSP `connect-src` names it.

## Alternatives Considered

- **Upload through the application.** Kept only as the fallback up to 20 MB.
- **Multipart or resumable uploads.** Refused for this phase; the plan records the reversal condition.