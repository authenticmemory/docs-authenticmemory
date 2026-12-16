---
version: 1.4
modified: 2026-12-15
---
# OAPR v1 sample records

Two sample records in the Open Archival Proof Record format ([ADR-120](../ADR-120-OAPR.md)): one full, one minimal. Both are about the same file. The [schema page](./01-schema.md) has examples of anchor sets and disclosures.

| Sample | Type | What it shows |
|--------|------|---------------|
| [1. Archival image](#sample-1%3A-archival-image) | `oapr:ProofRecord` | A full record, signed and timestamped in a batch |
| [2. Minimal record](#sample-2%3A-minimal-record) | `oapr:ProofRecord` | A record with almost no optional members |

**What is real and what is not.** The institutions, files and people are invented. The Bitcoin proofs are synthetic, and each says so inside its own data, so they will not match a real Bitcoin block. The RFC 3161 tokens name two qualified authorities, Sectigo and DigiCert, and their signatures verify against the certificates they carry.

**What was checked.** In both samples, the document digest and the institution's signature recompute, and so do the Merkle paths in sample 1. Every timestamp covers the right value. Both samples are valid against the [OAPR v1 JSON Schema](./01-schema.md).

## Sample 1: archival image

One scanned registration card, from a batch of records signed with one touch and timestamped together.

Download: [OAPR-v1-sample1.json](./OAPR-v1-sample1.json)

![Example record as a graph](./assets/fig-04-record-graph.svg)

*Figure 1.* The parts of a record. The custodian, file, events and proof are signed. The timestamps are added afterwards.

### The file

| Part | In the example |
|------|----------------|
| Hash | SHA-256 in `oapr:fileHash`, repeated in `premis:fixity` beside a SHA3-256 value |
| Format | `image/png`, linked to its PRONOM entry |
| Identifiers | An Archivematica file UUID, a reference code and an ARK, all from the source system |
| Collection | The series *Registry office files, 1942-1945* |
| Source | The Archivematica package the record was made from, with that source's own SHA-256 |

### Custody history

Seven events, written under `@reverse` and `prov:used` because each event used the file:

| Date | Event | Event identifier |
|------|-------|------------------|
| 20 May 2014 | Accession | Generated on import |
| 20 May 2014 | Ingestion | From the source system |
| 20 May 2014 | Message digest calculation (MD5) | From the source system |
| 3 September 2021 | Message digest calculation (SHA-256 added) | From the source system |
| 3 September 2021 | Fixity check | From the source system |
| 11 March 2024 | Fixity check | From the source system |
| 24 November 2026 | Fixity check | From the source system |

### Description blocks

| Block | Treatment |
|-------|-----------|
| Dublin Core description from the public catalogue | Public |
| ISAD(G) fields from the archival management system | Public |
| Restricted index of named persons | Encrypted for two recipients, the archive and a successor |
| Donor correspondence | Withheld: only a commitment is recorded |

![The three treatments of a metadata block: public, encrypted and withheld.](./assets/fig-09-three-treatments.svg)

*Figure 2.* The three treatments of a description block.

### Timestamps

All three cover the same value, the Merkle root in `oapr:commitment`.

| Type | Authority | Trust basis | Attested time (UTC) |
|------|-----------|-------------|---------------------|
| OpenTimestamps | Bitcoin (synthetic) | Public blockchain | 16 December 2026, 02:15:02 |
| RFC 3161 | Sectigo (Europe) SL, Spain | Qualified trust service | 16 December 2026, 01:51:39 |
| RFC 3161 | DigiCert Europe Netherlands B.V. | Qualified trust service | 16 December 2026, 01:51:40 |

[ADR-030](../../000-anchoring/ADR-030-eidas-rfc-3161-time-anchor.md) requires one RFC 3161 token from a qualified authority. This sample carries two, which the format allows. `oapr:qualifiedClaim` records what the authority claims; a verifier checks it against the EU trusted lists.

### The record

```json file=OAPR-v1-sample1.json
```

## Sample 2: minimal record

A record for the same file as sample 1, with almost nothing optional. It has the custodian, the file's hash and the signature, with one Bitcoin proof and one RFC 3161 token.

Download: [OAPR-v1-sample2-minimal.json](./OAPR-v1-sample2-minimal.json)

It leaves out the file name, identifiers, custody history and description, and gives only the authority's name for the token. The proof is as strong as in sample 1, but the record says nothing about what the file is.

```json file=OAPR-v1-sample2-minimal.json
```
