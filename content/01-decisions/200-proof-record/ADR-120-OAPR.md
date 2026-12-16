---
version: 1.2
modified: 2026-12-15
subpages: OAPR-v1.0
---
# Open Archival Proof Record (OAPR) v1
Architectural Decision Record (ADR) **120**

## Description

Adopt the Open Archival Proof Record (OAPR) v1 as the format of Authentic Memory proof records: one signed JSON record about one digital file, with a list of independent timestamps.

## Status

Accepted. Supersedes [ADR-100](./ADR-100-GPR.md) (GPR v1). 

## Context / Requirement Reference

GPR v1 proved that a file can be fingerprinted, signed by its custodian and anchored in time without the file leaving the institution. Its format could not carry what came next:

| Limit of GPR v1 | Consequence |
|-----------------|-------------|
| Room for one timestamp, of one fixed type | The second, Bitcoin-independent anchor of [ADR-030](../000-anchoring/ADR-030-eidas-rfc-3161-time-anchor.md) cannot be added |
| Nothing says what a timestamp relies on | A reader cannot tell whether two timestamps are independent |
| No place for certificates or revocation evidence | An RFC 3161 token cannot be kept verifiable |
| The custodian is known only through a key identifier | The record does not name the institution that vouches for the file |
| Metadata is one flat, public map | No custody history or PREMIS fixity, and no way to include restricted descriptions |
| The published context does not match the keys in the record | Read as linked data, a record loses almost all of its content |

The new format therefore has to:

- hold several timestamps of different kinds, each with the evidence needed to check it offline;
- name the custodian and carry custody history in terms that archives already use;
- let an institution publish, encrypt or withhold each block of description;
- stay verifiable by anyone, without Authentic Memory;
- have a published schema and context that match the records exactly.

## Decision

Adopt OAPR v1 as defined by three approved documents:

| Document | Purpose |
|----------|---------|
| [JSON Schema](./OAPR-v1.0/01-schema.md) | What a valid record looks like |
| [JSON-LD context](./OAPR-v1.0/02-context.md) | What each name in a record means |
| [Sample records](./OAPR-v1.0/03-example.md) | A minimal record and a full one, both signed and timestamped, and an anchor set |

The [vocabulary](./OAPR-v1.0/04-vocabulary.md) explains each `oapr:` term in words.

The main choices are:

- **The custodian is named.** `prov:wasAttributedTo` holds the institution's DID ([ADR-130](../100-cryptography/ADR-130-did-web-institutional-identity.md)) and is required.
- **The signature stands alone.** `sec:proof` holds the institution's signature only. What was timestamped (`oapr:commitment`) and the timestamps (`oapr:timestamp`) sit beside it.
- **One commitment, many timestamps.** The record says once what was timestamped. Every entry in the list covers that value.
- **Two timestamp types.** Bitcoin through OpenTimestamps ([ADR-010](../000-anchoring/ADR-010-bitcoin-blockchain-time-anchor.md), [ADR-020](../000-anchoring/ADR-020-opentimestamps-time-anchor.md)), and RFC 3161 tokens ([ADR-030](../000-anchoring/ADR-030-eidas-rfc-3161-time-anchor.md)). Each entry states its trust basis and what it relies on.
- **Shared vocabularies first.** Names come from PREMIS, PROV-O, Dublin Core and similar vocabularies. The `oapr:` namespace adds only what they lack. Names are written with their prefix, such as `premis:fixity`, and are signed in that form.
- **Three treatments for description.** Each block is public, encrypted or withheld. Encrypted and withheld blocks carry a commitment, so the institution can later show what they said.
- **Corrections are new records.** A signed record is never changed. Its replacement names it in `prov:wasRevisionOf`.
- **Anchor sets.** A separate document type, `oapr:AnchorSet`, adds timestamps to a value outside a record, such as the root of an earlier batch.
- **Disclosures.** A separate document type, `oapr:Disclosure`, reveals a withheld block, or single values from it, to a chosen reader. It gives the content and its salt, and the reader checks them against the commitment in the signed record.

