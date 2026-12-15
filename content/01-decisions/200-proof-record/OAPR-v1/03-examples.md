---
version: 0.1
modified: 2026-12-14
---
# OAPR v1 example documents

Two complete documents show OAPR v1 in its short-key form, the form that is signed and stored. Both validate against the [JSON Schema](./01-schema.md). Recomputing their hashes under the canonical-form rules gives each one's stored document hash and anchored value.

| File | Document |
|------|----------|
| [OAPR-v1-example.json](./OAPR-v1-example.json) | A record for one archival image, with custody history, four metadata blocks and three anchors |
| [OAPR-v1-withdrawal-example.json](./OAPR-v1-withdrawal-example.json) | A notice that withdraws a record without replacing it |

Institutions, people and identifiers are invented. The institution's signatures and the OpenTimestamps data are synthetic. The draft reports that the RFC 3161 time-stamp tokens are real: they were issued over the examples' own anchored values and verify with `openssl ts -verify`.

## The example record

![Example record as a graph](../assets/opr-v2.0.2/fig-04-record-graph.svg)

*Figure 1.* The example record as a graph. The custodian, the file, its events and the proof are signed; the anchors attach to the record and are added afterwards.

```json
{
  "@context": "https://authenticmemory.org/schema/v2",
  "type": "gami-proof",
  "schema": "v2",
  "id": "urn:uuid:5b0c7f1e-2a43-4c9e-9d5f-7a61c0e4b212",
  "custodian": "did:web:archive.example.org",
  "subject": {
    "file_hash": "sha256:76f28dd6…",
    "filename": "EMA-1945-0412_0007.tif",
    "size_bytes": "48211904",
    "format": "image/tiff",
    "format_detail": { "type": "FileFormat", "label": "Tagged Image File Format", "version": "6",
                       "registry": "http://www.nationalarchives.gov.uk/PRONOM/fmt/353" },
    "fixity": [ { "checksum_type": "sha256", … }, { "checksum_type": "sha3-256", … } ],
    "identifiers": [ … ],
    "custody": { "collection": { … }, "export": { … }, "events": [ … ] },
    "descriptions": [ … ]
  },
  "proof": { "type": "AttestationProof", "created": "…", "key_id": "did:web:archive.example.org#key-1", … },
  "parent": null,
  "anchoring": {
    "commitment": { "document_hash": "sha256:…", "merkle_root": "fb1784f6…", "merkle_path": [ … ] },
    "timestamps": [ { "type": "OpenTimestamps", … }, { "type": "RFC3161", … }, { "type": "RFC3161", … } ]
  }
}
```

### The file

| Member | In the example |
|--------|----------------|
| `file_hash` | SHA-256, as in GPR v1 |
| `fixity` | Two entries, SHA-256 and SHA3-256, each naming the program that computed it. The SHA-256 entry equals `file_hash`. |
| `identifiers` | Three, all from the source system: an Archivematica file UUID, a reference code and an ARK |
| `format`, `format_detail` | `image/tiff`, and TIFF 6 linked to its PRONOM entry |
| `custody.collection` | The series the file belongs to, with its reference code and level of description |
| `custody.export` | The Archivematica AIP the record was made from, with that export's own checksum |

![The file digest in two forms](../assets/opr-v2.0.2/fig-07-file-fixity.svg)

*Figure 2.* The file's digest as `file_hash` holds it, and as the `fixity` list records it for PREMIS tools.

### Custody history

Seven events imported from the source systems, from accession in 2014 to a fixity check in November 2026:

| Event | When | Identifier |
|-------|------|------------|
| `accession` | 20 May 2014 (date only, in `ended_on`) | Generated |
| `ingestion` | 20 May 2014 | From the source |
| `message_digest_calculation` | 20 May 2014 | From the source |
| `message_digest_calculation` | 3 September 2021, adding SHA-256 beside MD5 | From the source |
| `fixity_check` | 3 September 2021 | From the source |
| `fixity_check` | 11 March 2024 | From the source |
| `fixity_check` | 24 November 2026 | From the source |

Every event carries an identifier, as PREMIS requires:

