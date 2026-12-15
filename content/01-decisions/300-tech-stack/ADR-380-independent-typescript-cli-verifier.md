---
version: 0.1
modified: 2026-12-14
---
# Independent TypeScript command-line verifier
Architectural Decision Record (ADR) **380**

## Description

Build GAMI Verify (`gami-verify`) as a separate TypeScript codebase that shares no verification code with the portal, and ship it both as an npm package and as standalone executables with Node.js embedded.

## Status

Accepted.

## Context / Requirement Reference

A proof must stay checkable if Authentic Memory disappears. The hosted verifier cannot show this, because it runs on Authentic Memory's servers and reads Authentic Memory's index. Courts, journalists and institutions need a tool that takes a file and its proof record and reaches a conclusion with no call to Authentic Memory.

If that tool reused the portal's verification code, a bug in that code would make both verifiers agree on a wrong answer.

## Decision

- **Separate codebase.** The CLI must not import the web verifier. It has its own canonicaliser, Merkle fold, WebAuthn payload check, DID resolution and Bitcoin evidence check.
- **Separate conclusions.** Format, integrity, signature, identity and timestamp are each reported as `passed`, `failed`, `indeterminate` or `skipped`. Network failure is never reported as an invalid signature, and an embedded public key proves control of a key, not institutional authorisation.
- **Bitcoin evidence** comes from a local Bitcoin Core node, or from Blockstream **and** mempool.space, which must agree. The commitment is checked against the block, not against the height the proof claims.
- **`did:webvh` resolution** uses the exact version pinned in the record's `key_id`, never the head of the log.
- **Distribution:** npm (Node.js 20 or later) and standalone executables for Windows x64 and Linux x64 and arm64, built with Node's single-executable support, so users need neither Node.js nor npm.
- **Tooling:** TypeScript, pnpm with a frozen lockfile, tsup, Jest, oxlint, Conventional Commits and semantic-release. All runtime dependencies are pinned exactly.
- **Stable interface:** fixed exit codes (`0` passed, `1` evidence failed, `2` indeterminate, `3` usage error, `4` internal failure) and a JSON output mode for scripts.
- **Threat model:** every input file, record field, DID response and remote answer may be malicious. Sizes, nesting, Merkle paths, redirects and timeouts are capped.

## Rationale

- **Independence is the point.** The design document states it directly: "Sharing that code would let both verifiers agree while reproducing the same defect."
- **Two distribution forms** serve two audiences: developers and integrators who already use npm, and archivists or lawyers who should not need a development environment.
- **Two public Bitcoin sources that must agree,** or the user's own node, so no single third party decides whether a timestamp is valid.

## Assumptions

- Users can obtain the proof record (from the institution, a download or a mirror).
- Full results need network access to the institution's DID and to Bitcoin data, or a local node. Offline mode reports the timestamp as indeterminate rather than passed.

## Alternatives Considered

- **Relying only on the hosted verifier.** Rejected: it would put Authentic Memory on the validity path.
- **Sharing the portal's verification engine.** Rejected.
- **A second, independent implementation** by another party is a stated goal. (See decision to adopt eIDAS-certified RFC 3161 timestamps).
