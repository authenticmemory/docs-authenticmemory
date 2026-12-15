---
version: 0.1
modified: 2026-12-14
---
# Open Archival Proof Record (OAPR) v1

The Open Archival Proof Record (OAPR) v1 is the successor to [GPR v1](../GPR-v1-.md). Like GPR v1, it is one JSON record about one file, made and signed by the institution that holds the file. It adds what GPR v1 could not hold: several independent time anchors, a named custodian, PREMIS fixity, identifiers and custody history, private metadata, and a way to withdraw a record.

OAPR v1 is a working draft. It is the Open Proof Record 2.0.2 draft of 26 November 2026, under the name the record will be published with. The service still writes GPR v1. The choice of JSON Schema for the record's shape and a JSON-LD context for its meaning is recorded in [ADR-399](../../300-tech-stack/ADR-399-json-schema-linked-data.md).

This section has three further pages:

| Page | Document |
|------|----------|
| [JSON Schema](./01-schema.md) | [OAPR-v1-schema.json](./OAPR-v1-schema.json): the shape of a record, an anchor set and a withdrawal notice |
| [JSON-LD context](./02-context.md) | [OAPR-v1-context.jsonld](./OAPR-v1-context.jsonld): what each key means, and the vocabulary review behind it |
| [Example documents](./03-examples.md) | [OAPR-v1-example.json](./OAPR-v1-example.json) and [OAPR-v1-withdrawal-example.json](./OAPR-v1-withdrawal-example.json) |

**Names still to change.** The draft files carry the draft's names: the type string `gami-proof`, `schema: v2`, the context address `https://authenticmemory.org/schema/v2` and the namespace `opr:`. These follow from the record's final name and will change with it. The pages here describe the files as they are.

## Why a new version

GPR v1 holds exactly one timestamp:

    "proof": {
      "created": "...", "key_id": "did:...", "signature": "ed25519:...",
      "batch_id": "...", "merkle_root": "...", "merkle_path": [ ... ],
      "timestamp": {
        "type": "OpenTimestamps",
        "document_hash": "sha256:...",
        "submitted_at": "...", "upgraded": true,
        "calendar": "https://...", "ots_data": "...",
        "merkle_root": "...", "merkle_path": [ ... ]
      }
    }

| Limit of GPR v1 | Consequence |
|-----------------|-------------|
| One timestamp object with one fixed type | A second anchor cannot be added |
| Shared and anchor-specific fields are mixed | `document_hash`, `merkle_root` and `merkle_path` say what was stamped; `calendar` and `ots_data` say how. A second anchor would repeat the first group. |
| `upgraded` and `calendar` are OpenTimestamps ideas | They mean nothing for a signed token |
| Nothing says what the evidence relies on | A verifier cannot tell whether two anchors are independent |
| No place for certificates, revocation data or renewals | A signed token cannot be kept verifiable |
| The attested time is not recorded | A reader must parse the proof to learn when |
| The published v1 context does not define the keys the code writes | A v1 record read as linked data loses almost all of its content |

## Design rules

1. **One commitment, many anchors.** Say once what was stamped. Every anchor stamps that value unless it says otherwise.
2. **A list typed by anchor.** Each entry has a type that selects its remaining properties.
3. **Unknown types are tolerated.** A verifier skips and reports an entry whose type it does not know.
4. **Each entry is self-contained evidence.** It holds everything needed to check it offline.
5. **Each entry declares its trust basis and what it relies on.** Independence becomes something a schema can require and a verifier can show.
6. **Anchors stay outside the institution's signature.** A pending proof can be completed and renewals added without touching what the institution signed.
7. **Entries are append-only.** An entry may gain evidence. Its attested time and token are never altered.
8. **The record states facts; the verifier applies policy.** A record may say a token claims to be qualified. Only the verifier decides.
9. **Every digest and signature names its algorithm.**

![One stamped value and three anchors. The Bitcoin anchor and the two authorities rely on different things.](../assets/opr-v2.0.2/fig-02-three-anchors.svg)

