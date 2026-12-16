---
version: 1.3
modified: 2026-12-16
---
# OAPR v1 JSON-LD context

The approved JSON-LD context for the Open Archival Proof Record ([ADR-120](../ADR-120-OAPR.md)). It tells a linked-data tool what each name in a record means, so that a record can be merged with catalogue, preservation and provenance data.

| | |
|---|---|
| Download | [oapr-v1-schema.jsonld](./oapr-v1-schema.jsonld) |
| Address | `https://authenticmemory.org/ns/oapr/v1/oapr.jsonld` |
| Published | Live since 16 December 2026 (UTC) |
| SHA-256 | `5baaaf6346336cdc037945ba38dd4f289f47df32b76b780ee6ec86c575378b0a` |
| Own namespace | `oapr:` at `https://authenticmemory.org/ns/oapr#`, defined in the [vocabulary](https://authenticmemory.org/ns/oapr) |
| Version | JSON-LD 1.1 |
| Licence | Apache-2.0 |

The context is not needed to verify a record. Signatures and timestamps are checked over the record's JSON. The context also does not say which members are required or what form they take; the [JSON Schema](./01-schema.md) does.

## Vocabularies

Property names in a record are already namespaced, such as `premis:size`. The context therefore has two jobs: it binds each prefix to its vocabulary, and it gives the type of values that are not plain text.

| Prefix | Vocabulary | Used for |
|--------|------------|----------|
| `oapr` | The record's own terms | Record, proof, commitment, timestamps and disclosures |
| `prov` | W3C PROV-O | Custodian, events, sources and revisions |
| `premis` | PREMIS 3 | Fixity, size, identifiers, outcomes and software agents |
| `evt`, `evo`, `hashfn`, `arole` | Library of Congress preservation vocabularies | Event types, event outcomes, hash functions and agent roles |
| `dcterms`, `dcmitype` | Dublin Core | Format, dates, titles and collections |
| `sec` | W3C Security Vocabulary | The proof and its verification method |
| `ebucore` | EBU Core | Media type |
| `foaf`, `sdo`, `skos` | FOAF, schema.org and SKOS | Names, web addresses and registry links |
| `rdf`, `rdfs`, `xsd` | RDF, RDF Schema and XML Schema | Values, labels and data types |

## How values are read

| Treatment | Applies to | Reason |
|-----------|------------|--------|
| Verbatim JSON (`@json`) | `oapr:content`, `oapr:declaredMetadata`, `oapr:contentEncrypted` | The institution's metadata and the encrypted content are carried unchanged, not interpreted |
| Ordered list (`@list`) | `oapr:merklePath`, `oapr:certificate` | Order matters |
| Unordered set (`@set`) | `premis:fixity`, `premis:identifier`, `oapr:description`, `oapr:timestamp`, `oapr:reliesOn`, `oapr:calendar`, `oapr:revocationEvidence` and `oapr:disclosedMember` | One value and several values read the same way |
| Graph (`@graph`) | `sec:proof` | Statements about the proof stay apart from statements about the record |
| Link (`@id`) | The custodian, the record a disclosure refers to, verification method, outcomes, trust basis and others | The value identifies something; it is not text |
| Typed value | Dates, times, sizes, base64 data such as salts, and others | The value has an XML Schema data type |

## The context

```json file=oapr-v1-schema.jsonld
```
