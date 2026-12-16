---
version: 0.3
modified: 2026-12-15
---
# JSON Schema and JSON-LD for the Open Archival Proof Record
Architectural Decision Record (ADR) **399**

## Description

Define the shape of the Open Archival Proof Record (OAPR) with a JSON Schema and its meaning with a JSON-LD 1.1 context. Sign the record as plain JSON, with its namespaced names exactly as written. Verifiers check every record against both standards, but signatures and timestamps never depend on either.

## Status

Accepted. Applied in the approved OAPR v1.0 documents ([ADR-120](../200-proof-record/ADR-120-OAPR.md)).

## Context / Requirement Reference

[OAPR v1](../200-proof-record/ADR-120-OAPR.md) replaces [GPR v1](../200-proof-record/ADR-100-GPR.md), the record the Authentic Memory service first wrote.

- **Independent verifiers and auditors** need a frozen specification and a published JSON Schema so they can reproduce every check with open tools.
- **Linked-data consumers** (catalogues, aggregators, PREMIS and PROV tools) need a context that resolves and is accurate, so a record expands to the same facts its JSON states.


### GPR v1's context drifted from code.

The live context at `/schema/v1` defines 25 terms, and only 10 match keys the code writes. Expanding a real v1 record as linked data keeps 6 of its 76 values.

- **The portal signs whatever its record builder produces.** Nothing validates a record before signing.

## Decision

- **Include JSON Schema and JSON-LD validation** as mandatory steps in proof verification. The result is reported on its own line. It never changes the result of a signature or timestamp check.
- **Validate before signing too.** A record that fails is not signed, because a signed record cannot be corrected in place.
- **One form, signed as written.** A record uses namespaced names such as `oapr:fileHash` and `premis:size`. These are the names that are signed, stored, validated and expanded. There is no separate short-key form.
- **Two standards, two jobs.** JSON Schema states what a valid record looks like: required and allowed keys, types, codes and value patterns. It is closed, so an unknown name is an error. A JSON-LD context states what each name means, by binding its prefix to a shared vocabulary and giving the type of its value. Neither stands in for the other. The approved documents are the [JSON Schema](../200-proof-record/OAPR-v1.0/01-schema.md) and the [JSON-LD context](../200-proof-record/OAPR-v1.0/02-context.md).
- **The JSON-LD context follows these rules:**
  - a record names one context, at one fixed address. The schema rejects any other value, so a record cannot add a context of its own or redefine a name;
  - vocabularies are reused before any new term is coined, and each is used within its published definitions. PROV-O covers entity, activity and agent. PREMIS 3 with the Library of Congress vocabularies covers file, event, fixity, identifier and format. DCMI, EBU Core, SKOS, FOAF and schema.org cover the rest, and the W3C Security vocabulary covers the proof;
  - the record's own namespace adds only what they lack, mainly record, proof, commitment and timestamp terms;
  - `@list` is used where order matters (Merkle paths, certificate chains) and `@set` where a property may repeat. `@json` keeps quoted source metadata and encrypted content as they are.
- **Published once, then frozen.** The schema and the context each get a stable, versioned address under `authenticmemory.org`. That address must resolve before the first OAPR record is signed. A published version never changes, and its SHA-256 is recorded beside it. The record's version is carried by its context address.
- **Bundled, never fetched.** Every validator and verifier ships its own copy of the schema and the context, pinned by digest. An unknown context address means "format not recognised". It is neither a failure nor a reason to fetch.


## Rationale

- **Each standard catches what the other cannot.** JSON Schema knows nothing about meaning, and JSON-LD checks nothing about shape. To JSON-LD, a misspelt name such as `oapr:fileHsh` is not a mistake: it becomes a new property that looks valid. Because OAPR signs namespaced names, the closed schema is essential. It rejects the misspelling.
- **One form leaves nothing to drift.** With no short-key form to translate, the names that are signed are the names a linked-data tool reads. GPR v1 relied on a context to map its keys, and that mapping fell out of step.
- **The signed bytes are JSON, not a graph.** Many different JSON files expand to the same statements. A record that puts one identifier in an array, or a size as a number, means the same thing as linked data but has different signed bytes. The schema governs the bytes, so it must be the rule that writers follow.
- **The proof checks stay small and durable.** A JSON-LD processor is a large dependency, and a context fetched over the network could fail or change. Signatures and timestamps are checked over JSON bytes alone, so they can still be checked without either standard, or when the context address is gone.
- **Shared vocabularies make records useful beyond Authentic Memory.** Archives already describe files, events and fixity in PREMIS and provenance in PROV-O. A record that expands to those terms can be merged with an archive's own catalogue without a custom crosswalk.
- **One package means one answer.** The portal and the CLI verifier already each have their own canonicaliser with no shared test vectors. Validation would be a second instance of that risk, so it is written once.
- **Errors reach the writer early.** A format error is the writer's problem. It is shown at import and before signing, in the words of the writer's own data. A reader who only wants to know whether a file is authentic never sees a schema error presented as a broken seal.

## Assumptions

- Ajv and `jsonld` remain maintained, or can be replaced by another conforming JSON Schema 2020-12 validator and JSON-LD 1.1 processor without changing the rules.
- The vocabularies the context maps to (PROV-O, PREMIS 3, DCMI, EBU Core, SKOS, schema.org, W3C Security) keep their IRIs stable.
- Both OAPR v1.0 addresses stay live. They have been since 16 December 2026 (UTC). Their SHA-256 values are on the [schema](../200-proof-record/OAPR-v1.0/01-schema.md) and [context](../200-proof-record/OAPR-v1.0/02-context.md) pages.
- Records already issued as GPR v1 are not re-signed. Repairing the v1 context at `/schema/v1` changes no signed byte, and that repair is a separate decision.

## Alternatives Considered

- **Signing a short-key form,** such as `file_hash`, with the context mapping each key to its namespaced name. This was the OAPR v0.1 draft, and an earlier version of this decision. Not carried into v1.0.
- **JSON-LD only, with no JSON Schema.** Rejected: in testing it caught 1 of 10 damaged records, and it cannot express a required key, a pattern or a length.
- **JSON Schema only, with no context.** Rejected: it leaves linked-data consumers with nothing to expand, which is the GPR v1 problem made permanent.
- **Signing the linked-data form,** with RDF canonicalisation as in W3C Data Integrity proofs. Rejected: verification would then depend on a JSON-LD processor and on reaching or bundling every context. The institution's WebAuthn signature is also not a Data Integrity proof, so OAPR types it `oapr:AttestationProof`. A registered cryptosuite for it, or a standard `eddsa-jcs-2022` signature beside it, remains a later question.
- **Fetching the context and schema at check time.** Rejected: a check would fail whenever an address is unreachable, and would change if a document did.
- **Graph validation with SHACL or ShEx** in place of JSON Schema. Not recorded as evaluated. It checks the statements and not the signed bytes, so it would miss the same shape errors that JSON-LD misses.
- **XML with PREMIS XML and an XSD schema.** Not recorded as evaluated. The record, its canonical form and its tooling are JSON throughout. XML is considered a retired format.