*Figure 1.* One stamped value and three anchors. The Bitcoin anchor and the two authorities rely on different things.

## Shape

In GPR v1 the timestamp sits inside `proof`. In OAPR v1 `proof` holds the institution's signature and nothing else, and the commitment and anchors sit beside it in `anchoring`.

    {
      "custodian": "did:...",
      "subject":   { "...": "the file, its custody history, its metadata blocks" },
      "proof":     { "type": "AttestationProof", "...": "the signature only" },
      "anchoring": {
        "commitment": { "document_hash": "sha256:...", "merkle_root": "...", "merkle_path": [ ... ] },
        "timestamps": [
          { "type": "OpenTimestamps", ... },
          { "type": "RFC3161", ... },
          { "type": "RFC3161", ... }
        ]
      }
    }

| GPR v1 | OAPR v1 |
|--------|---------|
| `proof.timestamp.document_hash`, `.merkle_root`, `.merkle_path` | `anchoring.commitment` |
| `proof.timestamp.type`, `.submitted_at`, `.ots_data` | `anchoring.timestamps[0]` |
| `proof.timestamp.upgraded: true` | `status: complete` on that entry |
| `proof.timestamp.calendar` | `calendars[0]` on that entry |

Existing records cannot be rewritten into the new shape: `@context` and `schema` are inside the signed form, and the v1 document hash covers every member except `proof.timestamp`. An OAPR reader maps a GPR v1 record to this model in memory. A batch issued under GPR v1 receives its second anchor in a separate anchor-set file that names the batch's stamped root.

## Canonical forms

| Form | Rule |
|------|------|
| Signed form | The record without the top-level `anchoring` member and without `proof.signature`, `authenticator_data`, `client_data_json`, `batch_id`, `merkle_root` and `merkle_path`, serialised with RFC 8785 |
| Timestamp form | The whole record without the top-level `anchoring` member, serialised with RFC 8785 |
| Document hash | SHA-256 of the timestamp form, stored as `anchoring.commitment.document_hash` |
| Anchored value | `anchoring.commitment.merkle_root` when present, otherwise the document hash |

The bundle, in the PROV-O sense, is the timestamp form: everything the institution signed, with its signature. Anchors are evidence about that bundle. Completing or renewing an anchor therefore does not create a new bundle.

## Anchor entries

| Short key | Property | Required | Meaning |
|-----------|----------|----------|---------|
| `type` | `@type` | Yes | `opr:OpenTimestampsProof`, `opr:Rfc3161TimeStampToken`, or a later type |
| `id` | `@id` | No | Identifier of the entry |
| `trust_basis` | `opr:trustBasis` | Yes | `public-blockchain`, `qualified-trust-service`, `trusted-third-party`, `transparency-log` or `linked-hash-chain` |
| `relies_on` | `opr:reliesOn` | Yes | What must hold for the evidence to stand, for example `bitcoin`, `x509-pki` or `eu-trusted-list` |
| `status` | `opr:anchorStatus` | Yes | `pending` or `complete` |
| `submitted_at` | `dcterms:dateSubmitted` | Yes | When the anchor was requested |
| `attested_time` | `opr:attestedTime` | When complete | The time the anchor itself asserts |
| `accuracy` | `opr:accuracy` | No | Stated precision, as an ISO 8601 duration. For a Bitcoin anchor it is two hours, the tolerance the network allows on a block's time. |
| `commitment` | `opr:commitment` | No | Only when this entry stamps a value other than the record's anchored value |
| `renewals` | `opr:renewedBy` | No | Later time-stamps over this entry |

| Type | Further properties |
|------|--------------------|
| OpenTimestamps | Calendars, the `.ots` proof, the block height |
| RFC 3161 | The message imprint, the DER time-stamp token, the authority (identifier, name, URL, policy OID, whether it claims to be qualified, a trusted-list snapshot, and its operator as an organisation with a name and country), and validation data (certificates, revocation evidence) |
| Certificate Transparency | Reserved; terms not yet defined |

