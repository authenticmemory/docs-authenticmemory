---
version: 1.1
modified: 2026-12-15
---
# OAPR v1 sample records

Six sample documents for the Open Archival Proof Record ([ADR-120](../ADR-120-OAPR.md)). Three are proof records, two disclose content that a record withholds, and one is an anchor set.

| Sample | Type | What it shows |
|--------|------|---------------|
| [1. Archival image](#sample-1%3A-archival-image) | `oapr:ProofRecord` | A full record, signed and timestamped in a batch |
| [2. Oral history](#sample-2%3A-oral-history) | `oapr:ProofRecord` | A record signed on its own that replaces an earlier one, with a failed fixity check and withheld content |
| [3. Transcript disclosure](#sample-3%3A-transcript-disclosure) | `oapr:Disclosure` | Revealing a whole withheld block from sample 2 |
| [4. Year of birth disclosure](#sample-4%3A-year-of-birth-disclosure) | `oapr:Disclosure` | Revealing one value from a withheld block in sample 2 |
| [5. Anchor set](#sample-5%3A-anchor-set) | `oapr:AnchorSet` | Timestamps over a batch, held outside its records |
| [6. Minimal record](#sample-6%3A-minimal-record) | `oapr:ProofRecord` | A record with almost no optional members |

**What is real and what is not.** The institutions, files and people are invented. The Bitcoin proofs are synthetic, and each says so inside its own data, so they will not match a real Bitcoin block. The RFC 3161 tokens name two qualified authorities, Sectigo and DigiCert, and their signatures verify against the certificates they carry.

**What was checked.** In samples 1, 2 and 6, the document digest, the Merkle paths where there are any, and the institution's signature all recompute. Every timestamp covers the right value. Both disclosures match the commitments in sample 2.

**Disclosures are not yet in the schema.** Samples 1, 2, 5 and 6 are valid against the [OAPR v1 JSON Schema](./01-schema.md). Samples 3 and 4 are not, because the schema defines no `oapr:Disclosure` document. The [JSON-LD context](./02-context.md) does not type its members either.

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

## Sample 2: oral history

One video file from a recorded interview. It shows several things that sample 1 does not.

Download: [OAPR-v1-sample2-oral-history.oapr.json](./OAPR-v1-sample2-oral-history.oapr.json)

| Feature | In the sample |
|---------|---------------|
| Replaces an earlier record | `prov:wasRevisionOf` names the record it replaces |
| Signed and timestamped alone | There are no Merkle paths. The document digest itself is what the timestamps cover. |
| Institution's own metadata | `oapr:declaredMetadata` carries four fields as the source system held them |
| Description in XML | An EAD3 component is carried as text in `oapr:content` |
| Two withheld blocks | The full transcript, and five details about the interviewee |

### Custody history

Twelve events, from transfer in February 2026 to a fixity check in November. They include a failure and its repair, which the record keeps:

| Date | Event | Outcome |
|------|-------|---------|
| 1 August 2026 | Fixity check | Failure: the copy on storage node B had changed, and was quarantined |
| 2 August 2026 | Replication | Success: the copy was replaced from storage node A |
| 2 August 2026 | Fixity check | Success |

### Two ways to withhold

| Block | Method | What can be revealed later |
|-------|--------|----------------------------|
| Full transcript | `hmac-sha256` | The whole block only (sample 3) |
| Interviewee details | `merkle-hmac-sha256` | One value at a time (sample 4) |

### The record

```json file=OAPR-v1-sample2-oral-history.oapr.json
```

## Sample 3: transcript disclosure

A withheld block can be revealed later to a chosen reader. The institution sends the content with its salt, a secret random value that never appears in the record.

Download: [OAPR-v1-sample3-disclosure-transcript.json](./OAPR-v1-sample3-disclosure-transcript.json)

To check it, compute the HMAC-SHA-256 of the content's exact bytes, with the salt as the key. The result must equal the commitment in this document and in the transcript block of sample 2, the record named in `oapr:discloses`. The reader then knows that this is the text the institution committed to when it signed.

```json file=OAPR-v1-sample3-disclosure-transcript.json
```

## Sample 4: year of birth disclosure

This reveals one of the five interviewee details. The other four stay hidden.

Download: [OAPR-v1-sample4-disclosure-year-of-birth.json](./OAPR-v1-sample4-disclosure-year-of-birth.json)

To check it:

1. Write the name and value as a JSON array in canonical form: `["year_of_birth",1931]`.
2. Compute its HMAC-SHA-256, with the salt as the key.
3. Follow `oapr:merklePath`. At each step, hash the byte `0x01`, the left value and the right value with SHA-256.
4. The result must equal the commitment in this document and in the interviewee block of sample 2.

The `0x01` byte is used only in these trees. The signing and timestamping trees of a record do not have it. This rule comes from an earlier draft of the format, and the approved schema does not state it yet.

```json file=OAPR-v1-sample4-disclosure-year-of-birth.json
```

## Sample 5: anchor set

An anchor set adds timestamps to a value without changing any record. It is meant for batches whose records cannot hold another timestamp, such as those issued as [GPR v1](../ADR-100-GPR.md).

Download: [OAPR-v1-sample5-anchor-set-for-v1-batch.oapr.json](./OAPR-v1-sample5-anchor-set-for-v1-batch.oapr.json)

It names the value in `oapr:anchoredValue` and lists two RFC 3161 tokens over it. It carries no signature of its own. A reader matches it to a record by comparing the anchored value with the record's timestamped Merkle root.

Despite its file name, this sample uses the batch root of sample 1, and its two tokens are the same ones. The file shows the form an anchor set would take for a GPR v1 batch.

```json file=OAPR-v1-sample5-anchor-set-for-v1-batch.oapr.json
```

## Sample 6: minimal record

A record for the same file as sample 1, with almost nothing optional. It has the custodian, the file's hash and the signature, with one Bitcoin proof and one RFC 3161 token.

Download: [OAPR-v1-sample6-minimal.json](./OAPR-v1-sample6-minimal.json)

It leaves out the file name, identifiers, custody history and description, and gives only the authority's name for the token. The proof is as strong as in the other samples, but the record says nothing about what the file is.

```json file=OAPR-v1-sample6-minimal.json
```
