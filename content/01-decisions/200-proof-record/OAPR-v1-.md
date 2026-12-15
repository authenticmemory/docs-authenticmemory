# Open Proof Record v2: working draft 2.0.2

Nov 26, 2026 · AuthenticMemory.org working draft · Version 2.0.2

The working document for the shape of the Open Proof Record (OPR), the name under which OAPR v1 will be published. It is a draft to be argued with, not a specification.

## Introduction

### Where this document came from

1. **OAPR v1** is the record the service writes today: one file hash, one institutional signature, one OpenTimestamps proof.
2. **The anchoring report** ([A Second Timestamp Anchor for the GPR](../../reports/Anchoring-alternatives/authenticmemory-anchoring-alternatives.md)) evaluated fourteen timestamping options and recommended adding two qualified RFC 3161 time-stamps to every batch. Its sections 6 to 8 sketched how a record could hold several anchors and gave JSON-LD examples.
3. **The OAPR v1 specification** ([gpr-v2.0.1.md](../../reports/GPRv2/gpr-v2.0.1.md)) turned that sketch into a full format with a tested context, schema and examples, and proved backward compatibility against a live v1 record.
4. **The vocabulary document** ([open-proof-record-vocabulary.md](../../reports/GPRv2/open-proof-record-vocabulary.md)) listed every term the record borrows and every `opr:` term it defines.
5. **This document** began as a copy of sections 6 to 8 of the anchoring report. Those sections were then checked against the five source vocabularies in `references/vocabularies/` and rewritten.

### How it was checked

| Source | Pages | How it was read |
|--------|-------|-----------------|
| PREMIS 3 ontology (Library of Congress) | 17 | In full, directly |
| W3C Security Vocabulary 2.0 | 17 | In full, directly |
| DCMI Metadata Terms (2020) | 45 | Every property and class entry, directly |
| W3C PROV-O (2013) | 107 | In full by a delegated reader with a set question list; its key quotations were then spot-checked against the text |
| PREMIS Data Dictionary 3.0 | 283 | In full by a delegated reader, with the same spot-check |
| Guidelines for using the PREMIS 3 OWL Ontology (2022) | 39 | The sections on identifiers, events, agents, fixity and format, directly. This document is not in `references/vocabularies/`; it was fetched from loc.gov during the review. |

### What has been done

1. **Vocabulary review.** Fifteen corrections to how the record uses its borrowed terms (section 3, F1 to F15).
2. **Decisions.** The review left seventeen open points. All recommendations on them have now been implemented (section 3, F16 to F28, and section 7).
3. **Tested artefacts.** The context, the JSON Schema, a full example record and a withdrawal notice were built and tested on 26 November 2026:

| Check | Result |
|-------|--------|
| The example record and the withdrawal notice validate against the schema; the record passes the dual-anchor profile | Pass |
| The live v1 record still validates against the same schema, unchanged | Pass |
| Nine malformed variants are rejected, including anchors inside `proof`, an event without an identifier, a file without an identifier and an encrypted block without a commitment | Pass |
| Document hashes recompute under the new rules; changing anchors does not change them; changing signed content does | Pass |
| The four time-stamp tokens are real, are issued over the examples' own anchored values, and verify with `openssl ts -verify` | Pass |
| The record, the notice, the live v1 record and a v1 anchor set expand as JSON-LD with no key unmapped | Pass |
| The namespaced and short-key forms give identical statements | Pass |
| One fixity entry equals the file hash; the encrypted block opens its commitment | Pass |

### What this draft is not

- It does not replace the v2.0.1 specification. That document's requirements and acceptance scenarios describe the 2.0.1 layout and need a pass to match this draft.
- Signatures and OpenTimestamps data in the examples are synthetic.
- The record still carries the type string `gami-proof` and the name is not yet chosen; see section 7.

## 1. The v1 shape and its limits

The record the service writes today holds one timestamp:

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

A record has two Merkle trees. `proof.merkle_root` is the root the hardware key signed. `proof.timestamp.merkle_root` is the root that was sent to the calendars; it is the value that is anchored.

![The two trees of a batch. The hardware key signs the root of the first; the anchors date the root of the second.](assets/opr-v2.0.2/fig-01-two-trees.svg)

*Figure 1.* The two trees of a batch. The hardware key signs the root of the first; the anchors date the root of the second.

| Limit | Consequence |
|-------|-------------|
| One timestamp object with one fixed type | A second anchor cannot be added |
| Shared and anchor-specific fields are mixed | `document_hash`, `merkle_root` and `merkle_path` say what was stamped; `calendar` and `ots_data` say how. A second anchor would repeat the first group. |
| `upgraded` and `calendar` are OpenTimestamps ideas | They mean nothing for a signed token |
| Nothing says what the evidence relies on | A verifier cannot tell whether two anchors are independent |
| No place for certificates, revocation data or renewals | A signed token cannot be kept verifiable |
| The attested time is not recorded | A reader must parse the proof to learn when |
| The published v1 context does not define the keys the code writes | A v1 record read as linked data loses almost all of its content |

## 2. Organisation for several anchors

### Design rules

1. **One commitment, many anchors.** Say once what was stamped. Every anchor stamps that value unless it says otherwise.
2. **A list typed by anchor.** Each entry has a type that selects its remaining properties.
3. **Unknown types are tolerated.** A verifier skips and reports an entry whose type it does not know.
4. **Each entry is self-contained evidence.** It holds everything needed to check it offline.
5. **Each entry declares its trust basis and what it relies on.** Independence becomes something a schema can require and a verifier can show.
6. **Anchors stay outside the institution's signature.** A pending proof can be completed and renewals added without touching what the institution signed.
7. **Entries are append-only.** An entry may gain evidence. Its attested time and token are never altered.
8. **The record states facts; the verifier applies policy.** A record may say a token claims to be qualified. Only the verifier decides.
9. **Every digest and signature names its algorithm.**

![One stamped value and three anchors. The Bitcoin anchor and the two authorities rely on different things.](assets/opr-v2.0.2/fig-02-three-anchors.svg)

*Figure 2.* One stamped value and three anchors. The Bitcoin anchor and the two authorities rely on different things.

### Two forms, one meaning

| Form | Example | Use |
|------|---------|-----|
| Short keys | `"file_hash"`, `"timestamps"`, `"ended_at"` | The form that is signed and stored. It is a superset of v1. |
| Namespaced | `"opr:fileHash"`, `"opr:timestamp"`, `"prov:endedAtTime"` | The same record as a linked-data tool sees it. Used for every example here. |

A JSON-LD context maps each short key to its namespaced property. Both forms were tested to give identical statements.

### Shape

In v1 the timestamp sits inside `proof`. In this draft `proof` holds the institution's signature and nothing else, and the commitment and anchors sit beside it in `anchoring`.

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

As linked data, `anchoring` is a grouping key: the commitment and each anchor attach to the record itself (`opr:commitment`, `opr:timestamp`). The proof is a graph of its own that holds one `opr:AttestationProof`.

### Canonical forms

| Form | Rule |
|------|------|
| Signed form | The record without the top-level `anchoring` member and without `proof.signature`, `authenticator_data`, `client_data_json`, `batch_id`, `merkle_root` and `merkle_path`, serialised with RFC 8785 |
| Timestamp form | The whole record without the top-level `anchoring` member, serialised with RFC 8785 |
| Document hash | SHA-256 of the timestamp form, stored as `anchoring.commitment.document_hash` |
| Anchored value | `anchoring.commitment.merkle_root` when present, otherwise the document hash |

The bundle, in the PROV-O sense, is the timestamp form: everything the institution signed, with its signature. Anchors are evidence about that bundle. Completing or renewing an anchor therefore does not create a new bundle.

### Properties of every anchor entry

| Property | Short key | Required | Meaning |
|----------|-----------|----------|---------|
| `@type` | `type` | Yes | `opr:OpenTimestampsProof`, `opr:Rfc3161TimeStampToken`, or a later type |
| `@id` | `id` | No | Identifier of the entry |
| `opr:trustBasis` | `trust_basis` | Yes | `opr:PublicBlockchain`, `opr:QualifiedTrustService`, `opr:TrustedThirdParty`, `opr:TransparencyLog` or `opr:LinkedHashChain` |
| `opr:reliesOn` | `relies_on` | Yes | What must hold for the evidence to stand, for example `opr:Bitcoin` or `opr:X509Pki` |
| `opr:anchorStatus` | `status` | Yes | `opr:Pending` or `opr:Complete` |
| `dcterms:dateSubmitted` | `submitted_at` | Yes | When the anchor was requested |
| `opr:attestedTime` | `attested_time` | When complete | The time the anchor itself asserts |
| `opr:accuracy` | `accuracy` | No | Stated precision, as an ISO 8601 duration. For a Bitcoin anchor it is two hours, the tolerance the network allows on a block's time. |
| `opr:commitment` | `commitment` | No | Only when this entry stamps a value other than the record's anchored value |
| `opr:renewedBy` | `renewals` | No | Later time-stamps over this entry |

### Properties by anchor type

