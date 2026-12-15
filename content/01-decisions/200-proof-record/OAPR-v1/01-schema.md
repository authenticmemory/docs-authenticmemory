---
version: 0.1
modified: 2026-12-14
---
# OAPR v1 JSON Schema

[OAPR-v1-schema.json](./OAPR-v1-schema.json) states what a valid record looks like: which members are required, which are allowed, and what each value must look like. It is written in JSON Schema 2020-12 and describes the short-key form, the form that is signed and stored. The decision to use it is [ADR-399](../../300-tech-stack/ADR-399-json-schema-linked-data.md).

| | |
|---|---|
| Schema address (`$id`) | `https://authenticmemory.org/schema/v2/record.schema.json` |
| Title | Open Proof Record, version 2.0.2 working draft (accepts version 1) |
| Dialect | JSON Schema 2020-12 |

## Four document types

One schema covers four kinds of document. It chooses a branch from the document's `type`, then its `schema`:

| `type` | `schema` | Branch | Document |
|--------|----------|--------|----------|
| `gami-anchor-set` | none | `anchorSet` | Extra anchors for a batch issued under GPR v1, naming the batch's `anchored_value` |
| `opr-withdrawal` | `v2` | `withdrawal` | A withdrawal notice |
| any other | `v1` | `recordV1` | A GPR v1 record, unchanged |
| any other | anything else | `recordV2` | An OAPR v1 record |

Because GPR v1 records have their own branch, a reader can validate old and new records with one schema. The real GPR v1 sample and both OAPR examples validate against it.

## Rules the schema enforces

- **Closed objects.** Every object lists its allowed members (`additionalProperties: false`). A misspelt or unknown member is an error.
- **Value patterns.** Digests, hashes, signatures and dates are checked by pattern, not by `format`, which validators do not enforce by default:

  | Definition | Pattern |
  |------------|---------|
  | `hex32` | 64 lower-case hexadecimal digits |
  | `sha256Prefixed` | `sha256:` and 64 hexadecimal digits |
  | `base64` | Standard or URL-safe base64 |
  | `dateTime` | A full date and time with a zone, such as `2026-11-26T22:01:03Z` |
  | `dateOrDateTime` | A year, a month, a date or a full date and time |
  | signature | `ed25519:` and 128 hexadecimal digits |
  | `key_id`, `custodian` | Starts with `did:` |
  | `id` | Starts with `urn:uuid:` |

- **Sizes as text.** `size_bytes` is a string of digits, so that JCS never meets a number it might format differently.
- **Merkle trees whole or not at all.** A `commitment` with a `merkle_root` must have a `merkle_path`, and the reverse (`dependentRequired`).
- **Controlled values.** Event types, event outcomes, checksum algorithms, anchor status, message-imprint algorithms, revocation types and withdrawal reasons are enumerations.
- **Rules by anchor type.** Every anchor needs `type`, `trust_basis`, `relies_on`, `status` and `submitted_at`. An `OpenTimestamps` entry also needs `ots_data` and must rely on `bitcoin`. An `RFC3161` entry needs `message_imprint`, `token` and `tsa`, must be `complete`, and must not rely on `bitcoin`. An entry of any other type is accepted on the common rules alone, so that later anchor types do not break older validators.
- **Rules by event type.** A `message_digest_calculation` event must record the digest it computed. A `fixity_check` event must record its checksum and its outcome.
- **One treatment per description block.** A block is public (`content` or `content_text`), encrypted, or withheld. An encrypted block has `content_encrypted` and must also have `content_commitment`; a withheld block has the commitment only.

## The OAPR v1 record

Required members: `@context` (`https://authenticmemory.org/schema/v2`), `type`, `schema` (`v2`), `id`, `custodian`, `subject` and `proof`. `anchoring` and `parent` are optional.

| Member | Required inside it | Optional inside it |
|--------|--------------------|--------------------|
| `subject` | `file_hash`, `identifiers` (at least one) | `filename`, `metadata`, `size_bytes`, `format`, `format_detail`, `fixity`, `custody`, `descriptions` |
| `subject.custody` | — | `collection`, `export`, `events` |
| a custody event | `type`, `identifier`, and either `ended_at` or `ended_on` | `id`, `started_at`, `outcome`, `outcome_note`, `detail`, `checksum`, `source_system`, `executed_by`, `source_record` |
| a description block | `label`, `format`, and exactly one of `content`, `content_text` or `content_commitment` | `conforms_to`, `export`, `content_encrypted` |
| `proof` | `created`, `key_id` | `type` (`AttestationProof`), the signature, WebAuthn and batch fields |
| `anchoring` | `commitment`, `timestamps` (at least one) | — |
| `anchoring.commitment` | `document_hash` | `merkle_root` with `merkle_path` |

## The dual-anchor profile

The definition `dualAnchorProfile` holds the rule for a complete record: at least one complete anchor that relies on Bitcoin, and at least one complete anchor that does not. It is a separate definition, not part of the record branch, so a record with one anchor is still valid. A validator applies it when it needs to know whether a record is complete. The example record meets it.

## What the schema cannot check

| Rule | Checked by |
|------|------------|
| One `fixity` entry has the algorithm and digest of `file_hash` | The validator's consistency stage |
| An event's `id` matches its identifier | The validator's consistency stage |
| An RFC 3161 token's message imprint equals the anchored value | The validator's consistency stage, then the verifier |
| The signature, Merkle paths and anchors are genuine | The verifier, not the validator |

## Known gaps

- **It still names the draft.** Its title, its address and the type strings it accepts (`gami-proof`, `opr-withdrawal`, `gami-anchor-set`) belong to the 2.0.2 draft. They follow the record's final name.
- **Later samples do not match it.** Sample records written after this draft drop the `type` and `schema` values the schema uses to choose a branch, so it rejects them. The schema and the samples must be brought back into line before any record is signed in this format.
- **It is not yet published.** Its address returned 404 on 14 December 2026. Validators must carry their own copy and never fetch it.
