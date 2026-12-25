---
version: 1.5
modified: 2026-12-16
---
# OAPR v1 JSON Schema

The approved JSON Schema for the Open Archival Proof Record ([ADR-120](../ADR-120-OAPR.md)). It states what a valid record looks like: which members are required, which are allowed, and what form each value takes.

| | |
|---|---|
| Address (`$id`) | [`https://authenticmemory.org/schema/oapr/v1/oapr.json`](https://authenticmemory.org/schema/oapr/v1/oapr.json) |
| Version | 1 |
| Published | 2026-12-16, changed 2026-12-25 |
| SHA-256 | `17111a809937bea7548ff81c4936bfd0d3aebcd14166983e8b3d22c69c4d823d` |
| Format | JSON Schema 2020-12 |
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
| `oapr:timestamp` | One or more timestamps, none repeated | No |

## Members of a timestamp

Records and anchor sets use the same two types of timestamp. Each type has its own list of members, and any other member is an error.

| Member | `oapr:OpenTimestampsProof` | `oapr:Rfc3161TimeStampToken` |
|--------|----------------------------|------------------------------|
| `@id`, `@type` | Required | Required |
| `oapr:anchorStatus` | Required: `oapr:Pending` or `oapr:Complete` | Required: always `oapr:Complete` |
| `oapr:trustBasis` | Required: `oapr:PublicBlockchain` | Required: `oapr:TrustedThirdParty` or `oapr:QualifiedTrustService` |
| `oapr:reliesOn` | Required: `oapr:Bitcoin` and nothing else | Required: `oapr:X509Pki`, and optionally `oapr:EuTrustedList` |
| `dcterms:dateSubmitted` | Required | Required |
| `oapr:attestedTime` | Required when complete | Required |
| `oapr:accuracy` | Optional | Optional |
| `oapr:otsProof` | Required | Not allowed |
| `oapr:calendar` | Optional | Not allowed |
| `oapr:messageImprint` | Not allowed | Required, a SHA-256 digest |
| `oapr:timeStampToken` | Not allowed | Required |
| `prov:wasAttributedTo` | Not allowed | Required: the authority, with at least its name |
| `oapr:validationData` | Not allowed | Optional: certificates and revocation evidence |

An RFC 3161 entry is added once the token has arrived, so it is never pending. An OpenTimestamps entry can be added while it waits for a Bitcoin block, and completed later.

## Members of an anchor set

An anchor set names the timestamped value in `oapr:anchoredValue` and lists its timestamps in `oapr:timestamp`. It has no signature of its own. A reader matches it to a record by comparing the value with the Merkle root, or the document digest, in the record's `oapr:commitment`.

This example covers the batch root of the [full sample record](./03-example.md#full-record) and repeats that record's OpenTimestamps entry. The example is complete and valid, but its Bitcoin proof is synthetic. An RFC 3161 entry has the same form here as in a record.

```json
{
  "@context": "https://authenticmemory.org/ns/oapr/v1/oapr.jsonld",
  "@id": "urn:uuid:eaa02018-567a-482e-ab0d-d3eb2321df71",
  "@type": "oapr:AnchorSet",
  "oapr:anchoredValue": "678fabd70842c58425acf0de3f400c024e9b3991fee2ab2800feaad9d3bd9e0c",
  "oapr:timestamp": [
    {
      "@id": "urn:uuid:349d6fb0-f5e9-48ef-af1e-955d9fbf8500",
      "@type": "oapr:OpenTimestampsProof",
      "oapr:anchorStatus": "oapr:Complete",
      "oapr:trustBasis": "oapr:PublicBlockchain",
      "oapr:reliesOn": [
        "oapr:Bitcoin"
      ],
      "dcterms:dateSubmitted": "2026-12-16T02:10:46Z",
      "oapr:attestedTime": "2026-12-16T02:15:02Z",
      "oapr:calendar": [
        "https://calendar-a.fixture.example",
        "https://calendar-b.fixture.example"
      ],
      "oapr:otsProof": "AE9wZW5UaW1lc3RhbXBzAABQcm9vZgC/ieLohOiSlAEIZ4+r1whCxYQlrPDeP0AMAk6bOZH+4qsoAP6q2dO9ngzwEB/gzjvHULIjYtvG0wjHeEYI8C9TWU5USEVUSUMgT0FQUiBTQU1QTEUsIE5PVCBBIFJFQUwgQklUQ09JTiBQUk9PRgjxIEqeHn+lIajd0ZL4d8SnpdQekzfcQXA033Eo6tV3AiNZCPAgGoZXswd9/3NSilzO7cNoGroPenGFVnfcXKg5nviWjqUI8SC9XXM2fRo8Us1AkKymvydeuImQbfIPZjKEEfEK6pRFuAjwIJU/aPCPWfTFW853thcG5hRYzBhXMtiU7mVxHrOBaMVeCPEgtmodgN+ewGsOBR2zBj/2uhWa01hVOcQuDH0De/txzIsI8CCWnMu0HPjVU+9t9PCaGFm+mz/GXlwrCTPc1M2STnCHtAjxWQEAAAABxGgSwrbwv3vp9NKWAjf6/8HgEPFm8TBv7dQn7ca/gUwAAAAAAP3///8CW53lj//WPY8WABSbxchfr+VNJOMDBcvPFaMIYFjdcgAAAAAAAAAAImog8AQAAAAACAjwIBRFoEOpgn1osAKDXKZK4gt9175IBz2sybEnoWC63ue8CAjxIGlkpWEuM6MzGM9zYWprzc2B+bnB0ztFxgNer52dMSfPCAjxINbdXhAreLb498lQ6QtPHkKLg4RM3rjOJAQr1He84fDbCAjwIJnwSEzvUbCGt1zyMLjx9S6635pmzIT0Bn5ZPHrSJ4pHCAjxILBB7zwBp3Eu/Myc/RbJz4CaMV6h9Qpc89WqZpI5mVbECAjxICo/w41q0HblT08xpFdntNzDNcaTSiqd9OKDlxGUx0NxCAjwIK4717hAxjjfFWNQldbaW7uulWwdGAX1vjo5zYUULqULCAjxILG6GwFvpvCnTPKkAByqwQIh9ipTH3P6BZOoUjoI0KVZCAjxIKf4ECsaFlndR/pV7ETFdhwPyYgvJSxDOSpXtyKxcZcICAjwIJb7zw3iP1TpHsWDgpxQna4B4s9IxOnA01jWH/BNXRqXCAjxIBVkP37Q/PUSvZD4JQh6Rwy85jjC02nE/VqzyIUKJu8WCAjxIC6eR/T/AVWIW4MPHXp/xQ6J4vVgYcOf7ti9uYejswvuCAgABYiWDXPXGQEE/6ziBA=="
    }
  ]
}
```

## Members of a disclosure

A disclosure names the record in `oapr:discloses` and repeats the commitment of the withheld block in `oapr:contentCommitment`. The commitment method decides what else it holds:

| Method | What is revealed | Members |
|--------|------------------|---------|
| `hmac-sha256` | The whole block | `oapr:salt` and `oapr:content` |
| `merkle-hmac-sha256` | One or more values from the block | `oapr:disclosedMember`: for each value, `oapr:memberName`, `oapr:content`, `oapr:salt` and `oapr:merklePath` |

It carries no signature. Its authority comes from the commitment in the signed record.

The two examples below are complete and recompute to the commitments they hold. They come from an invented oral history record that is not published here, so the link to a signed record cannot be checked.

**A whole block.** This reveals an interview transcript:

```json
{
  "@context": "https://authenticmemory.org/ns/oapr/v1/oapr.jsonld",
  "@id": "urn:uuid:645be794-47bf-49ec-9cf2-70018006a1c0",
  "@type": "oapr:Disclosure",
  "oapr:discloses": "urn:uuid:c41d9a70-6e1b-4a2f-8b93-2f5e7d1a0c66",
  "oapr:contentCommitment": {
    "oapr:commitmentMethod": "hmac-sha256",
    "oapr:canonicalization": "bytes",
    "rdf:value": "c6770c53e7817d9ae1298ab65e9615d4dd99b02763293aa87382488ea4937bc5"
  },
  "oapr:salt": "rEq/+HS4mwGFtyWxQTesW9O/Iewvvl5pSCjGa66KVZ0=",
  "oapr:content": "INTERVIEWER: Could you tell us where you were in the winter of 1944?\nINTERVIEWEE: We were told to leave the village on a Tuesday ...\n"
}
```

**A single value.** This reveals one of five details about the interviewee. The other four stay hidden:

```json
{
  "@context": "https://authenticmemory.org/ns/oapr/v1/oapr.jsonld",
  "@id": "urn:uuid:0d201d7d-1594-42f8-a48c-c9648edb45f6",
  "@type": "oapr:Disclosure",
  "oapr:discloses": "urn:uuid:c41d9a70-6e1b-4a2f-8b93-2f5e7d1a0c66",
  "oapr:contentCommitment": {
    "oapr:commitmentMethod": "merkle-hmac-sha256",
    "oapr:canonicalization": "jcs",
    "rdf:value": "f157f7cd94d3289da3da9c2c5575db4972985bcd908adc11f3cf92ad765e0f1f",
    "oapr:leafCount": 5
  },
  "oapr:disclosedMember": [
    {
      "oapr:memberName": "year_of_birth",
      "oapr:content": 1931,
      "oapr:salt": "J0v3O4B9hEkOuGAJBMAC6d2Wo7VGF5O/lSMKGzz47tA=",
      "oapr:merklePath": [
        {
          "oapr:siblingDigest": "3d2fc0487c95091e1698d0fb6615a2351442c46b9b851bc67e796cb198d34096",
          "oapr:position": "left"
        }
      ]
    }
  ]
}
```

## Rules the schema enforces

- **Closed objects.** An unknown or misspelt member is an error. Only the institution's own metadata (`oapr:content` and `oapr:declaredMetadata`) is free-form.
- **One SHA-256 fixity entry.** `premis:fixity` must contain exactly one, beside any other algorithms.
- **SHA-256 for what is timestamped.** `oapr:documentDigest` and `oapr:messageImprint` must be SHA-256 digests.
- **Real dates.** Dates are checked by pattern, so a date such as 30 February is rejected even by validators that ignore `format`.
- **Size as text.** `premis:size` is a string of digits, so number formatting can never change the signed bytes.
- **Merkle trees whole or not at all.** Algorithm, root and path appear together.
- **Dated events.** Each event has an identifier, a Library of Congress event type, an outcome, and a date or a date and time.
- **One treatment per description block.** A block is public (`oapr:content`), encrypted (`oapr:contentCommitment` with `oapr:contentEncrypted`) or withheld (`oapr:contentCommitment` only).
- **Two timestamp types.** `oapr:OpenTimestampsProof` and `oapr:Rfc3161TimeStampToken`, each with its own [members](#members-of-a-timestamp). A complete entry of either type must state the time it attests.
- **No repeated timestamps.** The same entry cannot appear twice in a list.
- **At most 64 timestamps.** A list of timestamps in a record or an anchor set holds at most 64 entries.
- **Fixed `oapr:reliesOn` for each type.** An OpenTimestamps proof relies on Bitcoin and on nothing else. An RFC 3161 token always relies on X.509 certificates, can also rely on the EU trusted lists, and never relies on Bitcoin.
- **Well-formed DIDs.** The custodian is a plain DID. `sec:verificationMethod`, and the `kid` of each recipient of encrypted content, must also name a key after a `#`.
- **Well-formed base64.** Salts, proofs, tokens, certificates and WebAuthn data use standard base64 with correct padding. Encrypted content uses base64url without padding.
- **No line breaks in fixed-format values.** A line break in or after an identifier, hash, date, web address or base64 value is an error. Some validators would otherwise accept one at the end.
- **One method per disclosure.** A disclosure holds the members for its own method and no others. Each salt is exactly 32 bytes, and content committed as `bytes` must be text.

## What a verifier must check as well

JSON Schema cannot compare values. A verifier also checks that:

1. `oapr:fileHash` equals the SHA-256 value in `premis:fixity`;
2. the signature, both Merkle paths and the document digest recompute;
3. every timestamp covers the anchored value;
4. every `@id` is used for one thing only. The schema rejects a repeated timestamp, but not two different timestamps with the same `@id`;
5. the `aad` of encrypted content decodes to the record's `@id`.

For an RFC 3161 timestamp that claims to be qualified, a verifier also checks that:

1. the signing certificate belongs to a qualified timestamping service on an EU trusted list. It is matched by the certificate itself, never by name, because one authority can have several services with different statuses;
2. that service had the status *granted* at the attested time;
3. no certificate below the root was revoked.

An entry holds only the address and digest of the trusted list and of each revocation list. The files at those addresses are replaced over time, so whoever creates the entry should keep a copy of each.

For a disclosure, a verifier checks that:

1. the record named in `oapr:discloses` itself verifies;
2. the commitment equals that of a description block in the record;
3. the revealed content recomputes to the commitment.

For the third check, a whole block is the HMAC-SHA-256 of its content, with the salt as the key. A single value is the HMAC-SHA-256 of `[name, value]` in canonical JSON (RFC 8785), followed up the Merkle path with SHA-256(`0x01` || left || right). The `0x01` byte is used in these trees only, not in the signing and timestamping trees.

The schema does not require both a Bitcoin and an RFC 3161 timestamp. A record with one timestamp, or none yet, is still valid, so whether a record is fully anchored is also for the verifier to report.

The schema accepts only the values of `oapr:reliesOn` that fit the type of timestamp, as the [vocabulary](https://authenticmemory.org/ns/oapr) defines them. A verifier still decides whether each of them holds.

## The schema

```json file=oapr-v1-schema.json
```
