---
version: 1.0
modified: 2026-12-15
---
# GAMI Proof Record (GPR) v1
Architectural Decision Record (ADR) **100**

## Description

Issue the GAMI Proof Record (GPR) v1 as the first Authentic Memory proof record: one JSON file about one digital file, signed by the institution that holds it and anchored in the Bitcoin blockchain.

The project briefly used the name Global Authentic Memory Initiative (GAMI), so the record became the GAMI Proof Record. Its type string, `gami-proof`, keeps that name.

## Status

**Superseded by [ADR-120](./ADR-120-OAPR.md)**, the Open Archival Proof Record (OAPR) v1. GPR v1 has room for only one timestamp, does not name the custodian, and was never held to a published definition of its own format. The reasons are set out under [Why ADR-120 supersedes this decision](#why-adr-120-supersedes-this-decision).

The service writes GPR v1 until the OAPR writer is built. Records already issued stay valid and verifiable. This page is kept as their historical record.

## Context / Requirement Reference

An archival institution needs to show three things to anyone who later holds one of its files:

| Question | How the record answers it |
|----------|---------------------------|
| Are these exactly the bytes the institution described? | The file's SHA-256 hash, which anyone can recompute ([ADR-100, SHA-256](../100-cryptography/ADR-100-sha256-file-fingerprint.md)) |
| Who vouched for them? | An Ed25519 signature made by the institution's hardware key ([ADR-110](../100-cryptography/ADR-110-ed25519-institutional-signatures.md)), named by a DID on the institution's domain ([ADR-130](../100-cryptography/ADR-130-did-web-institutional-identity.md)) |
| By when did the record exist? | An OpenTimestamps proof ([ADR-020](../000-anchoring/ADR-020-opentimestamps-time-anchor.md)), anchored in the Bitcoin blockchain ([ADR-010](../000-anchoring/ADR-010-bitcoin-blockchain-time-anchor.md)) |

The record therefore has to:

- be made without the file ever leaving the institution;
- be verifiable by anyone, without Authentic Memory;
- let one approval by a signing officer cover thousands of files.

## Decision

Issue one JSON record per file.

- **Subject.** The file's SHA-256 hash, its name and a flat map of public metadata.
- **Proof.** The institution's signature with its WebAuthn data, and one OpenTimestamps proof.
- **Canonical bytes.** Records are serialised with the JSON Canonicalization Scheme (JCS, RFC 8785) before they are hashed.
- **Sign, then stamp.** The timestamp covers the record together with its signature.
- **Batches.** One signature and one timestamp each cover the Merkle root of a batch. Every record carries its own path to both roots.
- **Corrections.** A signed record is never changed. A new record names the old one in `parent`, and the newest record in the chain is the current one.

## Rationale

- **The file stays private.** Its hash is computed in the browser or by the hashing tool, and only the hash reaches the service.
- **Verification does not depend on Authentic Memory.** The file, the record, the institution's DID document and the Bitcoin blockchain are enough.
- **Every implementation gets the same bytes.** RFC 8785 fixes one serialisation, so independent verifiers compute the same hashes.
- **The timestamp dates the signature.** The stamped form includes the signature, and adding the stamp changes nothing that was signed.
- **Effort does not grow with volume.** One touch of the hardware key and one calendar request serve a whole batch.

## Assumptions

- One time anchor is enough.
- A flat map of public text values can hold the metadata an institution wants to attach.
- The published linked-data context and the code that writes the records stay in step.
- Institutions keep control of the domain that publishes their keys.

The first three did not hold, and led to [ADR-120](./ADR-120-OAPR.md).

## Alternatives Considered

- **A W3C Verifiable Credential as the primary format.** Not adopted.
- **Signing each record separately.** Supported for single records, but unworkable for large batches ([ADR-120, WebAuthn signing](../100-cryptography/ADR-120-hardware-key-webauthn-signing.md)).

No other alternatives are on record.

## The record as the system outputs it

In outline, a finished record has this shape:

```json
{
  "@context": "https://authenticmemory.org/schema/v1",
  "type": "gami-proof",
  "schema": "v1",
  "id": "urn:uuid:…",
  "subject": {
    "file_hash": "sha256:…",
    "filename": "…",
    "metadata": { "…": "…" }
  },
  "proof": {
    "created": "…", "key_id": "did:…", "public_key_hex": "…",
    "signature": "ed25519:…",
    "authenticator_data": "…", "client_data_json": "…",
    "batch_id": "…", "merkle_root": "…", "merkle_path": [ … ],
    "timestamp": {
      "type": "OpenTimestamps",
      "document_hash": "sha256:…",
      "submitted_at": "…", "upgraded": true,
      "calendar": "https://…", "ots_data": "…",
      "merkle_root": "…", "merkle_path": [ … ]
    }
  },
  "parent": null
}
```

### A fully populated record

This is a real record from the service, [GPR-v1-sample.json](GPR-draft-v0.1/GPR-v1-sample.json). It was signed with a hardware key as part of a batch, stamped in a batch, and confirmed in Bitcoin.

```json file=GPR-draft-v0.1/GPR-v1-sample.json
```

### Members

| Member | Content | Present |
|--------|---------|---------|
| `@context` | `https://authenticmemory.org/schema/v1` | Always |
| `type` | `gami-proof` | Always |
| `schema` | `v1` | Always |
| `id` | `urn:uuid:` and a version 4 UUID | Always |
| `subject.file_hash` | `sha256:` and the 64 hexadecimal digits of the file's SHA-256 hash | Always |
| `subject.filename` | The file's name | When supplied |
| `subject.metadata` | A flat map of text values, such as a collection name or a source-system identifier. Public. | When supplied and not empty |
| `proof.created` | When the record was built, in UTC to the second | Always |
| `proof.key_id` | The DID URL of the key that signed, such as `did:web:archive.example.org#key-1` | Always |
| `proof.public_key_hex` | The Ed25519 public key, 64 hexadecimal digits | Once signed |
| `proof.signature` | `ed25519:` and the 128 hexadecimal digits of the signature | Once signed |
| `proof.authenticator_data`, `proof.client_data_json` | The WebAuthn data the hardware key signed over, in base64 | Once signed |
| `proof.batch_id`, `proof.merkle_root`, `proof.merkle_path` | The signing batch, the root the key signed, and this record's path to it | Batch-signed records |
| `proof.timestamp` | The OpenTimestamps proof (below) | Once stamped |
| `parent` | The `id` of the record this one replaces, or `null` | Always |

`key_id` and `public_key_hex` are first written when the record is built and are set again at signing to the key that actually signed. Both are inside what is signed.

#### The timestamp

| Member | Content | Present |
|--------|---------|---------|
| `type` | `OpenTimestamps` | Always |
| `document_hash` | `sha256:` and the SHA-256 hash of the record's timestamp form (below) | Always |
| `submitted_at` | When the hash was sent to the calendars | Always |
| `upgraded` | `false` while the proof is pending; `true` once it carries the Bitcoin attestation | Always |
| `calendar` | The calendar server that answered | When a calendar answered |
| `ots_data` | The OpenTimestamps proof in base64: pending at first, then replaced by the complete proof | When a calendar answered |
| `merkle_root`, `merkle_path` | The root sent to the calendars and this record's path to it | Batch-stamped records |

## How gami-app assembles the record

No single function writes a GPR. `gami-app` builds the JSON object once, and three later steps fill in `proof`. The top-level members and `subject` never change after the first step.

| Step | What happens | Code | Writes | Status |
|------|--------------|------|--------|--------|
| 1. Build | A record is created around the file's hash, with a new `urn:uuid` identifier. | `buildGpr()` in `lib/gpr-builder.ts` | `@context`, `type`, `schema`, `id`, `subject`, `parent`, `proof.created`, `proof.key_id` | unsigned |
| 2. Sign | A signing officer touches the institution's hardware key. The server rebuilds the Merkle tree and checks that the key signed its root. | `api/gprs/batch-sign/route.ts`, or `[id]/yubikey-sign` for one record | The signature, WebAuthn and batch fields. Sets `key_id` and `public_key_hex` to the key that signed. | signed |
| 3. Stamp | The signed records are hashed and the root of their tree is sent to the OpenTimestamps calendars. | `stampGprs()` in `lib/ots/batch.ts` | `proof.timestamp`, with a pending proof | stamped |
| 4. Confirm | Once a Bitcoin block includes the root, the pending proof is replaced. This is retried every hour. | `upgradeGprs()` in `lib/ots/batch.ts` | `ots_data`, and `upgraded: true` | upgraded |

Paths are under `gami-webapp/src/`, as of 19 November 2026.

- **Bulk imports take a second path.** Large imports build their records with the same `buildGpr()`, but are signed and stamped in chunks by the code in `lib/bulk-sign/` and `lib/bulk-stamp/`. It writes the same fields.
- **The database is the source of truth.** Each record is held as JSON text in PostgreSQL. Outside the bulk path, a copy is also written to disk after each step as `{filename}_{first 12 digits of the hash}.gpr.json`.
- **A download adds nothing.** A single download or ZIP bundle contains the stored record only. The ZIP refuses records that are not yet stamped.
- **A failed stamp loses nothing.** If the calendars cannot be reached, the records stay signed and are stamped later.

### What is signed and what is stamped

Two forms of the record are hashed. Both are serialised with the JSON Canonicalization Scheme (JCS, RFC 8785), so any implementation produces the same bytes.

| Form | The record without… | Used for |
|------|---------------------|----------|
| Signed form | `proof.signature`, `authenticator_data`, `client_data_json`, `batch_id`, `merkle_root`, `merkle_path` and `timestamp` | Its SHA-256 hash is the record's leaf in the signing tree |
| Timestamp form | `proof.timestamp` only | Its SHA-256 hash is `document_hash`, the record's leaf in the stamping tree |

The timestamp form contains the signature. The stamp therefore dates the signed record, and adding the stamp changes nothing that was signed.

#### Two trees per batch

Records are signed and stamped in batches, so that one touch of the hardware key and one calendar request serve thousands of records.

![The two trees of a batch. The hardware key signs the root of the first; the anchors date the root of the second.](assets/opr-v2.0.2/fig-01-two-trees.svg)

*Figure 1.* The two trees of a batch. The hardware key signs the root of the first; the stamp dates the root of the second.

| Tree | Leaves | Root |
|------|--------|------|
| Signing tree | The SHA-256 hashes of each record's signed form | `proof.merkle_root`. It is the WebAuthn challenge the hardware key signs. |
| Stamping tree | Each record's `document_hash` | `proof.timestamp.merkle_root`. It is the value sent to the calendars and anchored in Bitcoin. |

Each step of a path gives a sibling `hash` and its `position`, `left` or `right`. The parent is the SHA-256 hash of the left and right child bytes joined in that order. A record signed or stamped on its own has no path: its leaf is the root.

### How a record is verified

Anyone holding the file and its record can check it without Authentic Memory.

1. **The file.** Hash the file with SHA-256 and compare the result with `subject.file_hash`.
2. **The signing path.** Hash the signed form and fold it along `proof.merkle_path`. The result must equal `proof.merkle_root`.
3. **The signature.** Decode `client_data_json`: its `type` is `webauthn.get` and its `challenge` is `proof.merkle_root` in base64url. Check the Ed25519 `signature` with `public_key_hex` over `authenticator_data` followed by the SHA-256 hash of `client_data_json`, as WebAuthn specifies.
4. **The key.** Resolve `key_id` and confirm that the institution's DID document lists `public_key_hex` for that key.
5. **The stamping path.** Hash the timestamp form and compare it with `document_hash`. Fold it along the timestamp's `merkle_path`; the result must equal its `merkle_root`.
6. **The time.** Check `ots_data` against the Bitcoin blockchain with any OpenTimestamps tool. The block's time is the time by which the record existed.

## The gap between the published format and the record

The format was defined in one place and written in another. The document at `https://authenticmemory.org/schema/v1`, which every record names in `@context`, describes an earlier design. `gami-app` was built to a later one, and the document was never updated.

| | Published at `/schema/v1` | Written by gami-app |
|---|---|---|
| File hash | `hash` | `subject.file_hash` |
| Institution | An `institution` with a `name` | Only `proof.key_id` |
| Metadata | A `public` block and a `private_hash` | One flat map, all public |
| Time anchor | A `timestamps` list with `method`, `status` and `blockHeight` | One `timestamp` with `type`, `upgraded` and `ots_data` |
| Signing evidence | Not defined | The WebAuthn and Merkle fields |

Only 10 of the document's 25 terms match keys the code writes. Read as linked data, a real record keeps 6 of its 76 values and loses the file hash and the whole timestamp.

**Nothing in the system could catch this:**

- **There was no schema to check against.** The document is a JSON-LD context, which gives meaning to names but does not say what a valid record looks like. No JSON Schema was published for GPR v1.
- **gami-app signs what it builds.** The routes that create records check that a file hash is present, but not its form. No step checks the finished record before it is signed.
- **The verifiers do not use the published document.** The portal's verifier checks hashes, signatures and timestamps. The command-line verifier also rejects unknown or malformed fields, but against a list written into its own code.
- **Small differences went unnoticed.** Normal batches write `batch_id` as `urn:uuid:…` and `submitted_at` to the second. Bulk batches write a bare UUID and include milliseconds, as the record above shows.

The gap does not weaken any issued record. Signatures and timestamps are checked over the record's JSON bytes, and the context plays no part in that.

### How OAPR closes the gap

OAPR adds JSON validation to its verifiers, against one published definition:

| Gap in GPR v1 | In OAPR v1 |
|---------------|------------|
| No published schema | An approved [JSON Schema](./OAPR-v1.0/01-schema.md) defines every member, and rejects any it does not know |
| Each verifier applies its own rules, or none | Every verifier validates the record against the same schema as a required step ([ADR-399](../300-tech-stack/ADR-399-json-schema-linked-data.md)) |
| The context does not match the record | The [JSON-LD context](./OAPR-v1.0/02-context.md) was approved together with the schema, and verifiers check the record against it too |
| Two forms of `batch_id` | The schema accepts only `urn:uuid:` |

Verifiers carry their own copies of both documents, so validation works offline. The same check also belongs before signing, because a signed record can no longer be corrected in place. These checks are not built yet.

## Why ADR-120 supersedes this decision

GPR v1 does what it was designed to do. It was replaced because its format could not carry what Authentic Memory needs next, and could not be extended to do so: the format version is inside the signed bytes of every record.

| Limit of GPR v1 | What [ADR-120](./ADR-120-OAPR.md) changes |
|-----------------|-------------------------------------------|
| One timestamp, of one fixed type. The second anchor required by [ADR-030](../000-anchoring/ADR-030-eidas-rfc-3161-time-anchor.md) does not fit. | A list of timestamps, for both Bitcoin and RFC 3161 |
| Nothing says what a timestamp relies on | Each timestamp states its trust basis, so a reader can see whether two are independent |
| The institution is known only through its key | The custodian is named and required |
| Metadata is flat and public | PREMIS fixity, custody history, and description blocks that can be public, encrypted or withheld |
| The published format does not match the record | An approved schema and context, checked by the verifiers |

## Supporting files

| File | Content |
|------|---------|
| [GPR-v1-sample.json](GPR-draft-v0.1/GPR-v1-sample.json) | A real record: batch-signed with a hardware key, batch-stamped and confirmed in Bitcoin. Its signature, both Merkle paths and its document hash verify. |
| [GPRv1-sample2.json](GPR-draft-v0.1/GPRv1-sample2.json) | An annotated record that names the code writing each member. Values are synthetic and will not verify. It contains comments, so it is not plain JSON. |
| [GPR_v1_schema.pdf](GPR-draft-v0.1/GPR_v1_schema.pdf) | The published linked-data context at `https://authenticmemory.org/schema/v1` |
| [GPRv1-proof-record-source-code.pdf](GPR-draft-v0.1/GPRv1-proof-record-source-code.pdf) | A walkthrough of the code that writes each member, as of 17 November 2026 |
