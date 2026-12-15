---
version: 0.1
modified: 2026-12-14
---
# Go engine for the offline hashing tool
Architectural Decision Record (ADR) **365**

## Description

Write the GAMI Hash engine (folder walk, SHA-256 hashing, resume, CSV manifest) in Go, as a single self-contained program that makes no network connections and never writes to the folders it reads.

## Status

Accepted.

## Context / Requirement Reference

Institutions whose systems do not already hold SHA-256 fixity values must compute them on their own premises, because files never leave the institution. GAMI Hash is the only software Authentic Memory asks an institution to install. Anything installed next to an archive's holdings becomes part of its attack surface and must pass the institution's security review, which for national archives can take months.

The engine therefore has to:

- run on locked-down Windows and Linux workstations and servers without installing a runtime;
- read local folders, network shares, mapped drives and cloud-backed folders without modifying anything;
- resume a run of millions of files after interruption;
- produce a deterministic manifest that the portal and GAMI Local import;
- make no network connections at all, and be easy to show that it makes none.

## Decision

- **One Go module** (`github.com/authenticmemory/gami-hash`, Go 1.27.4). The engine in `internal/engine/` walks a tree in a fixed order, hashes every eligible file and writes one RFC 4180 CSV (`relative_path,size_bytes,file_hash,mtime_utc,source_record_id`, UTF-8 with BOM, CRLF, sorted).
- **Command line:** `gami-hash --root <dir> --output <file.csv>`, with `--workers`, `--fresh`, `--rehash-existing` and `--quiet`. Exit codes: `0` success, `1` fatal, `2` completed with unreadable files, `130` interrupted.
- **Safety rules:** sources opened read-only; symbolic links, junctions, reparse points and special files skipped and reported; an output path inside the source tree refused; a resumed row reused only when path, size and modification time match; a file that changes while being read retried once, then omitted and reported.
- **No network code:** no upload, telemetry or automatic update.
- **Few dependencies:** Wails (graphical interface on Linux and macOS, ADR-370), `zenity` (native dialogs) and `golang.org/x/sys`.
- **The same engine serves every interface.** On Windows, the native interface runs it as a private worker process (ADR-370).

## Rationale

- **Self-contained binaries.** Not recorded as the reason, but inferred: Go compiles to a single static executable per platform, with no runtime for the institution to install or patch, and cross-compiles from one codebase.
- **Small, auditable footprint** for institutional security review.

## Assumptions

- Institutional staff can run a desktop or command-line program against their storage, directly or over a share.
- Windows, Linux and macOS cover the platforms where institutions hold files.
- "No network" can be shown by design (no network code) and by runtime evidence. It is not enforced by the operating system (ADR-370).

## Alternatives Considered

- **Reusing existing fixity values** from preservation systems. Complementary: GAMI Hash is for institutions whose systems do not hold usable SHA-256 values.
- **Hashing in the browser.** Used for single files in the portal and verifier, not for whole collections.
- **Rewriting the engine in C#** for Windows. Rejected.
