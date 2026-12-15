---
version: 1.0
modified: 2026-12-14
---
# GAMI Proof Record (GPR) v1

*This page describes GPR v1 as it was released, and is kept as a historical record. Its successor is [OAPR v1](./OAPR-v1/index.md).*

The first version of the Authentic Memory proof record is called GPR. The project briefly used the name Global Authentic Memory Initiative (GAMI), so the record became the GAMI Proof Record. Its type string, `gami-proof`, keeps that name.

A GPR is one JSON file about one digital file. An archival institution makes it to show three things to anyone who later holds the file:

| Question | How the record answers it |
|----------|---------------------------|
| Are these exactly the bytes the institution described? | The file's SHA-256 hash, which anyone can recompute |
| Who vouched for them? | An Ed25519 signature made by the institution's hardware key, named by a DID on the institution's domain |
| By when did the record exist? | An OpenTimestamps proof, anchored in the Bitcoin blockchain |

The file itself never leaves the institution. Its hash is computed in the browser or by the hashing tool, and only the hash reaches the service.

## How a record is made

A record is built once and then completed in three steps. Each step adds keys inside `proof`; the top-level members and `subject` never change after the first step.

| Step | What happens | Record status |
|------|--------------|---------------|
| 1. Build | An unsigned record is created around the file's hash, with a fresh `urn:uuid` identifier, the creation time and the institution's key identifier. | unsigned |
| 2. Sign | A signing officer touches the institution's hardware key (a YubiKey). One touch signs a whole batch of records. The signature and the WebAuthn data are added. | signed |
| 3. Stamp | The hash of each signed record is sent to the OpenTimestamps calendars. A pending proof is added. | stamped |
| 4. Confirm | Once a Bitcoin block includes the stamped value, the pending proof is replaced by the complete one. | upgraded |

If the calendars cannot be reached, the records stay signed and are stamped later. A record that is not yet confirmed is not in error; confirmation is retried every hour.

## The record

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

### The timestamp

| Member | Content | Present |
|--------|---------|---------|
| `type` | `OpenTimestamps` | Always |
| `document_hash` | `sha256:` and the SHA-256 hash of the record's timestamp form (below) | Always |
| `submitted_at` | When the hash was sent to the calendars | Always |
| `upgraded` | `false` while the proof is pending; `true` once it carries the Bitcoin attestation | Always |
| `calendar` | The calendar server that answered | When a calendar answered |
| `ots_data` | The OpenTimestamps proof in base64: pending at first, then replaced by the complete proof | When a calendar answered |
| `merkle_root`, `merkle_path` | The root sent to the calendars and this record's path to it | Batch-stamped records |

## What is signed and what is stamped

Two forms of the record are hashed. Both are serialised with the JSON Canonicalization Scheme (JCS, RFC 8785), so any implementation produces the same bytes.

| Form | The record without… | Used for |
|------|---------------------|----------|
| Signed form | `proof.signature`, `authenticator_data`, `client_data_json`, `batch_id`, `merkle_root`, `merkle_path` and `timestamp` | Its SHA-256 hash is the record's leaf in the signing tree |
| Timestamp form | `proof.timestamp` only | Its SHA-256 hash is `document_hash`, the record's leaf in the stamping tree |

The timestamp form contains the signature. The stamp therefore dates the signed record, and adding the stamp changes nothing that was signed.

### Two trees per batch

Records are signed and stamped in batches, so that one touch of the hardware key and one calendar request serve thousands of records.

![The two trees of a batch. The hardware key signs the root of the first; the anchors date the root of the second.](assets/opr-v2.0.2/fig-01-two-trees.svg)

*Figure 1.* The two trees of a batch. The hardware key signs the root of the first; the stamp dates the root of the second.

| Tree | Leaves | Root |
|------|--------|------|
| Signing tree | The SHA-256 hashes of each record's signed form | `proof.merkle_root`. It is the WebAuthn challenge the hardware key signs. |
| Stamping tree | Each record's `document_hash` | `proof.timestamp.merkle_root`. It is the value sent to the calendars and anchored in Bitcoin. |

Each step of a path gives a sibling `hash` and its `position`, `left` or `right`. The parent is the SHA-256 hash of the left and right child bytes joined in that order. A record signed or stamped on its own has no path: its leaf is the root.

## How a record is verified

Anyone holding the file and its record can check it without Authentic Memory.

1. **The file.** Hash the file with SHA-256 and compare the result with `subject.file_hash`.
2. **The signing path.** Hash the signed form and fold it along `proof.merkle_path`. The result must equal `proof.merkle_root`.
3. **The signature.** Decode `client_data_json`: its `type` is `webauthn.get` and its `challenge` is `proof.merkle_root` in base64url. Check the Ed25519 `signature` with `public_key_hex` over `authenticator_data` followed by the SHA-256 hash of `client_data_json`, as WebAuthn specifies.
4. **The key.** Resolve `key_id` and confirm that the institution's DID document lists `public_key_hex` for that key.
5. **The stamping path.** Hash the timestamp form and compare it with `document_hash`. Fold it along the timestamp's `merkle_path`; the result must equal its `merkle_root`.
6. **The time.** Check `ots_data` against the Bitcoin blockchain with any OpenTimestamps tool. The block's time is the time by which the record existed.

## Correcting a record

A signed record is never changed. To correct one, the institution issues a new record that names the old one in `parent`. The newest record in the chain is the current one.

## Storage and download

The service keeps each record in its database, which is the source of truth, and writes a copy to disk after every step as `{filename}_{first 12 digits of the hash}.gpr.json`. A download, singly or as a ZIP bundle, serialises the stored record with nothing added, so that independent verifiers see only the members the format defines. The ZIP bundle includes only stamped records.

## Examples

| File | Content |
|------|---------|
| [GPR-v1-sample.json](GPRv1/GPR-v1-sample.json) | A real record: batch-signed with a hardware key, batch-stamped and confirmed in Bitcoin. Its signature, both Merkle paths and its document hash verify. |
| [GPRv1-sample2.json](GPRv1/GPRv1-sample2.json) | An annotated record that names the code writing each member. Values are synthetic and will not verify. It contains comments, so it is not plain JSON. |
| [GPR_v1_schema.pdf](GPRv1/GPR_v1_schema.pdf) | The published linked-data context at `https://authenticmemory.org/schema/v1` |
| [GPRv1-proof-record-source-code.pdf](GPRv1/GPRv1-proof-record-source-code.pdf) | A walkthrough of the code that writes each member, as of 17 November 2026 |