| Type | Properties |
|------|------------|
| `opr:OpenTimestampsProof` | `opr:calendar`, `opr:otsProof`, `opr:blockHeight` |
| `opr:Rfc3161TimeStampToken` | `opr:messageImprint` (typed by hash function, with `rdf:value`), `opr:timeStampToken`, `prov:wasAttributedTo` (the authority: `premis:identifier`, `foaf:name`, `sdo:url`, `opr:policyOid`, `opr:qualifiedClaim`, `opr:trustedListSnapshot`, and `prov:actedOnBehalfOf` its operator, an organisation with a name and country), `opr:validationData` (`opr:certificate`, `opr:revocationEvidence`) |
| Certificate Transparency (reserved) | Terms not yet defined |

### Record members added or changed in 2.0.2

| Short key | Property | Change | Reason |
|-----------|----------|--------|--------|
| `custodian` | `prov:wasAttributedTo` | New, required | The record named no custodian, only a key (F6) |
| `anchoring` | grouping key | New: holds `commitment` and `timestamps` | `proof` now holds one proof (F16) |
| `proof` | `sec:proof`, as a graph | Signature only; `type` is `AttestationProof` | The range of `sec:proof` is a graph with one proof (F4, F16) |
| `created` | `sec:created` | Was `prov:generatedAtTime` | The security vocabulary defines a proof's creation time (F5) |
| `identifiers` | `premis:identifier` | Moved from `custody` to the file; at least one required | PREMIS makes an object identifier mandatory (F18) |
| `fixity` | `premis:fixity` | New list on the file; one entry must equal `file_hash` | PREMIS fixity has an algorithm and a digest as two parts (F17) |
| `computed_by` | `dcterms:creator` | New, on a fixity entry | PREMIS message digest originator |
| `format` | `ebucore:hasMimeType` | Was `dcterms:format` | The PREMIS guidelines give this property for a media type (F19) |
| `format_detail` | `dcterms:format` | New: a format node with `label`, `version` and `registry` | PREMIS asks for more than a media type (F19) |
| `size_bytes` | `premis:size` | Typed non-negative integer | PREMIS range (F1) |
| `identifier`, `origin`, `id` on events | `premis:identifier`, `opr:identifierOrigin`, `@id` | New, required | Every event must be identifiable (F15) |
| `identifier`, `type` on systems and programs | `premis:identifier`, `premis:SoftwareAgent` | New, required | PREMIS agent identifier and agent type (F7, F20) |
| `started_at`, `ended_at` | `prov:startedAtTime`, `prov:endedAtTime` | Typed `xsd:dateTime`; a full date and time is required | PROV-O range (F2) |
| `ended_on` | `dcterms:date` | New, typed `xsd:date` | For events whose source gives only a date (F2) |
| `detail` | `premis:note` | New, on events | PREMIS event detail (F10) |
| `location` | `prov:atLocation` | Value must be an IRI | Object property (F3) |
| `path` | `opr:sourcePath` | New | For paths that are not IRIs (F3) |
| `export` on the file | `dcterms:provenance` | Was `opr:sourceExport` | A statement of custody changes (F8) |
| `export` on a metadata block | `prov:wasQuotedFrom` | Was `opr:sourceExport` | The block repeats content of the export (F8) |
| `export_checksum` | `premis:fixity` | Allowed only when the export or source record is a file | Domain of `premis:fixity` (F21) |
| `type` on a collection | `dcmitype:Collection` | New, optional | The collection node had no type (F11) |
| `operator` | `prov:actedOnBehalfOf` | Now an organisation with `name` and `country` | Was a text value (F23) |
| `content_encrypted` | `opr:contentEncrypted` | New, optional | A JWE; a block that has it must also have `content_commitment` (F24) |
| `sha3-256`, `sha3-512` | `opr:sha3-256`, `opr:sha3-512` | New hash function values | Not in the Library of Congress list (F25) |
| event type `migration` | | Removed | A migrated file is a different object and has its own record (F22) |
| `opr-withdrawal`, `withdraws`, `withdrawal_reason`, `note` | `opr:WithdrawalNotice`, `opr:withdraws`, `opr:withdrawalReason`, `rdfs:comment` | New document type | Withdrawal without a successor (F26) |

### Event identifiers

Every custody event carries an identifier, so that the record meets the PREMIS rule that an event must be identifiable (Data Dictionary 2.1).

| Case | What the writer does | In the record |
|------|----------------------|---------------|
| The source system supplies an identifier for the event | Imports it unchanged, with the identifier type the source uses | `identifier`: `scheme` and `value` as in the source; `origin: source` |
| The source system supplies none | Generates a version 4 UUID before the record is signed | `identifier`: `scheme: UUID`, the generated value, `origin: generated` |

- `identifier` maps to `premis:identifier`, with the scheme and value as two parts, as PREMIS requires.
- Systems and programs carry an identifier in the same way. Where the source gives none, the writer forms one from the name and version, for example `Archivematica/1.17`, and marks it `origin: generated`.
- `origin` maps to `opr:identifierOrigin`. It keeps an imported identifier distinguishable from one Authentic Memory made up, so a reader never looks for a generated value in the source system.
- When the value is a UUID, the event's own node identifier (`id`) is `urn:uuid:` followed by that value. The event can then be referred to from outside the record.
- The identifier is inside the signed form. A generated value is made once, at import, and never changes afterwards.
- An identifier generated for an event that had none identifies the event in this record only. If the same source event is imported into another record, it receives a different generated value. The source system should be asked to supply identifiers wherever it can.

