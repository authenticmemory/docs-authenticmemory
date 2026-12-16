---
version: 0.1
modified: 2026-12-14
---
# OAPR v1 JSON-LD context

[OAPR-v1-context.jsonld](./OAPR-v1-context.jsonld) states what each key of a record means. It maps every short key to a property in a shared vocabulary, so that a linked-data tool can read a record as statements about a file, its custody and its proofs. The decision to use it is [ADR-399](../../300-tech-stack/ADR-399-json-schema-linked-data.md).

| | |
|---|---|
| Record's context address | `https://authenticmemory.org/schema/v2` (returned 404 on 14 December 2026) |
| JSON-LD version | 1.1 (`"@version": 1.1`) |
| Protected terms | Yes (`"@protected": true`): a record cannot redefine a term |
| Prefixes | 17 |
| Terms | 159 |
| Own namespace | `opr:` at `https://authenticmemory.org/ns/opr#` |

## Two forms, one meaning

| Form | Example | Use |
|------|---------|-----|
| Short keys | `"file_hash"`, `"timestamps"`, `"ended_at"` | The form that is signed and stored. It is a superset of GPR v1. |
| Namespaced | `"opr:fileHash"`, `"opr:timestamp"`, `"prov:endedAtTime"` | The same record as a linked-data tool sees it |

This context maps the short keys. Both forms were tested to give identical statements.

**Verification never uses the context.** A record is signed and checked over its short-key JSON, canonicalised with JCS. The context is a reading of those bytes. A verifier bundles the context and never fetches it.

## Vocabulary layers

![The three layers of vocabulary. Each layer only specialises the one below it.](../assets/opr-v2.0.2/fig-03-layers.svg)

*Figure 1.* The three layers of vocabulary. Each layer only specialises the one below it.

| Prefix | Vocabulary | Covers |
|--------|------------|--------|
| `prov:` | W3C PROV-O | Entity, activity and agent: who did what, and what was used and generated |
| `premis:` | PREMIS 3 | File, fixity, identifier, size, event outcome |
| `evt:`, `evo:`, `hashfn:`, `arole:` | Library of Congress preservation vocabularies | Event types, event outcomes, hash functions, agent roles |
| `dcterms:`, `dcmitype:` | DCMI Metadata Terms and Type Vocabulary | Format, collection, title, identifiers, dates |
| `sec:` | W3C Security Vocabulary | The proof, its creation time, the signing key |
| `ebucore:` | EBU Core | Media type |
| `foaf:`, `sdo:`, `skos:`, `rdfs:`, `rdf:` | FOAF, schema.org, SKOS, RDF Schema, RDF | Names, URLs, country, registry links, labels, values |
| `opr:` | The record's own namespace | Record, proof, commitment and anchor terms that no other vocabulary has |

Of the 159 terms, 79 map to `opr:`. Most of those are anchor and signature details and enumeration values, such as the trust bases and anchor statuses.

## How the context reads a record

| Short key | Maps to | Notes |
|-----------|---------|-------|
| `custodian` | `prov:wasAttributedTo` | The institution's DID |
| `subject` | `opr:subject` | The file |
| `file_hash` | `opr:fileHash` | Kept from GPR v1 |
| `fixity` | `premis:fixity` | A set; each entry typed by its hash function |
| `identifiers` | `premis:identifier` | A set |
| `size_bytes` | `premis:size` | `xsd:nonNegativeInteger` |
| `format`, `format_detail` | `ebucore:hasMimeType`, `dcterms:format` | Media type, and a format node linked to a registry such as PRONOM |
| `custody` | `@nest` | A grouping key with no meaning of its own |
| `events` | `@reverse` of `prov:used` | Each event states that it used the file |
| `descriptions` | `opr:description` | A set of metadata blocks |
| `content`, `content_encrypted`, `metadata` | `@json` | Verbatim JSON: inner keys belong to the institution or to JWE and are not read as properties |
| `proof` | `sec:proof` with `@graph` | The proof is a graph of its own |
| `created`, `key_id` | `sec:created`, `sec:verificationMethod` | |
| `anchoring` | `@nest` | The commitment and anchors attach to the record itself |
| `commitment`, `timestamps` | `opr:commitment`, `opr:timestamp` | |
| `merkle_path`, `renewals` | `@list` | Order matters |
| `ots_data`, `token` | `opr:otsProof`, `opr:timeStampToken` | `xsd:base64Binary` |
| `trust_basis`, `relies_on`, `status` | `opr:trustBasis`, `opr:reliesOn`, `opr:anchorStatus` | Values are terms, such as `public-blockchain` → `opr:PublicBlockchain` |
| `parent` | `prov:wasRevisionOf` | |
| `withdraws` | `opr:withdraws` | |

## Vocabulary review

The 2.0.2 draft checked every borrowed term against its source: the PREMIS 3 ontology and Data Dictionary, the PREMIS OWL guidelines, W3C PROV-O, DCMI Metadata Terms and the W3C Security Vocabulary. The context reflects the corrections and decisions below.

### Corrections

