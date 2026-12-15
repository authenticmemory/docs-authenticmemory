---
version: 1.0
modified: 2026-12-14
---
# Proof record

A proof record is one JSON document about one file. The institution that holds the file makes and signs it, and anchors it in time. Anyone who later holds the file and its record can check three things without Authentic Memory: which exact bytes the record is about, which key signed it, and a time by which it existed.

| Version | Status | Page |
|---------|--------|------|
| GAMI Proof Record (GPR) v1 | Released. The record the service writes. | [GPR v1](./GPR-v1-.md) |
| Open Archival Proof Record (OAPR) v1 | Working draft, with its JSON Schema, JSON-LD context and examples | [OAPR v1](./OAPR-v1/index.md) |

The choice of JSON Schema and JSON-LD for the record is [ADR-399](../300-tech-stack/ADR-399-json-schema-linked-data.md).
