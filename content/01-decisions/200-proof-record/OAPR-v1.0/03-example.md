---
version: 1.0
modified: 2026-12-15
---
# OAPR v1 example record

The approved example of an Open Archival Proof Record ([ADR-120](../ADR-120-OAPR.md)): one record for one archival image, signed and timestamped as part of a batch.

| | |
|---|---|
| Download | [OAPR-v1-example1.json](./OAPR-v1-example1.json) |
| Valid against | [OAPR v1 JSON Schema](./01-schema.md) |

The institution, the file and the time-stamping authority are invented, and the Bitcoin proof is pending. The record is otherwise internally consistent: its document digest, both Merkle paths and its Ed25519 signature recompute, and its RFC 3161 token verifies against the certificate it carries.

![Example record as a graph](../assets/opr-v2.0.2/fig-04-record-graph.svg)

*Figure 1.* The parts of a record. The custodian, file, events and proof are signed. The timestamps are added afterwards.

## The file

| Part | In the example |
|------|----------------|
| Hash | SHA-256 in `oapr:fileHash`, repeated in `premis:fixity` beside a SHA3-256 value |
| Format | `image/png`, linked to its PRONOM entry |
| Identifiers | An Archivematica file UUID, a reference code and an ARK, all from the source system |
| Collection | The series *Registry office files, 1942-1945* |
| Source | The Archivematica package the record was made from, with that source's own SHA-256 |

## Custody history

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

## Description blocks

| Block | Treatment |
|-------|-----------|
| Dublin Core description from the public catalogue | Public |
| ISAD(G) fields from the archival management system | Public |
| Restricted index of named persons | Encrypted for two recipients, the archive and a successor |
| Donor correspondence | Withheld: only a commitment is recorded |

![The three treatments of a metadata block: public, encrypted and withheld.](../assets/opr-v2.0.2/fig-09-three-treatments.svg)

*Figure 2.* The three treatments of a description block.

## Timestamps

Both timestamps cover the same value, the Merkle root in `oapr:commitment`.

| Type | Status | Trust basis | Relies on |
|------|--------|-------------|-----------|
| OpenTimestamps | Pending | Public blockchain | Bitcoin |
| RFC 3161 | Complete, 15 December 2026, 23:58:19 UTC | Trusted third party | X.509 certificates |

The RFC 3161 token comes from a stand-in authority that does not claim to be qualified. [ADR-030](../../000-anchoring/ADR-030-eidas-rfc-3161-time-anchor.md) requires an eIDAS-qualified authority for real records, which would give the trust basis `oapr:QualifiedTrustService`.

## The record

```json file=OAPR-v1-example1.json
```