| # | Finding | Source | Change |
|---|---------|--------|--------|
| F1 | `premis:size` has range non-negative integer; it was typed integer | PREMIS 3 ontology, `size` | Retyped |
| F2 | `prov:startedAtTime` and `prov:endedAtTime` have range `xsd:dateTime`. They were untyped, and date-only values such as an accession date cannot be a date-time. | PROV-O; PREMIS Data Dictionary 2.3 | Both typed; date-only values move to `ended_on` (`dcterms:date`) |
| F3 | `prov:atLocation` is an object property; string values were used | PROV-O | Value must be an IRI; other paths use `path` |
| F4 | The range of `sec:proof` is a proof graph that holds one proof | Security Vocabulary | `proof` declared as a graph container |
| F5 | `sec:created` is defined as the creation time of a proof | Security Vocabulary | Used for `created` |
| F6 | The record carried no custodian, only a key identifier | PROV-O, attribution | `custodian` added |
| F7 | Agent nodes had no type; PREMIS expects one | PREMIS 3 ontology; Data Dictionary 3.3 | Systems and programs typed `premis:SoftwareAgent` |
| F8 | `opr:sourceExport` said a 2014 file was derived from a 2026 export | PROV-O | On the file: `dcterms:provenance`. On a block: `prov:wasQuotedFrom`. |
| F9 | `opr:attestedTime` was declared a kind of `prov:generatedAtTime`, which does not hold for a Bitcoin block time | PROV-O | Declaration removed |
| F10 | Event detail was being put into the outcome note | PREMIS Data Dictionary 2.4, 2.5 | `detail` added, mapped to `premis:note` |
| F11 | The collection node had no type | DCMI Type Vocabulary | Optional type `dcmitype:Collection` |
| F12 | `source_system` was described as the system holding the record of an event, which is not a PROV-O role | PROV-O | Now the system in which the event was carried out |
| F13 | `sec:cryptosuite` and `sec:proofPurpose` were used on time-stamp entries | Security Vocabulary | Removed from anchors |
| F14 | Three statements about PREMIS and PROV-O in earlier documents were too strong | PREMIS Data Dictionary | Wording corrected |
| F15 | A PREMIS event must have an identifier with a type and a value | PREMIS Data Dictionary 2.1 | Every event carries `identifier`, imported or generated, with its origin stated |

### Decisions

| # | Decision | Change |
|---|----------|--------|
| F16 | `proof` holds the signature only | Commitment and anchors move to `anchoring`; the proof is typed `opr:AttestationProof`, a subclass of `sec:Proof` |
| F17 | The file carries `premis:fixity` | `fixity` list beside `file_hash`; `computed_by` (`dcterms:creator`) names the program |
| F18 | Every record carries a file identifier | `identifiers` on the file, required |
| F19 | Format is more than a media type | `format_detail`: a `dcterms:FileFormat` with label, version and a `skos:exactMatch` registry link |
| F20 | Agents are identified | `identifier` required on systems and programs |
| F21 | `premis:fixity` only on files | `export_checksum` restricted to exports and source records that are files |
| F22 | No migration events | `migration` removed: a migrated file is a different object with its own record |
| F23 | The operator of an authority is an organisation | `operator` is a node with a name and a country |
| F24 | Encrypted blocks are allowed, with a commitment | `content_encrypted` added; the schema requires `content_commitment` with it |
| F25 | SHA-3 has terms | `opr:sha3-256`, `opr:sha3-512`, locally defined as the PREMIS guidelines allow |
| F26 | A record can be withdrawn | Withdrawal notice |
| F27 | A fixity check keeps the digest it computed | Kept through `prov:generated` |
| F28 | The record says it uses PREMIS terms | No conformance claim until assessed against the PREMIS Conformance Statement |

### What the review confirmed

- `prov:wasRevisionOf`, `prov:wasAttributedTo`, `prov:generatedAtTime`, `prov:used` and `prov:generated` are used within their stated domains and ranges.
- Writing events under the file with `@reverse` produces the real `prov:used` statement.
- `prov:Bundle` is a defensible class for the record.
- `premis:Event`, `premis:Object` and `premis:Agent` are subclasses of the PROV-O classes.
- `premis:originalName`, `premis:outcome`, `premis:outcomeNote` and `premis:identifier` are used correctly.
- The Dublin Core terms are used within their definitions.
- A digest is attached to its fixity node with `rdf:value`, as the PREMIS OWL guidelines prescribe.

## Why the proof is not a Data Integrity proof

`sec:proof` fits the institution's signature: it is a digital proof on serialised data. It is not a `sec:DataIntegrityProof`, which needs a registered cryptosuite, a multibase value and a proof purpose. The signature is made by a WebAuthn hardware key over authenticator data and client data. So the proof is typed `opr:AttestationProof`, a subclass of `sec:Proof`, and the anchors stay out of `sec:proof`, which holds exactly one proof. Putting the anchors in a Data Integrity proof set was considered and rejected: a general verifier would meet entries it has no rule for. A registered cryptosuite for the WebAuthn signature remains an open question.
