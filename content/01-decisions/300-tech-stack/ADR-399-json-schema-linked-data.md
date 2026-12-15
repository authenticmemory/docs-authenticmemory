---
version: 0.1
modified: 2026-12-14
---
# JSON Schema and JSON-LD for the Open Archival Proof Record
Architectural Decision Record (ADR) **399**

## Description

Define the shape of the Open Archival Proof Record (OAPR) with a JSON Schema and its meaning with a JSON-LD 1.1 context. Sign and verify the record as plain short-key JSON, so that neither standard is ever on the verification path.

## Status

Accepted

## Context / Requirement Reference

OAPR v1 replaces GPR v1, the record the Authentic Memory service first wrote.

- **Independent verifiers and auditors** need a frozen specification and a published JSON Schema so they can reproduce every check with open tools.
- **Linked-data consumers** (catalogues, aggregators, PREMIS and PROV tools) need a context that resolves and is accurate, so a record expands to the same facts its JSON states.


### GPR v1's context drifted from code.

The live context at `/schema/v1` defines 25 terms, and only 10 match keys the code writes. Expanding a real v1 record as linked data keeps 6 of its 76 values.

- **The portal signs whatever its record builder produces.** Nothing validates a record before signing.

## Decision

- **Include JSON Schema and JSON-LD validation** as mandatory steps in proof verification.
- **Two standards, two jobs.** JSON Schema states what a valid record looks like: required and allowed keys, types, codes and value patterns. A JSON-LD context states what each key means, by mapping it to a property in a shared vocabulary. Neither stands in for the other.
- **The JSON-LD context follows these rules:**
  - its terms are scoped and `@protected`, so one record cannot redefine another's keys.
  - vocabularies are reused before any new term is coined, and each is used within its published definitions. PROV-O covers entity, activity and agent. PREMIS 3 with the Library of Congress vocabularies covers file, event, fixity, identifier and format. DCMI, EBU Core, SKOS, FOAF and schema.org cover the rest, and the W3C Security vocabulary covers the proof;
  - the record's own namespace adds only record, proof, commitment and anchor terms. 
  - `@list` is used where order matters (Merkle paths, certificate chains) and `@set` elsewhere. `@json` keeps quoted source metadata byte-exact.
- **Published once, then frozen.** The schema and the context each get a stable, versioned address under `authenticmemory.org`. That address must resolve before the first OAPR record is signed. A published version never changes, and its SHA-256 is recorded beside it. The record's version is carried by its context address.
- **Bundled, never fetched.** Every validator and verifier ships its own copy of the schema and the context, pinned by digest. An unknown context address means "format not recognised". It is neither a failure nor a reason to fetch.
- **Four validation stages in one shared package,** `@authenticmemory/oapr-validate`, written in TypeScript with Ajv (2020-12) and `jsonld`:
  1. JSON: the record parses, is UTF-8 and has no duplicate keys;
  2. JSON Schema: shape;
  3. consistency: values that must agree with each other, which JSON Schema cannot compare, such as `file_hash` and its SHA-256 fixity entry;
  4. JSON-LD: the record expands against the bundled context with no key dropped and every name known to the vocabulary.

  Every rule has a stable number (`OAPR-S-nnn` for schema rules, `OAPR-C-nnn` for consistency rules) and one passing and one failing test vector.
- **Where each stage runs:**
  - stages 1 to 3 block signing: a batch that holds a record that fails is not offered to the hardware key;
  - at verification the same stages are advisory: a finding is shown as a warning and never changes the signature or timestamp result;
  - stage 4 runs in CI and in `gami-verify inspect`, outside the signing and verification paths.

## Rationale

- **Each standard catches what the other cannot.** JSON Schema knows nothing about meaning, and JSON-LD checks nothing about shape. In the namespaced form, a misspelt name such as `oapr:fileHsh` does not fail: it becomes a new property that looks valid. Only a closed schema rejects it.
- **The signed bytes are JSON, not a graph.** Many different JSON files expand to the same statements. A record that puts one identifier in an array, or a size as a number, means the same thing as linked data but has different signed bytes. The schema governs the bytes, so it must be the rule that writers follow.
- **Verification stays small and durable.** A JSON-LD processor is a large dependency, and a context fetched over the network could fail or change. Keeping both out of verification means a record stays checkable when the context address is gone.
- **Shared vocabularies make records useful beyond Authentic Memory.** Archives already describe files, events and fixity in PREMIS and provenance in PROV-O. A record that expands to those terms can be merged with an archive's own catalogue without a custom crosswalk.
- **One package means one answer.** The portal and the CLI verifier already each have their own canonicaliser with no shared test vectors. Validation would be a second instance of that risk, so it is written once.
- **Errors reach the writer early.** A format error is the writer's problem. It is shown at import and before signing, in the words of the writer's own data. A reader who only wants to know whether a file is authentic never sees a schema error presented as a broken seal.

## Assumptions

- Ajv and `jsonld` remain maintained, or can be replaced by another conforming JSON Schema 2020-12 validator and JSON-LD 1.1 processor without changing the rules.
- The vocabularies the context maps to (PROV-O, PREMIS 3, DCMI, EBU Core, SKOS, schema.org, W3C Security) keep their IRIs stable.
- Records already issued as GPR v1 are not re-signed. Repairing the v1 context at `/schema/v1` changes no signed byte, and that repair is a separate decision.

## Alternatives Considered

- **JSON-LD only, with no JSON Schema.** Rejected: in testing it caught 1 of 10 damaged records, and it cannot express a required key, a pattern or a length.
- **JSON Schema only, with no context.** Rejected: it leaves linked-data consumers with nothing to expand, which is the GPR v1 problem made permanent.
- **Signing the linked-data form,** with RDF canonicalisation as in W3C Data Integrity proofs. Rejected: verification would then depend on a JSON-LD processor and on reaching or bundling every context. The institution's WebAuthn signature is also not a Data Integrity proof, so the draft types it `opr:AttestationProof`, a subclass of `sec:Proof`. A registered cryptosuite for it, or a standard `eddsa-jcs-2022` signature beside it, remains a later question.
- **Fetching the context and schema at check time.** Rejected: the draft context address returned 404 on testing.
- **Graph validation with SHACL or ShEx** in place of JSON Schema. Not recorded as evaluated. It checks the statements and not the signed bytes, so it would miss the same shape errors that JSON-LD misses.
- **XML with PREMIS XML and an XSD schema.** Not recorded as evaluated. The record, its canonical form and its tooling are JSON throughout. XML is considered a retired format.
