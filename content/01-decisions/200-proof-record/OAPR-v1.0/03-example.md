---
version: 1.6
modified: 2026-12-15
---
# OAPR v1 sample records

Two sample records in the Open Archival Proof Record format ([ADR-120](../ADR-120-OAPR.md)), one minimal and one full, and an anchor set. Both records are about the same file, so the second shows what the optional parts add to the first. The anchor set adds a timestamp to the minimal record. The [schema page](./01-schema.md) has an example of a disclosure.

| Record | What it shows |
|--------|---------------|
| [Minimal record](#minimal-record) | A signed and timestamped record with almost nothing optional |
| [Full record](#full-record) | The same file with its custody history, description and source, signed and timestamped in a batch |
| [Anchor set from Izenpe](#anchor-set-from-izenpe) | One more timestamp for the minimal record, from a third qualified authority, on its own and added to the record |

**What is real and what is not.** The institutions, files and people are invented. The Bitcoin proofs are synthetic, and each says so inside its own data, so they will not match a real Bitcoin block. The RFC 3161 tokens name two qualified authorities, Sectigo and DigiCert, and their signatures verify against the certificates they carry. The token in the anchor set was issued by Izenpe on 16 December 2026 for the minimal record.

**What was checked.** In both samples, the document digest and the institution's signature recompute, and so do the Merkle paths in the full record. Every timestamp covers the right value. Both samples, the anchor set and the minimal record with the Izenpe entry are valid against the [OAPR v1 JSON Schema](./01-schema.md).

## Minimal record

The format at its simplest: a custodian states that it holds a file with this hash, signs the statement, and has it timestamped.

Download: [OAPR-v1-sample2-minimal.json](./OAPR-v1-sample2-minimal.json)

| Part | In the record |
|------|---------------|
| Custodian | The institution's DID, in `prov:wasAttributedTo` |
| File | Its SHA-256 hash, in `oapr:fileHash` and again in `premis:fixity` |
| Signature | The institution's signature, in `sec:proof` |
| What is timestamped | The digest of the signed record, in `oapr:commitment` |
| Timestamps | One Bitcoin proof and one RFC 3161 token, in `oapr:timestamp` |

It was signed and timestamped on its own, so it has no Merkle paths. It proves as much about the file's hash as the full record does. It does not say what the file is, where it came from or what has happened to it.

```json file=OAPR-v1-sample2-minimal.json
```

## Full record

The same file, now described: a scanned prisoner registration card, front side. This record adds the file's name, format and identifiers, its custody history and its description. It belongs to a batch of records signed with one touch and timestamped together, so it also has Merkle paths.

Download: [OAPR-v1-sample1.json](./OAPR-v1-sample1.json)

![The full record as a graph](./assets/fig-04-record-graph.svg)

*Figure 1.* The parts of a record. The custodian, file, events and proof are signed. The timestamps are added afterwards.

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

*Figure 2.* The three treatments of a description block.

### Timestamps

All three cover the same value, the Merkle root in `oapr:commitment`.

| Type | Authority | Trust basis | Attested time (UTC) |
|------|-----------|-------------|---------------------|
| OpenTimestamps | Bitcoin (synthetic) | Public blockchain | 16 December 2026, 02:15:02 |
| RFC 3161 | Sectigo (Europe) SL, Spain | Qualified trust service | 16 December 2026, 01:51:39 |
| RFC 3161 | DigiCert Europe Netherlands B.V. | Qualified trust service | 16 December 2026, 01:51:40 |

[ADR-030](../../000-anchoring/ADR-030-eidas-rfc-3161-time-anchor.md) requires one RFC 3161 token from a qualified authority. This record carries two, which the format allows. `oapr:qualifiedClaim` records what the authority claims; a verifier checks it against the EU trusted lists.

### The record

```json file=OAPR-v1-sample1.json
```

## Anchor set from Izenpe

Izenpe is a Spanish time-stamping authority. This anchor set holds its token over the document digest of the [minimal record](#minimal-record). Any RFC 3161 authority fits the format in the same way, so a new one needs no change to the schema or context.

Download: [OAPR-v1-sample3-izenpe-anchor-set.json](./OAPR-v1-sample3-izenpe-anchor-set.json)

The authority returns a binary reply (DER). Its parts go into the entry as follows:

| From the authority | In the entry | Here |
|--------------------|--------------|------|
| Token | `oapr:timeStampToken` | The token alone, without the status around it, in base64 |
| Hash it stamped | `oapr:messageImprint` | The same value as `oapr:anchoredValue` |
| Time | `oapr:attestedTime` | 16 December 2026, 06:17:31 (UTC) |
| Accuracy | `oapr:accuracy` | `PT1S` |
| Policy | `oapr:policyOid` | `1.3.6.1.4.1.14777.300.1` |
| Claim to be qualified | `oapr:qualifiedClaim` | `true` |
| Certificates | `oapr:certificate` | The signing certificate and its issuer. The root is added to them; the reply does not carry it |

The rest comes from other sources: the revocation lists from the addresses in the certificates, and the trusted-list snapshot from the Spanish trusted list.

**What was checked.** The token covers the right value, and its signature and certificates verify from the anchor set alone. Neither certificate below the root was on its revocation list. The Spanish trusted list, number 191, has the signing certificate under a qualified timestamping service with the status *granted*. The XML signature of the list itself was not checked.

**Why the match is by certificate.** The list has four timestamping services for Izenpe, and two of them are withdrawn. One of the withdrawn services has the name of the authority that issued the signing certificate, so a match by name could give the wrong answer.

```json file=OAPR-v1-sample3-izenpe-anchor-set.json
```

### The same timestamp in the record

The entry can also go into the record itself. This is the minimal record with the Izenpe entry added.

Download: [OAPR-v1-sample4-minimal-with-izenpe.json](./OAPR-v1-sample4-minimal-with-izenpe.json)

| Part | Minimal record | With Izenpe |
|------|----------------|-------------|
| `oapr:timestamp` | Two entries: Bitcoin and DigiCert | Three entries: Bitcoin, DigiCert and Izenpe |
| Everything else | As published above | The same |

The timestamps lie outside what the institution signs and what is timestamped. The signature and the document digest therefore still hold, and the record is valid against the same schema.