### What is signed and what is timestamped

Both forms are serialised with the JSON Canonicalization Scheme (RFC 8785) and hashed with SHA-256.

| Form | The record without… | Its hash is |
|------|---------------------|-------------|
| Signed form | `oapr:commitment`, `oapr:timestamp`, and the signature, WebAuthn and batch members of `sec:proof` | The leaf of the signing tree. The hardware key signs the root ([ADR-120, WebAuthn signing](../100-cryptography/ADR-120-hardware-key-webauthn-signing.md)). |
| Timestamped form | `oapr:commitment` and `oapr:timestamp` | `oapr:documentDigest`, the leaf of the timestamping tree. The root is sent to the time anchors. |

A record signed or timestamped on its own has no tree, and its own hash takes the place of the root.

## Rationale

- **Independent anchors fail for different reasons.** Bitcoin relies on proof of work, and an RFC 3161 token on an authority's key and certificates. Stating this in each entry lets a verifier show whether a record's anchors are really independent.
- **Evidence can be added without touching the signature.** Timestamps lie outside both hashed forms. A pending Bitcoin proof can be completed later and nothing the institution signed changes.
- **The timestamp dates the signature too.** The timestamped form includes the signature, so the timestamp shows that the signed record existed by that time.
- **Records can be checked offline.** An entry can hold the proof or token itself, with the certificates behind it and a reference to the revocation evidence.
- **Archives can use the records directly.** A record in PREMIS and PROV-O terms can join an institution's preservation metadata without a custom crosswalk.
- **Mistakes are caught before signing.** The schema rejects unknown names. This matters because a misspelt name would otherwise pass as a new linked-data property, and a signed record cannot be corrected in place.
- **Personal data can stay private.** Archives hold descriptions they may not publish. Encrypting or withholding a block keeps it under the signature without disclosing it.

### What a record proves

![Three things are proven by cryptography and anchors. What happened before is declared by the custodian.](./OAPR-v1.0/assets/fig-05-what-is-proven.svg)

*Figure 1.* Three things are proven. What happened before is declared by the custodian.

| Proof | What it establishes | Rests on |
|-------|---------------------|----------|
| Integrity | The record is about a file with exactly these bytes | SHA-256 |
| Attestation | The holder of the named key signed this record | Ed25519, and the institution's control of its domain |
| Existence in time | The signed record existed no later than a stated time | Bitcoin, or a time-stamping authority |

A record does not prove that the custody history or description is accurate, that the file was unaltered before it was first hashed, or that its content is true. The custodian declares the history and description, and signs that declaration.

## Assumptions

- The schema and context stay available at their published addresses. Both have been live since 16 December 2026 (UTC).
- Software that writes and verifies records carries its own copy of both the OAPR Schema and Context documents, so an unreachable address never affects verification ([ADR-399](../300-tech-stack/ADR-399-json-schema-linked-data.md)).
- The borrowed vocabularies keep their identifiers stable.
- SHA-256 and Ed25519 remain secure, or records are anchored again before they weaken.
- GPR records stay valid and are not reissued. They keep their own format and verification path.

## Alternatives Considered

- **Extending GPR v1 with a second timestamp.** Rejected: its single timestamp object mixes what was stamped with how it was stamped, so a second would repeat half of the first. Existing records cannot be rewritten in any case, because their format version is part of what was signed.
- **Keeping timestamps inside the proof.** Rejected: `sec:proof` holds exactly one proof, the institution's signature. Timestamps are evidence about the signed record and not part of the signature.
- **A W3C Data Integrity proof.** Rejected: it needs a registered cryptosuite, and none is registered for a WebAuthn hardware-key signature. The proof is therefore typed `oapr:AttestationProof`. Registering a cryptosuite remains open.
- **A W3C Verifiable Credential as the primary format.** Not adopted.