**The dual-anchor profile.** A record is complete when it has at least one complete anchor that relies on Bitcoin and at least one complete anchor that does not. The profile is a rule over the record, held in the schema as a separate definition, so a record with one anchor is still a valid OAPR record.

## Withdrawal

A signed record cannot be changed or deleted, and copies are held by others. GPR v1 can replace a record, through `parent`, but only when a successor exists. OAPR v1 adds a withdrawal notice: a small document, signed and anchored like a record, that says a record should no longer be relied on.

![Replace or withdraw](../assets/opr-v2.0.2/fig-08-replace-and-withdraw.svg)

*Figure 2.* A replacement points back at the record it replaces. A withdrawal notice needs no successor.

| Member | Rule |
|--------|------|
| `withdraws` | The identifier of exactly one record of the same custodian |
| `withdrawal_reason` | One of `wrong-file`, `wrong-metadata`, `published-in-error`, `key-compromise`, `no-longer-held`, `other` |
| `note` | Optional free text. It is public. |
| Time of withdrawal | The earliest attested time among the notice's anchors |

| Limit | Consequence |
|-------|-------------|
| A reader holding only the old record cannot know it was withdrawn | Withdrawals must be discoverable: in the record index, and in the institution's own published list |
| The old record's proofs stay valid | A withdrawal is a statement about reliance. It does not undo the fact that the record was signed and dated. |
| A compromised key could sign a false withdrawal | The rule for who may withdraw, and with which key, must tie to the institution's key history |
| The institution may no longer exist | Someone else, such as a successor or Authentic Memory, would need a defined right to mark records |

## What the record proves

| Proof | What it establishes | Checked by | Rests on |
|-------|--------------------|-----------|----------|
| **Integrity** | The record is about a file with exactly these bytes | Hashing the file and comparing | SHA-256 |
| **Attestation** | The holder of the named key signed this record: the file hash, the custody data and the metadata blocks | The signature | Ed25519; and, separately, that the key belongs to the institution, which rests on control of its domain |
| **Inclusion** | This record is one of the signed batch, and one of the stamped batch | The two Merkle paths | SHA-256 |
| **Existence in time** | The signed record existed no later than a stated time | Each anchor | Bitcoin proof of work; or a time-stamping authority's key, clock and supervision |

| Not proven | Status |
|------------|--------|
| The custody history and the descriptive metadata are accurate | Declared by the custodian and signed; not checked by anyone |
| The file was unaltered before it was first hashed | Imported fixity history is a declaration |
| The content of the file is true, or was made by a named person | Not claimed |
| The institution is trustworthy | Not claimed |

![Three things are proven by cryptography and anchors. What happened before is declared by the custodian.](../assets/opr-v2.0.2/fig-05-what-is-proven.svg)

*Figure 3.* Three things are proven by cryptography and anchors. What happened before is declared by the custodian.

A proof record, in this sense, is a custodian's signed statement about one file, carrying independently verifiable proofs of three things: which exact bytes the statement is about, which key signed it, and a time by which it existed. A verifier names each proof by its kind and never shows a bare "proven" or "authentic".

## Open questions

| Question | Why it is open |
|----------|----------------|
| The record's type string and namespace | They still read `gami-proof` and `opr:`, and follow from the published name |
| The `warning` outcome value | It is in the context from an earlier draft. The PREMIS Dictionary names success, partial success and failure. The Library of Congress list needs checking. |
| Key wrapping for encrypted blocks | The example wraps keys with X25519, which is not safe for decades. A symmetric or post-quantum alternative must be chosen before the option is switched on. |
| Who may withdraw, and how withdrawals are found | A notice must be tied to the institution's key history, and must be discoverable by a reader who holds only the old record |
| Generated agent identifiers | Formed from name and version. A shared registry of systems would be better, if one is adopted. |
| How `opr:` relates to the `car:` vocabulary | The Custodial Attestation Record sample defines similar terms. Merge or map before publication. |
| PREMIS conformance level | Needs an assessment against the PREMIS Conformance Statement |
| A registered signature suite | A cryptosuite for the WebAuthn signature, or a standard signature beside it, so that generic Data Integrity verifiers can check it |