![An event's identifier is imported where the source has one and generated where it has none.](assets/opr-v2.0.2/fig-06-event-identifier.svg)

*Figure 6.* An event's identifier is imported where the source has one and generated where it has none.

The identifier is distinct from `source_record.record_id`, which names the log entry or accession record an event left behind and may be shared by several events.

### JSON Schema

`GRPv2.0.2-schema.json` validates the short-key form. It has four branches, chosen by `type` and `schema`: a v1 record, a v2 record, an anchor set and a withdrawal notice. It also holds the dual-anchor profile: a completed record has at least one complete entry that relies on Bitcoin and at least one that does not.

One rule cannot be written in JSON Schema and is checked by the verifier: one `fixity` entry must have the algorithm and digest of `file_hash`.

### Moving from the single timestamp

| v1 | v2 |
|----|----|
| `proof.timestamp.document_hash`, `.merkle_root`, `.merkle_path` | `anchoring.commitment` |
| `proof.timestamp.type`, `.submitted_at`, `.ots_data` | `anchoring.timestamps[0]` |
| `proof.timestamp.upgraded: true` | `status: complete` on that entry |
| `proof.timestamp.calendar` | `calendars[0]` on that entry |

Existing records cannot be rewritten into the new shape: `@context` and `schema` are inside the signed form, and the v1 document hash covers every member except `proof.timestamp`. A v2 reader maps a v1 record to this model in memory. A batch issued under v1 receives its second anchor in a separate anchor-set file that names the batch's stamped root.

## 3. Vocabulary review

![The three layers of vocabulary. Each layer only specialises the one below it.](assets/opr-v2.0.2/fig-03-layers.svg)

*Figure 3.* The three layers of vocabulary. Each layer only specialises the one below it.


### Corrections from the vocabulary review

| # | Finding | Source | Change |
|---|---------|--------|--------|
| F1 | `premis:size` has range non-negative integer; it was typed integer | PREMIS 3 ontology, `size` | Retyped |
| F2 | `prov:startedAtTime` and `prov:endedAtTime` have range `xsd:dateTime`. They were untyped, and date-only values such as an accession date cannot be a date-time. PREMIS allows a date alone (unit 2.3). PROV-O's own examples use `dcterms:date` when a time is imprecise. | PROV-O entries 7 and 10; PREMIS Data Dictionary 2.3 | Both typed; date-only values move to `ended_on` |
| F3 | `prov:atLocation` is an object property with range `prov:Location`; string values were used | PROV-O entries 19 and 34 | Value must be an IRI; other paths use `path` |
| F4 | The range of `sec:proof` is a proof graph, a named graph that holds one proof | Security Vocabulary, `proof` and `ProofGraph` | `proof` declared as a graph container |
| F5 | `sec:created` is defined as the creation time of a proof | Security Vocabulary, `created` | Used for `created` |
| F6 | The record carried no custodian, only a key identifier. The original design note required exactly one. | PROV-O, attribution; core model note | `custodian` added |
| F7 | `premis:version` is defined for hardware agents, software agents, intellectual entities and file formats. Agent nodes had no type. PREMIS also expects an agent type. | PREMIS 3 ontology, `version`; Data Dictionary 3.3 | Systems and programs typed `premis:SoftwareAgent` |
| F8 | `opr:sourceExport` was declared a kind of `prov:wasDerivedFrom` and placed on the file. That says a 2014 file was derived from a 2026 export. | PROV-O entry 5 | On the file: `dcterms:provenance`. On a block: `prov:wasQuotedFrom`. `opr:sourceExport` is dropped. |
| F9 | `opr:attestedTime` was declared a kind of `prov:generatedAtTime`. That holds for a time-stamp token and not for a Bitcoin block time, which is neither exact nor the moment the proof was made. | PROV-O entry 22 | Declaration removed |
| F10 | PREMIS has event detail (unit 2.4) separate from the outcome note; examples were putting detail into the outcome note | PREMIS Data Dictionary 2.4, 2.5 | `detail` added, mapped to `premis:note` |
| F11 | The collection node had no type | DCMI Type Vocabulary, `Collection` | Optional type added |
| F12 | `prov:wasAssociatedWith` means an agent had a role in the activity. `source_system` was described as the system that holds the record of an event, which is not a role. | PROV-O entry 11 | `source_system` is now defined as the system in which the event was carried out |
| F13 | `sec:cryptosuite` belongs to a Data Integrity proof, and `sec:proofPurpose` must be a verification relationship such as `assertionMethod`. Example C used both on time-stamp entries. | Security Vocabulary, `cryptosuite`, `proofPurpose`, `VerificationRelationship` | Example C rewritten without them |
| F15 | A PREMIS event must have an identifier with a type and a value. Events were unnamed nodes. | PREMIS Data Dictionary 2.1 | Every event carries `identifier`, imported from the source or generated as a version 4 UUID, with its origin stated |
| F14 | Three statements in earlier documents were too strong: that the Library of Congress lists are part of PREMIS (the Dictionary recommends them and lets a repository define its own); that every `opr:` class sits under a PROV-O class (four value classes do not); that PREMIS has no format or event-time unit (the ontology has none; the Dictionary makes both mandatory) | PREMIS Data Dictionary, pages 26, 65, 142 | Wording corrected here and in the vocabulary document |

### Decisions implemented

| # | Decision | Basis | Change |
|---|----------|-------|--------|
| F16 | `proof` holds the signature only; the commitment and anchors move to `anchoring` | Security Vocabulary: `sec:proof` leads to a graph with exactly one proof. PROV-O: adding a statement to a bundle makes a new bundle. | New layout and canonical forms (section 2); the proof is typed `opr:AttestationProof`, a subclass of `sec:Proof` |
| F17 | The file carries `premis:fixity` | PREMIS Data Dictionary 1.5.2; OWL guidelines, "Fixity" | `fixity` list beside `file_hash`; `computed_by` names the program, using `dcterms:creator` as the guidelines prescribe |
| F18 | Every record carries a file identifier | PREMIS Data Dictionary 1.1 | `identifiers` moved to the file and required |
| F19 | Format is more than a media type | PREMIS Data Dictionary 1.5.4; OWL guidelines, "Format" | `format` maps to `ebucore:hasMimeType`; `format_detail` is a `dcterms:FileFormat` with label, `premis:version` and a `skos:exactMatch` link to a registry entry such as PRONOM |
| F20 | Agents are identified | PREMIS Data Dictionary 3.1 | `identifier` required on systems and programs |
| F21 | `premis:fixity` only on files | PREMIS 3 ontology, domain of `fixity` | `export_checksum` restricted to exports and source records that are files |
| F22 | No migration events | PREMIS Data Dictionary, pages 21 to 22 and 125 | `migration` removed from the event types |
| F23 | The operator of an authority is an organisation | PROV-O, `actedOnBehalfOf` | `operator` is a node with a name and a country |
| F24 | Encrypted blocks are allowed, with a commitment | Anchoring report, section 9 | `content_encrypted` added; the schema requires `content_commitment` with it |
| F25 | SHA-3 has terms | OWL guidelines: a hash function may be "locally defined" as a subclass of `premis:Fixity` | `opr:sha3-256`, `opr:sha3-512` |
| F26 | A record can be withdrawn | PROV-O, invalidation | Withdrawal notice (section 6, Example D) |
| F27 | A fixity check keeps the digest it computed | PROV-O, generation; the PREMIS guidelines link events to objects with `prov:generated` | Kept as it was, and documented as this format's own practice; the digest value remains optional |
| F28 | The record says it uses PREMIS terms | PREMIS conformance has defined levels that must be demonstrated | No claim of conformance is made until the record is assessed against the PREMIS Conformance Statement |

### What the review confirmed

- `prov:wasRevisionOf`, `prov:wasAttributedTo`, `prov:generatedAtTime`, `prov:used` and `prov:generated` are used within their stated domains and ranges.
- Writing events under the file with `@reverse` produces the real `prov:used` statement.
- `prov:Bundle` is a defensible class for the record. PROV-O does not require a named graph and its own examples type the document itself as the bundle.
- `premis:Event`, `premis:Object` and `premis:Agent` are subclasses of the PROV-O classes, as the design notes said.
- `premis:originalName`, `premis:outcome`, `premis:outcomeNote` and `premis:identifier` are used correctly.
- `dcterms:conformsTo`, `dcterms:isPartOf`, `dcterms:title`, `dcterms:identifier` and `dcterms:dateSubmitted` are used within their definitions.
- PREMIS signature information is meant for a signature that belongs to one object, so leaving it out for the record's own signature is consistent with the Dictionary.
- The PREMIS OWL guidelines confirm four points that the five sources could not: a digest is attached to its fixity node with `rdf:value`; the Library of Congress hash functions are declared subclasses of `premis:Fixity`; agent roles are subproperties of `prov:wasAssociatedWith`; and `dcterms:date` may be used for an event time that cannot be given as a start or an end.

## 4. Examples

All examples use namespaced property names. Examples A and D were generated from the tested short-key documents and give the same statements in both forms. Example A here is shortened: three of the seven custody events, three of the four metadata blocks, and long values cut with an ellipsis. The full record is `GRPv2.0.2-example.json`. Institutions, people and identifiers are invented; the time-stamp tokens are real.

### Example A. A record with custody history, three kinds of metadata block and three anchors

| Part | Properties | Vocabulary |
|------|------------|------------|
| The record | `dcterms:conformsTo`, `prov:wasAttributedTo` (the custodian), `opr:commitment`, `opr:timestamp` | Dublin Core, PROV-O, `opr:` |
| The file | `opr:fileHash`, `premis:fixity`, `premis:originalName`, `premis:size`, `ebucore:hasMimeType`, `dcterms:format`, `premis:identifier`, `dcterms:isPartOf`, `dcterms:provenance` | PREMIS, Dublin Core, EBU Core |
| Custody history | Events that `prov:used` the file, each with `premis:identifier`, typed `evt:acc`, `evt:mes`, `evt:fix`, with `prov:endedAtTime` or `dcterms:date`, `premis:note`, `premis:outcome` and the checksum they `prov:generated` | PROV-O, PREMIS, Library of Congress vocabularies |
| Metadata blocks | `opr:description`: one public (`opr:content`), one encrypted (`opr:contentEncrypted` with `opr:contentCommitment`), one withheld (`opr:contentCommitment` only) | `opr:`, PROV-O |
| The institution's proof | `sec:proof`, holding a graph with one `opr:AttestationProof`: `sec:created`, `sec:verificationMethod`, `opr:signature` and the signing tree | Security Vocabulary, `opr:` |

![Example A as a graph](assets/opr-v2.0.2/fig-04-record-graph.svg)

*Figure 4.* Example A as a graph. The custodian, the file, its events and the proof are signed; the anchors attach to the record and are added afterwards.

Two JSON-LD constructs appear. `@reverse` means "these nodes point at this one": each event states that it `prov:used` the file. `@graph` under `sec:proof` puts the proof in its own graph, as the security vocabulary expects.

```json
{
  "@context": "https://authenticmemory.org/schema/v2/namespaced",
  "@id": "urn:uuid:5b0c7f1e-2a43-4c9e-9d5f-7a61c0e4b212",
  "@type": "opr:ProofRecord",
  "dcterms:conformsTo": "opr:schema-v2",
  "prov:wasAttributedTo": "did:web:archive.example.org",
  "opr:commitment": {
    "opr:documentDigest": "sha256:11cef18e2b08e2471670999fc028e9133066f494cd13f4efb61038df8056daf8",
    "opr:merklePath": [
      {
        "opr:position": "right",
        "opr:siblingDigest": "46cc71424e3939412bfba0861389bd874ae09e0c6039eee9d1d0a7379a4b0180"
      }
    ],
    "opr:merkleRoot": "fb1784f685ef7ca19fe8f69c259921ad1bd001f976c62d79ab46848d65442eeb"
  },
  "opr:subject": {
    "@reverse": {
      "prov:used": [
        {
          "@id": "urn:uuid:7c9e6679-7425-40de-944b-e07fc1f90ae7",
          "@type": "evt:acc",
          "dcterms:date": "2014-05-20",
          "premis:identifier": [
            {
              "rdf:value": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
              "opr:identifierOrigin": "opr:GeneratedOnImport",
              "sdo:propertyID": "UUID"
            }
          ],
          "premis:note": "Transferred by the municipal archive; accession register entry 2014-031.",
          "premis:outcome": "evo:suc",
          "prov:generated": {
            "dcterms:identifier": "2014-031",
            "prov:atLocation": "https://archive.example.org/accession/2014-031"
          },
          "prov:wasAssociatedWith": {
            "@type": "premis:SoftwareAgent",
            "premis:identifier": [
              {
                "rdf:value": "AtoM/2.0",
                "opr:identifierOrigin": "opr:GeneratedOnImport",
                "sdo:propertyID": "software"
              }
            ],
            "premis:version": "2.0",
            "foaf:name": "AtoM"
          }
        },
        {
          "@id": "urn:uuid:9a2c4e6f-8b0d-4a1c-9e3f-5b7d9f1a3c5e",
          "@type": "evt:mes",
          "arole:exe": {
            "@type": "premis:SoftwareAgent",
            "premis:identifier": [
              {
                "rdf:value": "Python hashlib/3.6",
                "opr:identifierOrigin": "opr:GeneratedOnImport",
                "sdo:propertyID": "software"
              }
            ],
            "premis:version": "3.6",
            "foaf:name": "Python hashlib"
          },
          "premis:identifier": [
            {
              "rdf:value": "9a2c4e6f-8b0d-4a1c-9e3f-5b7d9f1a3c5e",
              "opr:identifierOrigin": "opr:FromSourceSystem",
              "sdo:propertyID": "UUID"
            }
          ],
          "premis:outcome": "evo:suc",
          "premis:outcomeNote": "SHA-256 added beside the MD5 value during storage migration.",
          "prov:endedAtTime": "2021-09-03T02:14:00Z",
          "prov:generated": {
            "@type": "hashfn:sha256",
            "rdf:value": "76f28dd67bf455f8a9abd0984ca7c8cdb691112f1aac0026e60c01e6e2e63553"
          },
          "prov:wasAssociatedWith": {
            "@type": "premis:SoftwareAgent",
            "premis:identifier": [
              {
                "rdf:value": "Archivematica/1.12",
                "opr:identifierOrigin": "opr:GeneratedOnImport",
                "sdo:propertyID": "software"
              }
            ],
            "premis:version": "1.12",
            "foaf:name": "Archivematica"
          }
        },
        {
          "@id": "urn:uuid:b81e5a90-4c2f-4d3b-9e6a-0f1d2c3b4a59",
          "@type": "evt:fix",
          "arole:exe": {
            "@type": "premis:SoftwareAgent",
            "premis:identifier": [
              {
                "rdf:value": "fixity/0.9",
                "opr:identifierOrigin": "opr:GeneratedOnImport",
                "sdo:propertyID": "software"
              }
            ],
            "premis:version": "0.9",
            "foaf:name": "fixity"
          },
          "premis:identifier": [
            {
              "rdf:value": "b81e5a90-4c2f-4d3b-9e6a-0f1d2c3b4a59",
              "opr:identifierOrigin": "opr:FromSourceSystem",
              "sdo:propertyID": "UUID"
            }
          ],
          "premis:outcome": "evo:suc",
          "premis:outcomeNote": "Computed SHA-256 matches the stored value.",
          "prov:endedAtTime": "2026-11-24T02:15:31Z",
          "prov:generated": [
            {
              "@type": "hashfn:sha256",
              "rdf:value": "76f28dd67bf455f8a9abd0984ca7c8cdb691112f1aac0026e60c01e6e2e63553"
            },
            {
              "dcterms:identifier": "fixity-2026-11-24/8841",
              "premis:fixity": [
                {
                  "@type": "hashfn:sha256",
                  "rdf:value": "a20baa2a971b88c6f28ec1f781171e2cf78d137b45c848d8adb17b9939985a71"
                }
              ],
              "prov:atLocation": "https://archive.example.org/logs/fixity-2026-11.csv"
            }
          ],
          "prov:wasAssociatedWith": {
            "@type": "premis:SoftwareAgent",
            "premis:identifier": [
              {
                "rdf:value": "Archivematica Storage Service/0.23",
                "opr:identifierOrigin": "opr:GeneratedOnImport",
                "sdo:propertyID": "software"
              }
            ],
            "premis:version": "0.23",
            "foaf:name": "Archivematica Storage Service"
          }
        }
      ]
    },
    "dcterms:format": {
      "@type": "dcterms:FileFormat",
      "premis:version": "6",
      "rdfs:label": "Tagged Image File Format",
      "skos:exactMatch": "http://www.nationalarchives.gov.uk/PRONOM/fmt/353"
    },
    "dcterms:isPartOf": {
      "@type": "dcmitype:Collection",
      "dcterms:title": "Registry office files, 1942-1945",
      "premis:identifier": [
        {"rdf:value": "EMA/1945-0412", "sdo:propertyID": "reference-code"},
        {"rdf:value": "registry-office-files-1942-1945", "sdo:propertyID": "atom-slug"}
      ],
      "opr:levelOfDescription": "series"
    },
    "dcterms:provenance": {
      "dcterms:identifier": "AIP 2a1c9e04-77b0-4f6c-9d1e-5c0a8b7d6e3f",
      "premis:fixity": [
        {
          "@type": "hashfn:sha256",
          "rdf:value": "4cb5506b97404b2bb879d6138f8ed8a927a79fae622165c4d0dc901462845860"
        }
      ],
      "prov:generatedAtTime": "2026-11-25T08:00:00Z",
      "prov:wasAttributedTo": {
        "@type": "premis:SoftwareAgent",
        "premis:identifier": [
          {
            "rdf:value": "Archivematica/1.17",
            "opr:identifierOrigin": "opr:GeneratedOnImport",
            "sdo:propertyID": "software"
          }
        ],
        "premis:version": "1.17",
        "foaf:name": "Archivematica",
        "sdo:url": "https://preservation.archive.example.org"
      },
      "opr:sourcePath": "METS.2a1c9e04-77b0-4f6c-9d1e-5c0a8b7d6e3f.xml"
    },
    "ebucore:hasMimeType": "image/tiff",
    "premis:fixity": [
      {
        "@type": "hashfn:sha256",
        "dcterms:creator": {
          "@type": "premis:SoftwareAgent",
          "premis:identifier": [
            {
              "rdf:value": "gami-hash/1.3.0",
              "opr:identifierOrigin": "opr:GeneratedOnImport",
              "sdo:propertyID": "software"
            }
          ],
          "premis:version": "1.3.0",
          "foaf:name": "gami-hash"
        },
        "rdf:value": "76f28dd67bf455f8a9abd0984ca7c8cdb691112f1aac0026e60c01e6e2e63553"
      },
      {
        "@type": "opr:sha3-256",
        "dcterms:creator": {
          "@type": "premis:SoftwareAgent",
          "premis:identifier": [
            {
              "rdf:value": "gami-hash/1.3.0",
              "opr:identifierOrigin": "opr:GeneratedOnImport",
              "sdo:propertyID": "software"
            }
          ],
          "premis:version": "1.3.0",
          "foaf:name": "gami-hash"
        },
        "rdf:value": "944057efbd4e881546b080b7226f056282d0774afe2c99853d9d6e043f522e00"
      }
    ],
    "premis:identifier": [
      {
        "rdf:value": "f3b1c2d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
        "opr:identifierOrigin": "opr:FromSourceSystem",
        "sdo:propertyID": "archivematica-file-uuid"
      },
      {
        "rdf:value": "EMA/1945-0412/7",
        "opr:identifierOrigin": "opr:FromSourceSystem",
        "sdo:propertyID": "reference-code"
      },
      {
        "rdf:value": "ark:/99999/fk4x07q2z",
        "opr:identifierOrigin": "opr:FromSourceSystem",
        "sdo:propertyID": "ark"
      }
    ],
    "premis:originalName": "EMA-1945-0412_0007.tif",
    "premis:size": "48211904",
    "opr:declaredMetadata": {
      "relative_path": "objects/1945-0412/EMA-1945-0412_0007.tif",
      "mtime_utc": "2014-05-12T09:31:07Z",
      "manifest_row": "7"
    },
    "opr:description": [
      {
        "dcterms:conformsTo": "http://purl.org/dc/terms/",
        "ebucore:hasMimeType": "application/ld+json",
        "rdfs:label": "Dublin Core description from the public catalogue",
        "prov:wasQuotedFrom": {
          "dcterms:identifier": "2014-031/7",
          "prov:atLocation": "https://archive.example.org/item/2014-031-7",
          "prov:generatedAtTime": "2026-11-25T08:02:11Z",
          "prov:wasAttributedTo": {
            "@type": "premis:SoftwareAgent",
            "premis:identifier": [
              {
                "rdf:value": "AtoM/2.8",
                "opr:identifierOrigin": "opr:GeneratedOnImport",
                "sdo:propertyID": "software"
              }
            ],
            "premis:version": "2.8",
            "foaf:name": "AtoM"
          }
        },
        "opr:content": {
          "@context": {"dcterms": "http://purl.org/dc/terms/"},
          "@id": "https://archive.example.org/item/2014-031-7",
          "dcterms:title": "Prisoner registration card, front",
          "dcterms:creator": "Camp registry office",
          "dcterms:created": "1944-03",
          "dcterms:description": "Registration card recording arrival and transfer.",
          "dcterms:extent": "1 card, 2 images",
          "dcterms:language": "de",
          "dcterms:subject": ["registration", "transfer"],
          "dcterms:rights": "No known copyright. Personal data: access on request.",
          "dcterms:isPartOf": "https://archive.example.org/series/registry-office-files-1942-1945"
        }
      },
      {
        "ebucore:hasMimeType": "application/json",
        "rdfs:label": "Restricted index of named persons (encrypted)",
        "opr:contentCommitment": {
          "rdf:value": "7900acf3c58e6dcc8be24d0568408d984ed92f7edc72961851280c60b506ceaa",
          "opr:canonicalization": "jcs",
          "opr:commitmentMethod": "hmac-sha256"
        },
        "opr:contentEncrypted": {
          "aad": "dXJuOnV1aWQ6NWIwYzdmMWUtMmE0My00YzllLTlkNWYtN2E2MWMwZTRiMjEy",
          "ciphertext": "1In7axmbEw8vcnhmRkd6zbdLnifPH_U8CUH5H2FUyxkLWvSD…",
          "iv": "U3DzFlun_umUaxtj",
          "protected": "eyJlbmMiOiAiQTI1NkdDTSIsICJ0eXAiOiAib3ByLWJsb2NrK2p3ZSJ9",
          "recipients": [
            {
              "encrypted_key": "_fK_WikOCsOU49D4IlcTBl9L…",
              "header": {
                "alg": "ECDH-ES+A256KW",
                "epk": {"crv": "X25519", "kty": "OKP", "x": "cRZcswScdgVXRazIZ8YcLYBTzyShUyjGszo0kzTjoGY"},
                "kid": "did:web:archive.example.org#key-agreement-1"
              }
            },
            {
              "encrypted_key": "RR5Hmkn-9TN0ZmmVOW8JDQgs…",
              "header": {
                "alg": "ECDH-ES+A256KW",
                "epk": {"crv": "X25519", "kty": "OKP", "x": "lnVb_zqXtTdzR6vJclv8oxnxhdqn0uLlLx-Z8pvOFCA"},
                "kid": "did:web:successor.example.net#key-agreement-1"
              }
            }
          ],
          "tag": "DD2KrrpWu9tS7tu3Op68uA"
        }
      },
      {
        "ebucore:hasMimeType": "application/pdf",
        "rdfs:label": "Donor correspondence (content withheld)",
        "opr:contentCommitment": {
          "rdf:value": "59a39700194e3efad2134e331893e5fd8a28a813dca8e96bc1b65945e7f4ad68",
          "opr:canonicalization": "bytes",
          "opr:commitmentMethod": "hmac-sha256"
        }
      }
    ],
    "opr:fileHash": "sha256:76f28dd67bf455f8a9abd0984ca7c8cdb691112f1aac0026e60c01e6e2e63553"
  },
  "opr:timestamp": [
    {
      "@id": "urn:uuid:0d1f1a52-7c5e-4f0e-8a51-3f6c2d9b7a01",
      "@type": "opr:OpenTimestampsProof",
      "dcterms:dateSubmitted": "2026-11-26T22:01:03Z",
      "opr:accuracy": "PT2H",
      "opr:anchorStatus": "opr:Complete",
      "opr:attestedTime": "2026-11-26T23:38:03Z",
      "opr:blockHeight": 977690,
      "opr:calendar": ["https://alice.btc.calendar.opentimestamps.org", "https://finney.calendar.eternitywall.com"],
      "opr:otsProof": "t79iOsfQwUcUJCNJDFTnEJx8AfL4a716PZ78VCX2…",
      "opr:reliesOn": ["opr:Bitcoin"],
      "opr:trustBasis": "opr:PublicBlockchain"
    },
    {
      "@id": "urn:uuid:8e7b6c11-93d4-4b7a-b0de-52a3a4f0c902",
      "@type": "opr:Rfc3161TimeStampToken",
      "dcterms:dateSubmitted": "2026-11-26T22:01:03Z",
      "prov:wasAttributedTo": {
        "premis:identifier": [
          {
            "rdf:value": "http://timestamp.sectigo.com/qualified",
            "opr:identifierOrigin": "opr:FromSourceSystem",
            "sdo:propertyID": "url"
          }
        ],
        "prov:actedOnBehalfOf": {
          "@type": "prov:Organization",
          "foaf:name": "Sectigo (Europe) SL",
          "sdo:addressCountry": "ES"
        },
        "foaf:name": "Sectigo Qualified Time Stamping Signer #3",
        "opr:policyOid": "0.4.0.2023.1.1",
        "opr:qualifiedClaim": true,
        "opr:trustedListSnapshot": {
          "opr:checkedAt": "2026-11-26T22:01:03Z",
          "opr:digest": "sha256:3657d6efcf9f1b1d926cd4b3b17d6e2de4edb4a50f924577972960929865d0a6",
          "opr:sequenceNumber": 190,
          "sdo:url": "https://tsl.digital.gob.es/TSL.xml"
        },
        "sdo:url": "http://timestamp.sectigo.com/qualified"
      },
      "opr:accuracy": "PT1S",
      "opr:anchorStatus": "opr:Complete",
      "opr:attestedTime": "2026-11-26T22:01:03Z",
      "opr:messageImprint": {
        "@type": "hashfn:sha256",
        "rdf:value": "fb1784f685ef7ca19fe8f69c259921ad1bd001f976c62d79ab46848d65442eeb"
      },
      "opr:reliesOn": ["opr:X509Pki", "opr:EuTrustedList"],
      "opr:timeStampToken": "MIIRpQYJKoZIhvcNAQcCoIIRljCCEZICAQMxDzAN…",
      "opr:trustBasis": "opr:QualifiedTrustService",
      "opr:validationData": {
        "opr:revocationEvidence": [
          {
            "@type": "opr:Crl",
            "prov:atLocation": "http://crl.sectigo.com/SectigoQualifiedTimeStampingCAR35.crl",
            "opr:digest": "sha256:e5b11b43f2c313be892048e22908c4efbab8b97d4edc7c5302406d1156ce48a5",
            "opr:issuedAt": "2026-11-26T20:42:57Z"
          }
        ]
      }
    },
    {
      "@id": "urn:uuid:3a9d4f77-1b2e-4c68-9f0a-6d5e4c3b2a10",
      "@type": "opr:Rfc3161TimeStampToken",
      "dcterms:dateSubmitted": "2026-11-26T22:01:03Z",
      "prov:wasAttributedTo": {
        "premis:identifier": [
          {
            "rdf:value": "http://ts.quovadisglobal.com/eu",
            "opr:identifierOrigin": "opr:FromSourceSystem",
            "sdo:propertyID": "url"
          }
        ],
        "prov:actedOnBehalfOf": {
          "@type": "prov:Organization",
          "foaf:name": "DigiCert Europe Netherlands B.V.",
          "sdo:addressCountry": "NL"
        },
        "foaf:name": "tsaeu2025rsa3.digicert.eu",
        "opr:policyOid": "1.3.6.1.4.1.8024.0.2000.6",
        "opr:qualifiedClaim": true,
        "sdo:url": "http://ts.quovadisglobal.com/eu"
      },
      "opr:accuracy": "PT0.997S",
      "opr:anchorStatus": "opr:Complete",
      "opr:attestedTime": "2026-11-26T22:01:03Z",
      "opr:messageImprint": {
        "@type": "hashfn:sha256",
        "rdf:value": "fb1784f685ef7ca19fe8f69c259921ad1bd001f976c62d79ab46848d65442eeb"
      },
      "opr:reliesOn": ["opr:X509Pki", "opr:EuTrustedList"],
      "opr:timeStampToken": "MIIYeQYJKoZIhvcNAQcCoIIYajCCGGYCAQMxDTAL…",
      "opr:trustBasis": "opr:QualifiedTrustService",
      "opr:validationData": {
        "opr:revocationEvidence": [
          {
            "@type": "opr:Crl",
            "prov:atLocation": "http://crl.digicert.eu/DigiCertQVG3TSEuropeRSA4096SHA2562025CA1.crl",
            "opr:digest": "sha256:2a4f36dce433178deb7676ab978e4b3c309cd0f2fbbad457ced393e5754aba12",
            "opr:issuedAt": "2026-11-26T10:51:00Z"
          }
        ]
      }
    }
  ],
  "sec:proof": {
    "@type": "opr:AttestationProof",
    "opr:authenticatorData": "JHRcZ0NJln1PJ3gSO45UKkjAFAVqonbcpfE74MPesYgFAAAAFw==",
    "opr:batchId": "urn:uuid:08653897-9945-4d29-abb9-0375b88415c7",
    "opr:clientDataJSON": "eyJ0eXBlIjoid2ViYXV0aG4uZ2V0IiwiY2hhbGxl…",
    "opr:merklePath": [
      {
        "opr:position": "right",
        "opr:siblingDigest": "4ec244bec773d0a24cb5db4f5304d94050ea886f38978ba8b0a33cea7c96d9c8"
      }
    ],
    "opr:merkleRoot": "c0eb9965365c20046dd518f1fefc540914733e2d2266b58312be3cf0d16757c0",
    "opr:publicKeyHex": "b13b5083ffdc750c8f51eaafda8f75944076f5234b3cfbed300916ee45b77dd7",
    "opr:signature": "ed25519:8e65b411646162e5c92e0245010f8d973b53eb4af85061e5b1561f7843c82a760afe86ea1ded0de52311150bec8735aee52308a818242777ac39908365c03211",
    "sec:created": "2026-11-26T21:57:03Z",
    "sec:verificationMethod": "did:web:archive.example.org#key-1"
  }
}
```

![The three treatments of a metadata block in Example A: public, encrypted and withheld.](assets/opr-v2.0.2/fig-09-three-treatments.svg)

*Figure 9.* The three treatments of a metadata block in Example A: public, encrypted and withheld.

### Example B. The context for the namespaced form

With namespaced keys the context declares the prefixes and says which values are identifiers, typed literals, lists, graphs or verbatim JSON. It defines no short names.

```json
{
  "@context": {
    "opr": "https://authenticmemory.org/ns/opr#",
    "prov": "http://www.w3.org/ns/prov#",
    "premis": "http://www.loc.gov/premis/rdf/v3/",
    "dcterms": "http://purl.org/dc/terms/",
    "sec": "https://w3id.org/security#",
    "foaf": "http://xmlns.com/foaf/0.1/",
    "sdo": "https://schema.org/",
    "rdf": "http://www.w3.org/1999/02/22-rdf-syntax-ns#",
    "rdfs": "http://www.w3.org/2000/01/rdf-schema#",
    "xsd": "http://www.w3.org/2001/XMLSchema#",
    "evt": "http://id.loc.gov/vocabulary/preservation/eventType/",
    "hashfn": "http://id.loc.gov/vocabulary/preservation/cryptographicHashFunctions/",
    "evo": "http://id.loc.gov/vocabulary/preservation/eventOutcome/",
    "arole": "http://id.loc.gov/vocabulary/preservation/eventRelatedAgentRole/",
    "dcmitype": "http://purl.org/dc/dcmitype/",
    "skos": "http://www.w3.org/2004/02/skos/core#",
    "ebucore": "http://www.ebu.ch/metadata/ontologies/ebucore/ebucore#",
    "dcterms:conformsTo": {"@type": "@id"},
    "prov:wasAttributedTo": {"@type": "@id"},
    "premis:size": {"@type": "xsd:nonNegativeInteger"},
    "opr:declaredMetadata": {"@type": "@json"},
    "opr:content": {"@type": "@json"},
    "opr:contentEncrypted": {"@type": "@json"},
    "premis:outcome": {"@type": "@id"},
    "prov:generatedAtTime": {"@type": "xsd:dateTime"},
    "prov:endedAtTime": {"@type": "xsd:dateTime"},
    "dcterms:date": {"@type": "xsd:date"},
    "prov:atLocation": {"@type": "@id"},
    "sdo:url": {"@type": "@id"},
    "skos:exactMatch": {"@type": "@id"},
    "sec:created": {"@type": "xsd:dateTime"},
    "sec:proof": {"@container": "@graph"},
    "sec:verificationMethod": {"@type": "@id"},
    "opr:merklePath": {"@container": "@list"},
    "opr:trustBasis": {"@type": "@id"},
    "opr:reliesOn": {"@type": "@id", "@container": "@set"},
    "opr:anchorStatus": {"@type": "@id"},
    "opr:identifierOrigin": {"@type": "@id"},
    "dcterms:dateSubmitted": {"@type": "xsd:dateTime"},
    "opr:attestedTime": {"@type": "xsd:dateTime"},
    "opr:accuracy": {"@type": "xsd:duration"},
    "opr:calendar": {"@type": "@id", "@container": "@set"},
    "opr:blockHeight": {"@type": "xsd:integer"},
    "opr:otsProof": {"@type": "xsd:base64Binary"},
    "opr:timeStampToken": {"@type": "xsd:base64Binary"},
    "opr:qualifiedClaim": {"@type": "xsd:boolean"},
    "opr:sequenceNumber": {"@type": "xsd:integer"},
    "opr:checkedAt": {"@type": "xsd:dateTime"},
    "opr:issuedAt": {"@type": "xsd:dateTime"},
    "opr:timestamp": {"@container": "@set"},
    "opr:description": {"@container": "@set"},
    "premis:identifier": {"@container": "@set"},
    "premis:fixity": {"@container": "@set"},
    "opr:revocationEvidence": {"@container": "@set"}
  }
}
```

- `opr:content`, `opr:declaredMetadata` and `opr:contentEncrypted` are verbatim JSON. Their inner member names belong to the institution or to the JWE standard and are not JSON-LD properties.
- A verifier bundles this context and the short-key context. It fetches neither.
- The short-key context for this draft is in `GRPv2.0.2-context.jsonld`, and the short-key form of the full record is in `GRPv2.0.2-example.json`.

### Example C. Anchors placed in the proof set

The Custodial Attestation Record sample puts the institution's signature and the time-stamp in one `sec:proof` array, following the W3C Data Integrity model of proof sets and proof chains. This example shows the first two anchors of Example A in that position. It is the layout this draft decided against.

```json
{
  "@context": {
    "opr": "https://authenticmemory.org/ns/opr#",
    "car": "https://authenticmemory.org/schema/car/v2#",
    "sec": "https://w3id.org/security#",
    "prov": "http://www.w3.org/ns/prov#",
    "foaf": "http://xmlns.com/foaf/0.1/",
    "sdo": "https://schema.org/",
    "xsd": "http://www.w3.org/2001/XMLSchema#",
    "sec:proof": {"@container": "@graph"},
    "sec:previousProof": {"@type": "@id"},
    "sec:verificationMethod": {"@type": "@id"},
    "sec:proofPurpose": {"@type": "@id"},
    "sec:created": {"@type": "xsd:dateTime"},
    "opr:trustBasis": {"@type": "@id"},
    "opr:reliesOn": {"@type": "@id"},
    "opr:anchorStatus": {"@type": "@id"},
    "opr:attestedTime": {"@type": "xsd:dateTime"},
    "sdo:url": {"@type": "@id"},
    "opr:otsProof": {"@type": "xsd:base64Binary"},
    "opr:timeStampToken": {"@type": "xsd:base64Binary"}
  },
  "@id": "https://authenticmemory.org/records/c9a4f7e2-3b81-4d0a-a71e-9f3c0b2d5e88",
  "@type": "car:CustodialAttestationRecord",
  "sec:proof": [
    {
      "@id": "urn:uuid:11111111-aaaa-4bbb-8ccc-000000000001",
      "@type": "sec:DataIntegrityProof",
      "sec:cryptosuite": "eddsa-jcs-2022",
      "sec:created": "2026-11-26T20:11:40Z",
      "sec:proofPurpose": "sec:assertionMethod",
      "sec:verificationMethod": "did:web:archive.example.org#key-1",
      "sec:proofValue": "z3U39QXhYoNP7GLn…cXJvEy"
    },
    {
      "@id": "urn:uuid:0d1f1a52-7c5e-4f0e-8a51-3f6c2d9b7a01",
      "@type": "opr:OpenTimestampsProof",
      "opr:trustBasis": "opr:PublicBlockchain",
      "opr:reliesOn": ["opr:Bitcoin"],
      "opr:anchorStatus": "opr:Complete",
      "opr:attestedTime": "2026-11-26T23:38:03Z",
      "opr:blockHeight": 977690,
      "opr:otsProof": "t79iOsfQwUcUJCNJDFTnEJx8AfL4a716PZ78VCX2…",
      "sec:previousProof": "urn:uuid:11111111-aaaa-4bbb-8ccc-000000000001"
    },
    {
      "@id": "urn:uuid:8e7b6c11-93d4-4b7a-b0de-52a3a4f0c902",
      "@type": "opr:Rfc3161TimeStampToken",
      "opr:trustBasis": "opr:QualifiedTrustService",
      "opr:reliesOn": ["opr:X509Pki", "opr:EuTrustedList"],
      "opr:anchorStatus": "opr:Complete",
      "opr:attestedTime": "2026-11-26T22:01:03Z",
      "opr:timeStampToken": "MIIRpQYJKoZIhvcNAQcCoIIRljCCEZICAQMxDzAN…",
      "prov:wasAttributedTo": {
        "foaf:name": "Sectigo Qualified Time Stamping Signer #3",
        "sdo:url": "http://timestamp.sectigo.com/qualified",
        "opr:policyOid": "0.4.0.2023.1.1"
      },
      "sec:previousProof": "urn:uuid:11111111-aaaa-4bbb-8ccc-000000000001"
    }
  ]
}
```

What the security vocabulary allows and does not allow here:

| Point | Finding |
|-------|---------|
| `sec:previousProof` | Links one proof to an earlier one. Using it from an anchor to the signature states that the anchor covers the signature. Its range and domain are `sec:Proof`, so each anchor is thereby also called a proof. |
| `sec:cryptosuite` | Defined only for a Data Integrity proof. An OpenTimestamps proof or a time-stamp token is not one, so the earlier `car-timestamp-2026` suite name is removed. |
| `sec:proofPurpose` | Must be a verification relationship, such as `sec:assertionMethod`. A time-stamping authority is not a verification method of the institution, so no purpose is stated on the anchors. |
| `sec:proofValue` | A multibase string. The anchors keep their own properties (`opr:otsProof`, `opr:timeStampToken`) instead. |
| A Merkle proof class | The vocabulary once had `MerkleProof2019`. It is now deprecated, so there is no current standard class to reuse for a batch-root signature. |

**Decision.** Anchors stay in `opr:timestamp` on the record, as in Example A. In a proof set, a general Data Integrity verifier meets entries that are not Data Integrity proofs and has no rule for them. Example C can be derived from a record for consumers that want it, but it should not be the stored form.

### Example D. A withdrawal notice

A notice that withdraws one record without replacing it. It is signed and anchored like a record. One of its two time-stamp entries is shown; the full notice is `GRPv2.0.2-withdrawal-example.json`.

```json
{
  "@context": "https://authenticmemory.org/schema/v2/namespaced",
  "@id": "urn:uuid:2f6a8c0e-1b3d-4f5a-9c7e-8d0b2a4c6e81",
  "@type": "opr:WithdrawalNotice",
  "dcterms:conformsTo": "opr:schema-v2",
  "rdfs:comment": "The record was issued for a scan of card 8, not card 7. A correct record has not yet been issued.",
  "prov:wasAttributedTo": "did:web:archive.example.org",
  "opr:commitment": {"opr:documentDigest": "sha256:00470ce73d9452f5e1c6f33a763040fc937bdb2b68f1080a297b76dd0e6eb410"},
  "opr:timestamp": [
    {
      "@id": "urn:uuid:6b1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f",
      "@type": "opr:Rfc3161TimeStampToken",
      "dcterms:dateSubmitted": "2026-11-26T22:01:04Z",
      "prov:wasAttributedTo": {
        "premis:identifier": [
          {
            "rdf:value": "http://timestamp.sectigo.com/qualified",
            "opr:identifierOrigin": "opr:FromSourceSystem",
            "sdo:propertyID": "url"
          }
        ],
        "prov:actedOnBehalfOf": {
          "@type": "prov:Organization",
          "foaf:name": "Sectigo (Europe) SL",
          "sdo:addressCountry": "ES"
        },
        "foaf:name": "Sectigo Qualified Time Stamping Signer #3",
        "opr:policyOid": "0.4.0.2023.1.1",
        "opr:qualifiedClaim": true,
        "opr:trustedListSnapshot": {
          "opr:checkedAt": "2026-11-26T22:01:04Z",
          "opr:digest": "sha256:3657d6efcf9f1b1d926cd4b3b17d6e2de4edb4a50f924577972960929865d0a6",
          "opr:sequenceNumber": 190,
          "sdo:url": "https://tsl.digital.gob.es/TSL.xml"
        },
        "sdo:url": "http://timestamp.sectigo.com/qualified"
      },
      "opr:accuracy": "PT1S",
      "opr:anchorStatus": "opr:Complete",
      "opr:attestedTime": "2026-11-26T22:01:06Z",
      "opr:messageImprint": {
        "@type": "hashfn:sha256",
        "rdf:value": "00470ce73d9452f5e1c6f33a763040fc937bdb2b68f1080a297b76dd0e6eb410"
      },
      "opr:reliesOn": ["opr:X509Pki", "opr:EuTrustedList"],
      "opr:timeStampToken": "MIIRowYJKoZIhvcNAQcCoIIRlDCCEZACAQMxDzAN…",
      "opr:trustBasis": "opr:QualifiedTrustService",
      "opr:validationData": {
        "opr:revocationEvidence": [
          {
            "@type": "opr:Crl",
            "prov:atLocation": "http://crl.sectigo.com/SectigoQualifiedTimeStampingCAR35.crl",
            "opr:digest": "sha256:e5b11b43f2c313be892048e22908c4efbab8b97d4edc7c5302406d1156ce48a5",
            "opr:issuedAt": "2026-11-26T20:42:57Z"
          }
        ]
      }
    }
  ],
  "opr:withdrawalReason": "wrong-file",
  "opr:withdraws": "urn:uuid:11aa22bb-33cc-44dd-88ee-99ff00aa11bb",
  "sec:proof": {
    "@type": "opr:AttestationProof",
    "opr:authenticatorData": "JHRcZ0NJln1PJ3gSO45UKkjAFAVqonbcpfE74MPesYgFAAAAGA==",
    "opr:clientDataJSON": "eyJ0eXBlIjoid2ViYXV0aG4uZ2V0IiwiY2hhbGxl…",
    "opr:publicKeyHex": "b13b5083ffdc750c8f51eaafda8f75944076f5234b3cfbed300916ee45b77dd7",
    "opr:signature": "ed25519:c9efc77df2e3947d05eac4859458bcd324495b77c4b0f288523881e4938aa8d5f3df41c0398fdef58a339a83a1dc1417e4d6af9665a250dc5797e9109b792782",
    "sec:created": "2026-11-26T22:01:04Z",
    "sec:verificationMethod": "did:web:archive.example.org#key-1"
  }
}
```

## 5. What the record proves

### Three senses of "proof"

| Sense | Meaning | Where it appears in a record |
|-------|---------|------------------------------|
| Mathematical | Follows by computation alone | A Merkle path: given the leaf and the path, the root follows |
| Cryptographic | Holds unless a stated assumption about an algorithm fails | A hash identifies exact bytes; a signature shows the key holder signed |
| Evidential | Persuades a reader or a court, and can be rebutted | A qualified time-stamp's legal presumption; a Bitcoin block time |

The word is used differently by the communities the record draws on:

| Community | Its word | For what |
|-----------|----------|----------|
| W3C security vocabulary | Proof | "A digital proof on serialized data": in practice, a signature |
| IETF (RFC 4998) | Evidence record | Hash trees and time-stamps kept to show data existed |
| eIDAS | Evidence, presumption | The legal effect of a time-stamp or seal |
| Archival diplomatics | Attestation, authentication | A custodian's formal statement about a document |

### The four proofs a record carries

| Proof | What it establishes | Checked by | Rests on | Sense |
|-------|--------------------|-----------|----------|-------|
| **Integrity** | The record is about a file with exactly these bytes | Hashing the file and comparing | SHA-256 | Cryptographic |
| **Attestation** | The holder of the named key signed this record: the file hash, the custody data and the metadata blocks | The signature | Ed25519; and, separately, that the key belongs to the institution, which rests on control of its domain | Cryptographic for the key; evidential for the institution |
| **Inclusion** | This record is one of the signed batch, and one of the stamped batch | The two Merkle paths | SHA-256 | Mathematical |
| **Existence in time** | The signed record existed no later than a stated time | Each anchor | Bitcoin proof of work; or a time-stamping authority's key, clock and supervision | Evidential, with a cryptographic core |

What a record does not prove:

| Statement | Status |
|-----------|--------|
| The custody history and the descriptive metadata are accurate | Declared by the custodian and signed; not checked by anyone |
| The file was unaltered before it was first hashed | Not proven. Imported fixity history is a declaration. |
| The content of the file is true, or was made by a named person | Not claimed |
| The institution is trustworthy | Not claimed |

![Three things are proven by cryptography and anchors. What happened before is declared by the custodian.](assets/opr-v2.0.2/fig-05-what-is-proven.svg)

*Figure 5.* Three things are proven by cryptography and anchors. What happened before is declared by the custodian.

### Is "proof record" a defensible name?

Yes, with a definition attached. It is defensible as "a record that carries proofs" and indefensible as "a proof that the file is authentic".

A definition that could be published with the name:

> A proof record is a custodian's signed statement about one file, carrying independently verifiable proofs of three things: which exact bytes the statement is about, which key signed it, and a time by which it existed.

| Alternative word | In its favour | Against it |
|------------------|---------------|------------|
| Attestation record | Exact for what the institution does; matches the Custodial Attestation Record | Says nothing of the parts a third party can verify |
| Evidence record | Accurate and modest | Already a term of art for RFC 4998 structures |
| Receipt | Used by the IETF for transparency-service statements | Suggests the service issued it, when the institution did |
| Certificate | Familiar | Implies an authority vouching for truth |
| Seal | Familiar from eIDAS | Covers the signature only |

All four names on the short list keep the words "proof record", so this definition and the two tables above should be published with whichever is chosen. In the verifier, name each proof by its kind and never show a bare "proven" or "authentic".

### Is `sec:proof` the right property?

What the security vocabulary says:

- `sec:proof` links a document to a graph that holds exactly one `sec:Proof`.
- `sec:Proof` is "a digital proof on serialized data".
- `sec:DataIntegrityProof` is the subclass that standard verifiers understand. It needs a registered cryptosuite, a multibase proof value and a proof purpose.

How the institution's signature compares:

| Test | Result |
|------|--------|
| Is it a digital proof on serialized data? | Yes. It is a signature over the canonical bytes of the record, through a Merkle root. |
| Is it a Data Integrity proof? | No. It is made by a WebAuthn hardware key over authenticator data and client data; it has no cryptosuite and its value is not multibase. |
| Does the `proof` object hold exactly one proof? | No. In the v1 layout it also holds the commitment and every anchor. |

So `sec:proof` fits the signature and does not fit the rest of what v1 puts under `proof`. In v1, the four proofs of the table above are bundled under a property meant for one of them.

| Option | Effect | Cost |
|--------|--------|------|
| A. Leave the v1 nesting | Nothing changes | The anchors are described as part of the signature proof |
| B. Move `commitment` and `timestamps` out of `proof` to a top-level `anchoring` member; type what remains as `opr:AttestationProof`, a subclass of `sec:Proof` | `proof` holds one proof, as the vocabulary expects. Anchors attach to the record. The JSON mirrors the four-proof table. | v2 nests differently from v1. A v2 reader already maps v1 records, so compatibility is unaffected. The canonical-form rules must name the new member. |
| C. Replace `sec:proof` with an `opr:` property | No risk of being taken for a Data Integrity proof | Loses the link to the W3C vocabulary for a thing that does fit its definition |
| D. Define and register a cryptosuite for the WebAuthn signature, or add a standard `eddsa-jcs-2022` signature beside it | Standard verifiers can check the institution's signature | A specification of its own; a second signature needs a second key ceremony |

**Decision: option B, implemented in this draft.** `proof` is typed `opr:AttestationProof` and holds the signature only; the commitment and anchors are in `anchoring`. Option D remains a later question.

## 6. Two points explained

### File fixity: one string or two parts

**What the record has.** The file's digest is one string, `"file_hash": "sha256:870d5b6f…"`. The algorithm name and the digest are joined by a colon. It maps to `opr:fileHash`.

**What PREMIS expects.** Fixity is recorded on the file as two separate values: the algorithm, from a controlled list, and the digest (Data Dictionary 1.5.2). As linked data, the file has a `premis:fixity` whose type is the hash function and whose value is the digest.

![The file digest in two forms](assets/opr-v2.0.2/fig-07-file-fixity.svg)

*Figure 7.* The file's digest as the v1 field holds it, and as the `fixity` list added in v2 records it.

**Why it matters.**

| Consequence | Detail |
|-------------|--------|
| A PREMIS tool finds no fixity on the file | It asks the file for `premis:fixity` and gets nothing, although the digest is there under another name |
| The algorithm cannot be queried | "Every record hashed with SHA-256" needs the string to be parsed; the algorithm is not linked to the Library of Congress term |
| Only one digest is possible | `file_hash` holds one value. A second digest in another algorithm, which the renewal plan will need, has nowhere to go. |
| The PREMIS claim is weaker | The one fixity statement that matters most is the one not expressed in PREMIS terms |

Nothing is insecure or lost. The issue is that the record's central fact is not findable by standard preservation tools.

**Why it cannot simply be changed.** `file_hash` is a v1 member and is inside the signed form, so it must stay as it is. A JSON-LD context cannot split one string into two values.

| Option | Effect |
|--------|--------|
| Keep the string only | Simple. Document the parsing rule. PREMIS tools remain blind to it. |
| Add an optional `fixity` list beside `file_hash`, each entry with `checksum_type` and `value`, mapped to `premis:fixity` | PREMIS tools find it; several algorithms are possible. One entry must equal `file_hash`, and the verifier must check that. |

**Decision: the `fixity` list is added.** Example A carries two entries, SHA-256 and SHA3-256, each naming the program that computed it.

### Withdrawal: saying a record should no longer be relied on

**What is meant.** A record cannot be changed or deleted after it is signed. Copies are held by the institution and by others, and the anchors are permanent. Sometimes a record needs to be taken out of use all the same:

- the wrong file was hashed, or the metadata was attached to the wrong file;
- the record contains something that should not have been published;
- the signing key is found to have been compromised;
- the institution no longer holds the file.

**What v1 allows.** A record can be replaced: a new record names the old one in `parent`, and the newest in the chain is the current one. That only works when there is a successor.

**What was missing.** There was no way to state "do not rely on record C" when nothing replaces it. PROV-O has the terms for this statement, `prov:wasInvalidatedBy` and `prov:invalidatedAtTime`, and the original design note said they would be used. But the record format had no member in which to write it. That was the meaning of "no key exists": a writer had no word for it and a verifier had nothing to read.

![Replace or withdraw](assets/opr-v2.0.2/fig-08-replace-and-withdraw.svg)

*Figure 8.* A replacement points back at the record it replaces. A withdrawal notice needs no successor.

**The withdrawal notice.** A withdrawal is itself a small signed and anchored document:

    {
      "@context": "https://authenticmemory.org/schema/v2",
      "type": "opr-withdrawal",
      "schema": "v2",
      "id": "urn:uuid:...",
      "custodian": "did:web:archive.example.org",
      "withdraws": "urn:uuid:<the record withdrawn>",
      "withdrawal_reason": "wrong-file",
      "note": "Free text for the reader.",
      "proof": { "type": "AttestationProof", "...": "the signature" },
      "anchoring": { "...": "commitment and anchors, as for a record" }
    }

| Member | Rule |
|--------|------|
| `withdraws` | The identifier of exactly one record of the same custodian |
| `withdrawal_reason` | One of `wrong-file`, `wrong-metadata`, `published-in-error`, `key-compromise`, `no-longer-held`, `other` |
| `note` | Optional free text. It is public. |
| Time of withdrawal | The earliest attested time among the notice's anchors |

As linked data the notice states `opr:withdraws` the record. A reader may conclude from it that the record was invalidated, in the PROV-O sense, at the time of withdrawal. Example D shows a notice in full.

**What it cannot do.**

| Limit | Consequence |
|-------|-------------|
| A reader holding only the old record cannot know it was withdrawn | Withdrawals must be discoverable: in the record index, and in the institution's own published list |
| The old record's proofs stay valid | A withdrawal is a statement about reliance. It does not undo the fact that the record was signed and dated. |
| A compromised key could sign a false withdrawal | The rule for who may withdraw, and with which key, must tie to the institution's key history |
| The institution may no longer exist | Someone else, such as a successor or Authentic Memory, would need a defined right to mark records. The design note left this open. |

## 7. Decisions

### Taken and implemented

| # | Question | Outcome |
|---|----------|---------|
| D1 | Identifiers for events and agents | Both required. Imported where the source has one, generated and marked where it has none (F15, F20). |
| D2 | `premis:fixity` on the file | Added as a `fixity` list (F17) |
| D3 | Format | Media type kept; format node with version and registry link added (F19) |
| D4 | File identifier | Required on every record (F18) |
| D5 | Where `premis:fixity` may be used | On files only (F21) |
| D6 | A fixity check's computed digest | Kept, documented as this format's practice (F27) |
| D7 | Withdrawal | Withdrawal notice defined (F26) |
| D8 | What the bundle is | The timestamp form. Anchors are evidence about it (F16). |
| D9 | Claim about PREMIS | "Uses PREMIS terms"; no conformance claim yet (F28) |
| D10 | SHA-3 | `opr:` terms defined (F25) |
| D11 | `rdf:value` for digest and identifier values | Kept. The PREMIS OWL guidelines prescribe it. |
| D12 | Migration and replication | Migration removed. Replication kept: it concerns the same bytes (F22). |
| D13 | Operator of an authority | An organisation node (F23) |
| D14 | Unverified claims | Two of three confirmed by the PREMIS OWL guidelines. The `warning` outcome value is still unchecked. |
| D15 | Text value for the media type | Kept, under `ebucore:hasMimeType` (F19) |
| D16 | `sec:proof` | Kept for the signature only (F16) |
| D17 | `originalName` | Kept. It is defined here as the file's name in the source system at export. |
| | Which form is signed | The short-key form |
| | Namespace | `opr:` at `https://authenticmemory.org/ns/opr#` |
| | Certificate and revocation data | Certificates travel in the token. Revocation evidence is recorded by digest and location, with the full data in a batch anchor set. |
| | Encrypted block | Optional, with a mandatory commitment (F24). It should be off by default per institution. |
| | Accuracy of a Bitcoin anchor | Two hours |

### Still open

| Question | Why it is open |
|----------|----------------|
| The name of the record | Four candidates are on the short list. The vocabulary and context use `opr:` and the record still carries the type string `gami-proof`. Both follow from the name. |
| The `warning` outcome value | It is in the context from the earlier draft. The PREMIS Dictionary names success, partial success and failure. The Library of Congress list needs checking. |
| Key wrapping for encrypted blocks | The tested example wraps keys with X25519, which is not safe for decades. A symmetric or post-quantum alternative must be chosen before the option is switched on. |
| Who may withdraw, and how withdrawals are found | A notice must be tied to the institution's key history, and must be discoverable by a reader who holds only the old record. Neither is defined. |
| Generated agent identifiers | Formed from name and version. A shared registry of systems would be better, if one is adopted. |
| How `opr:` relates to the `car:` vocabulary | The Custodial Attestation Record sample defines similar terms. Merge or map before publication. |
| PREMIS conformance level | Needs an assessment against the PREMIS Conformance Statement, which is not among the sources |
| A registered signature suite | Option D of section 5: a cryptosuite for the WebAuthn signature, or a standard signature beside it |
| The v2.0.1 specification | Its requirements and acceptance scenarios describe the 2.0.1 layout and need updating to this draft |

## Files

| File | Content |
|------|---------|
| `GRPv2.0.2.md` | This document |
| `GRPv2.0.2-context.jsonld` | The short-key context |
| `GRPv2.0.2-schema.json` | JSON Schema: v1 record, v2 record, anchor set, withdrawal notice, dual-anchor profile |
| `GRPv2.0.2-example.json` | The full example record in the short-key form |
| `GRPv2.0.2-withdrawal-example.json` | The full withdrawal notice |
| `assets/opr-v2.0.2/` | The nine figures, as SVG. Rebuild with `python3 scripts/build_opr_figures.py`. |
| `../vocabularies/` | The five source vocabularies the review used |
| `GPRv1/` | The v1 samples and code walkthrough |

## Sources

- Library of Congress, PREMIS 3 Ontology, `references/vocabularies/PREMIS-3-Ontology-LC-Linked-Data.pdf`.
- PREMIS Editorial Committee, PREMIS Data Dictionary for Preservation Metadata, version 3.0, `references/vocabularies/premis-3-0-final.pdf`.
- W3C, PROV-O: The PROV Ontology (2013), `references/vocabularies/PROV-O_ The-PROV-Ontology-2013.pdf`.
- DCMI Usage Board, DCMI Metadata Terms (2020-01-20), `references/vocabularies/DCMI-Metadata-Terms-2020.pdf`.
- W3C, Security Vocabulary 2.0 (2025-03-25), `references/vocabularies/W3C-Security-Vocabulary.pdf`.
- PREMIS Editorial Committee, Guidelines for using the PREMIS Version 3 OWL Ontology, version 2 (26 April 2022), https://www.loc.gov/standards/premis/ontology/pdf/premis3-owl-guidelines-20220426.pdf
- [A Second Timestamp Anchor for the GPR](../../reports/Anchoring-alternatives/authenticmemory-anchoring-alternatives.md), version 2, sections 6 to 9.
- [OAPR v1 specification](../../reports/GPRv2/gpr-v2.0.1.md) and [Open Proof Record vocabulary](../../reports/GPRv2/open-proof-record-vocabulary.md).
