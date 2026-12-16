---
version: 1.7
modified: 2026-12-16
---
# OAPR v1 sample records

Two sample records in the Open Archival Proof Record format ([ADR-120](../ADR-120-OAPR.md)), one minimal and one full. Both are about the same file, so the second shows what the optional parts add to the first.

| Record | What it shows | Download |
|--------|---------------|----------|
| [Minimal record](#minimal-record) | A signed and timestamped record with almost nothing optional | [oapr-v1-sample-1-minimal.json](./oapr-v1-sample-1-minimal.json) |
| [Full record](#full-record) | The same file with its custody history, description and source, signed and timestamped in a batch | [oapr-v1-sample-1-full.json](./oapr-v1-sample-1-full.json) |

**What is real and what is not.** The institution, the file and the people are invented. The Bitcoin proofs are synthetic, and each says so inside its own data, so they will not match a real Bitcoin block. The RFC 3161 tokens are real: a time-stamping authority issued them for these two records on 16 December 2026.

**What was checked.** Both records are valid against the current [OAPR v1 JSON Schema](./01-schema.md). The document digest, the institution's signature and, in the full record, both Merkle paths recompute. Every timestamp covers the right value, and each RFC 3161 token verifies against the certificates in its record.

## Minimal record

The format at its simplest: a custodian states that it holds a file with this hash, signs the statement, and has it timestamped.

| Part | In the record |
|------|---------------|
| Custodian | The institution's DID, in `prov:wasAttributedTo` |
| File | Its SHA-256 hash, in `oapr:fileHash` and again in `premis:fixity` |
| Signature | The institution's signature, in `sec:proof` |
| What is timestamped | The SHA-256 digest of the signed record, in `oapr:commitment` |
| Timestamps | One Bitcoin proof and one RFC 3161 token, in `oapr:timestamp` |

It was signed and timestamped on its own, so it has no Merkle paths. It proves as much about the file's hash as the full record does. It does not say what the file is, where it came from or what has happened to it.

<details class="raw-json">
<summary>Show the raw JSON</summary>

```json file=oapr-v1-sample-1-minimal.json
```

</details>

For more user-friendly review, use the version below.

Hover over a line to see where the property comes from and how it is used. 

Scroll inside the frame, or [open this annotated record in a full window.](./assets/oapr-v1-sample1-minimal.svg).

<div class="record-view" role="region" aria-label="The minimal record, annotated" tabindex="0">
<object type="image/svg+xml" data="./assets/oapr-v1-sample1-minimal.svg" aria-label="The minimal record, annotated"><a href="./assets/oapr-v1-sample1-minimal.svg">The minimal record, annotated</a></object>
</div>

*Figure 1.* The minimal record, annotated. Colours show the vocabulary each property comes from.



## Full record

The same file, now described: a scanned prisoner registration card, front side. This record adds the file's name, format and identifiers, its custody history and its description. It belongs to a batch of records signed with one touch and timestamped together, so it also has Merkle paths.

<details class="raw-json">
<summary>Show the raw JSON</summary>

```json file=oapr-v1-sample-1-full.json
```

</details>

For more user-friendly review, use the version below.

Hover over a line to see where the property comes from and how it is used. 

Scroll inside the frame, or [open this annotated record in a full window.](./assets/oapr-v1-sample1-full.svg).


<div class="record-view" role="region" aria-label="The full record, annotated" tabindex="0">
<object type="image/svg+xml" data="./assets/oapr-v1-sample1-full.svg" aria-label="The full record, annotated"><a href="./assets/oapr-v1-sample1-full.svg">The full record, annotated</a></object>
</div>

*Figure 2.* The full record, annotated. Colours show the vocabulary each property comes from.


### How the parts fit together

![The full record as a graph](./assets/fig-04-record-graph.svg)

*Figure 3.* The parts of a record. The custodian, file, events and proof are signed. The timestamps are added afterwards.

### The file

| Part | In the record |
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

*Figure 4.* The three treatments of a description block.

## Timestamps

Each record has two timestamps, one of each type. Both cover the same value: the document digest in the minimal record, and the batch's Merkle root in the full record.

| Record | Type | Trust basis | Attested time (UTC) |
|--------|------|-------------|---------------------|
| Minimal | OpenTimestamps (synthetic) | Public blockchain | 16 December 2026, 02:15:02 |
| Minimal | RFC 3161 | Qualified trust service | 16 December 2026, 06:17:31 |
| Full | OpenTimestamps (synthetic) | Public blockchain | 16 December 2026, 02:15:02 |
| Full | RFC 3161 | Qualified trust service | 16 December 2026, 16:09:26 |

All four entries are complete, so each states the time it attests, as the [schema](./01-schema.md#members-of-a-timestamp) requires. The RFC 3161 entries also hold their certificates, references to revocation lists, and a trusted-list snapshot. These are optional, but a verifier needs such evidence to check a token years later.

`oapr:qualifiedClaim` records that the token claims to come from a qualified service, as [ADR-030](../../000-anchoring/ADR-030-eidas-rfc-3161-time-anchor.md) requires. It is a claim: a verifier checks it against the EU trusted lists.
