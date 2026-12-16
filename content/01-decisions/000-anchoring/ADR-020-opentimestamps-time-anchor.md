---
version: 1.0
modified: 2026-12-15
---
# Opentimestamps time anchor
Architectural Decision Record (ADR) **020**

## Description

Anchor [Open Archival Proof Records (OAPRs)](../200-proof-record/ADR-120-OAPR.md) to Bitcoin through OpenTimestamps calendars with Merkle aggregation.

## Status

Accepted

## Context / Requirement Reference

Authentic Memory has selected the Bitcoin blockchain network as its primary time anchor. Writing one Bitcoin transaction per record is impractical: institutions may anchor tens of millions of files per year, and each transaction carries a fee and confirmation delay. A mechanism is needed that commits very large numbers of digests to Bitcoin cheaply, produces a portable proof per record, and can be verified with open tooling.

## Decision

- The institutional portal aggregates the digests (`oapr:documentDigest`) of signed OAPRs in a signing batch into a Merkle tree and submits them to the public **OpenTimestamps (OTS) calendars**.
- The calendars aggregate submissions from all users into a further Merkle tree and commit its root in a Bitcoin transaction (C8).
- Submission goes to **multiple calendar servers with automatic retry**.
- The portal later **upgrades** pending proofs to complete Bitcoin proofs once the commitment is confirmed.
- The OTS proof is stored in the OAPR's `oapr:timestamp` list as an `oapr:OpenTimestampsProof`. The entry holds the proof itself (`oapr:otsProof`), its status (`oapr:anchorStatus`) and its submission date (`dcterms:dateSubmitted`). The Bitcoin block height is not a separate member; it is read from the completed proof.


## Rationale

- OpenTimestamps is an open protocol with independent implementations, usable without an account or fee.
- Aggregation lets a single Bitcoin commitment cover arbitrarily many records, so anchoring cost does not grow with collection size.
- OTS uses SHA-256, the same hash used for Authentic Memory file fingerprints.
- A completed OTS proof is verified against Bitcoin block headers alone. The calendars are needed to *create and upgrade* proofs, not to *verify* them.

## Assumptions

- The public, volunteer-run OTS calendars continue to accept submissions and publish their commitments to Bitcoin.
- At least one calendar is reachable at submission time. The automatic retry absorbs temporary outages.
- The portal's upgrade job runs until every pending proof is confirmed.

## Alternatives Considered

- **Authentic Memory writing its own Bitcoin transactions, or running its own calendar.** Rejected for the non-trivial technology maintenance time and burden it would add to a project looking for quick lift-off and impact.