| Case | What the writer does | In the record |
|------|----------------------|---------------|
| The source system supplies an identifier for the event | Imports it unchanged, with the identifier type the source uses | `identifier` with the source's `scheme` and `value`; `origin: source` |
| The source system supplies none | Generates a version 4 UUID before the record is signed | `identifier` with `scheme: UUID` and the generated value; `origin: generated` |

![An event's identifier is imported where the source has one and generated where it has none.](../assets/opr-v2.0.2/fig-06-event-identifier.svg)

*Figure 3.* An event's identifier is imported where the source has one and generated where it has none.

- `origin` keeps an imported identifier apart from one Authentic Memory made up, so a reader never looks for a generated value in the source system.
- When the value is a UUID, the event's `id` is `urn:uuid:` followed by that value, so the event can be referred to from outside the record.
- A generated value is made once, at import, inside the signed form, and never changes. It identifies the event in this record only.
- Systems and programs are identified the same way. Where the source gives no identifier, the writer forms one from the name and version, such as `Archivematica/1.17`, marked `origin: generated`.

### Metadata blocks

| Block | Format | Treatment |
|-------|--------|-----------|
| Dublin Core description from the public catalogue | `application/ld+json` | Public: `content` |
| ISAD(G) fields as held in the archival management system | `application/json` | Public: `content` |
| Restricted index of named persons | `application/json` | Encrypted: `content_encrypted` (a JWE for two recipients) with `content_commitment` |
| Donor correspondence | `application/pdf` | Withheld: `content_commitment` only |

![The three treatments of a metadata block: public, encrypted and withheld.](../assets/opr-v2.0.2/fig-09-three-treatments.svg)

*Figure 4.* The three treatments of a metadata block: public, encrypted and withheld.

A commitment is an HMAC over the block's content. It lets the institution later show what a private block said, without publishing it in the record.

### Anchors

The record was stamped in a batch, so `commitment` holds a Merkle path from the document hash to the anchored value. All three anchors stamp that value.

| Entry | Trust basis | Relies on | Attested time |
|-------|-------------|-----------|---------------|
| OpenTimestamps, Bitcoin block 977,690 | `public-blockchain` | `bitcoin` | 26 November 2026, 23:38:03 UTC, accurate to two hours |
| RFC 3161 token from Sectigo (Europe) SL, Spain | `qualified-trust-service` | `x509-pki`, `eu-trusted-list` | 26 November 2026, 22:01:03 UTC, accurate to one second |
| RFC 3161 token from DigiCert Europe Netherlands B.V. | `qualified-trust-service` | `x509-pki`, `eu-trusted-list` | 26 November 2026, 22:01:03 UTC |

Each RFC 3161 entry names its authority, its policy OID and its claim to be qualified, and carries revocation evidence by digest and location. Both tokens' message imprints equal the anchored value. With one complete Bitcoin anchor and two complete anchors that do not rely on Bitcoin, the record meets the dual-anchor profile.

## The withdrawal notice

```json
{
  "@context": "https://authenticmemory.org/schema/v2",
  "type": "opr-withdrawal",
  "schema": "v2",
  "id": "urn:uuid:2f6a8c0e-1b3d-4f5a-9c7e-8d0b2a4c6e81",
  "custodian": "did:web:archive.example.org",
  "withdraws": "urn:uuid:11aa22bb-33cc-44dd-88ee-99ff00aa11bb",
  "withdrawal_reason": "wrong-file",
  "note": "The record was issued for a scan of card 8, not card 7. A correct record has not yet been issued.",
  "proof": { "type": "AttestationProof", "created": "2026-11-26T22:01:04Z", … },
  "anchoring": {
    "commitment": { "document_hash": "sha256:00470ce7…" },
    "timestamps": [ { "type": "RFC3161", … }, { "type": "RFC3161", … } ]
  }
}
```

| Point | In the example |
|-------|----------------|
| What it withdraws | One record of the same custodian, by its `urn:uuid` |
| Why | `wrong-file`, with a public note |
| Signature | Signed alone, so `proof` has no batch fields |
| Anchors | Stamped alone, so the anchored value is the document hash. Two qualified RFC 3161 tokens, from Sectigo and DigiCert. |
| Time of withdrawal | The earliest attested time among its anchors |

The notice has no Bitcoin anchor, so it does not meet the dual-anchor profile. The profile is defined for records; whether it should also apply to withdrawal notices is not settled.
