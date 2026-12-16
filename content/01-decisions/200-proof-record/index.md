---
version: 1.0
modified: 2026-12-15
---
# Proof record

Authentic Memory creates proof records that attest to a fact in the real world. In this case the pre-existence of a digital file, byte by byte, at a particular point in time.

The proof record is serialized as a JSON record ([ADR-399](../300-tech-stack/ADR-399-json-schema-linked-data.md)).

The first version of the proof record was referred to as the GAMI Proof Record ([GPR](ADR-100-GPR.md)).

The current version is called the Open Archival Proof Record ([OAPR](ADR-120-OAPR.md))

Each file attested by an OAPR is represented by a unique hash fingerprint. A complete record has at least two timestamps to fix it in time: a Bitcoin blockchain transaction ([ADR 010](../000-anchoring/ADR-010-bitcoin-blockchain-time-anchor.md)) and an RFC 3161 timestamp ([ADR 030](../000-anchoring/ADR-030-eidas-rfc-3161-time-anchor.md)) certified by an EU-based eIDAS authority.


