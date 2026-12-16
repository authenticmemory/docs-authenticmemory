---
version: 1.1
modified: 2026-12-15
---
# OAPR v1 JSON Schema

The approved JSON Schema for the Open Archival Proof Record ([ADR-120](../ADR-120-OAPR.md)). It states what a valid record looks like: which members are required, which are allowed, and what form each value takes.

| | |
|---|---|
| Download | [OAPR-v1-schema.json](./OAPR-v1-schema.json) |
| Address (`$id`) | `https://authenticmemory.org/schema/oapr/v1/oapr.json` |
| Dialect | JSON Schema 2020-12 |
| Licence | Apache-2.0 |

## Document types

The `@type` of a document selects the rules that apply to it.

| `@type` | Document | Required members |
|---------|----------|------------------|
| `oapr:ProofRecord` | A proof record about one file | `@context`, `@id`, `@type`, `prov:wasAttributedTo`, `oapr:subject`, `sec:proof` |
| `oapr:AnchorSet` | Timestamps over one value, such as the Merkle root of a batch | `@context`, `@id`, `@type`, `oapr:anchoredValue`, `oapr:timestamp` |
| `oapr:Disclosure` | Withheld content of one record, revealed to a chosen reader | `@context`, `@id`, `@type`, `oapr:discloses`, `oapr:contentCommitment`, and the members for its method |

## Members of a proof record

| Member | Content | Required |
|--------|---------|----------|
| `@context` | `https://authenticmemory.org/ns/oapr/v1/oapr.jsonld` | Yes |
| `@id` | The record's identifier, a `urn:uuid:` | Yes |
| `@type` | `oapr:ProofRecord` | Yes |
| `prov:wasAttributedTo` | The custodian's DID | Yes |
| `prov:wasRevisionOf` | The `@id` of the record this one replaces | No |
| `oapr:subject` | The file. `oapr:fileHash` and `premis:fixity` are required; name, size, format, identifiers, collection, source, events and description blocks are optional. | Yes |
| `sec:proof` | The institution's signature | Yes |
| `oapr:commitment` | The document digest and, for a batch, its Merkle path: what is timestamped | When there are timestamps |
| `oapr:timestamp` | One or more timestamps | No |

## Members of a disclosure

A disclosure names the record in `oapr:discloses` and repeats the commitment of the withheld block in `oapr:contentCommitment`. The commitment method decides what else it holds:

| Method | What is revealed | Members |
|--------|------------------|---------|
| `hmac-sha256` | The whole block | `oapr:salt` and `oapr:content` |
| `merkle-hmac-sha256` | One or more values from the block | `oapr:disclosedMember`: for each value, `oapr:memberName`, `oapr:content`, `oapr:salt` and `oapr:merklePath` |

It carries no signature. Its authority comes from the commitment in the signed record. [Samples 3 and 4](./03-example.md) show both methods.

## Rules the schema enforces

- **Closed objects.** An unknown or misspelt member is an error. Only the institution's own metadata (`oapr:content` and `oapr:declaredMetadata`) is free-form.
- **A SHA-256 fixity entry.** `premis:fixity` must contain at least one, beside any other algorithms.
- **Real dates.** Dates are checked by pattern, so a date such as 30 February is rejected even by validators that ignore `format`.
- **Size as text.** `premis:size` is a string of digits, so number formatting can never change the signed bytes.
- **Merkle trees whole or not at all.** Algorithm, root and path appear together.
- **Dated events.** Each event has an identifier, a Library of Congress event type, an outcome, and a date or a date and time.
- **One treatment per description block.** A block is public (`oapr:content`), encrypted (`oapr:contentCommitment` with `oapr:contentEncrypted`) or withheld (`oapr:contentCommitment` only).
- **Two timestamp types.** `oapr:OpenTimestampsProof` and `oapr:Rfc3161TimeStampToken`. A complete RFC 3161 entry must hold its token and the time it attests.
- **One method per disclosure.** A disclosure holds the members for its own method and no others. Each salt is exactly 32 bytes, and content committed as `bytes` must be text.

## What a verifier must check as well

JSON Schema cannot compare values. A verifier also checks that:

1. `oapr:fileHash` equals the SHA-256 value in `premis:fixity`;
2. the signature, both Merkle paths and the document digest recompute;
3. every timestamp covers the anchored value;
4. every `@id` is used for one thing only;
5. the `aad` of encrypted content decodes to the record's `@id`.

For a disclosure, a verifier checks that:

1. the record named in `oapr:discloses` itself verifies;
2. the commitment equals that of a description block in the record;
3. the revealed content recomputes to the commitment.

For the third check, a whole block is the HMAC-SHA-256 of its content, with the salt as the key. A single value is the HMAC-SHA-256 of `[name, value]` in canonical JSON (RFC 8785), followed up the Merkle path with SHA-256(`0x01` || left || right). The `0x01` byte is used in these trees only, not in the signing and timestamping trees.

The schema does not require both a Bitcoin and an RFC 3161 timestamp. A record with one timestamp, or none yet, is still valid, so whether a record is fully anchored is also for the verifier to report.

## The schema

```json file=OAPR-v1-schema.json
```
