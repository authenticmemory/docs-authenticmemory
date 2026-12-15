---
type: Architecture Description
title: Authentic Memory stack — System Architecture Document, version 2.1
description: ISO/IEC/IEEE 42010 architecture description of the whole Authentic Memory (GAMI) stack, updated for the Open Archival Proof Record (OAPR) v1 and the second time anchor.
standard: ISO/IEC/IEEE 42010
---

# Architectural design

## About
Authentic Memory is a software-intensive system interacting with a variety of user types to deliver specific functions.

This document provides several viewpoints from which to understand how the system is designed.


# System Architecture Document

Version 2.1 · 14 December 2026

## 1. Introduction

### 1.1 Purpose

This document describes the whole Authentic Memory stack as one system: the tools an institution runs, the hosted services, the independent verifier, the deployment code and the proof record format that ties them together. It gives developers, partner institutions' IT staff, reviewers and funders one map of what exists, what is being built and what is only proposed.

It follows ISO/IEC/IEEE 42010. Each viewpoint section names the concerns it addresses and carries its diagram as Mermaid format source.


### 1.2 Scope

**System of interest.** Everything that delivers the Authentic Memory service:

| Element | Repository | Version | State |
|---|---|---|---|
| GAMI Hash, offline hashing tool | `authenticmemory/gami-hash` | 1.6.0 | Built, released |
| GAMI Submit, submission format and validator | `authenticmemory/submission-format` | gami-submit-1.0 | Built, released |
| Institutional portal, public verifier and worker | `authenticmemory/gami-app` (code root `gami-webapp/`) | Next.js 16, React 19, TypeScript 6 | Built, live |
| Versioned Submission and Read API (`/api/v1`) | `gami-app`, `dev` branch | OpenAPI described | In progress: on `dev`, not on `main` |
| RFC 3161 anchor worker | `gami-app`, branch `feat/rfc3161-worker-292` | Phases rfc3161-01 to -04 | In progress: on a branch |
| Verifiable seal, badge for catalogue pages | `authenticmemory/gami-verifiable-seal` | not stated | Built; widget release due 31 Dec 2026 |
| GAMI Verify, independent CLI verifier | `authenticmemory/gami-cli-verifier` | 0.4.3 | Built, released |
| Deployment code | `authenticmemory/gami-infra` | not stated | Built; production path disputed |
| GAMI Local, workstation app for the sovereign path | `authenticmemory/gami-local` | 0.1.0 | In development, not production-ready |
| Proof record format | GPR v1 in code; **OAPR v1** as draft | v1 / OAPR v1 draft | v1 built; OAPR v1 not implemented |
| Public website and documentation | Astro site on Netlify; static docs on GitHub Pages | — | Built, live |

Out of scope: the institutions' own preservation systems, the OpenTimestamps calendars, Bitcoin, the time-stamping authorities and the EU trusted lists. They appear as external actors.


Every element carries one of five states:

| State | Meaning |
|---|---|
| **Built** | On the main branch |
| **Partial** | On the main branch, with a stated gap |
| **In progress** | Being built on `dev` or a feature branch; not released |
| **Proposed** | A draft decision or specification exists |
| **Planned** | On the roadmap only |


### 1.3 Architectural Principles

These are the principles the stack is built on. Each comes from the product vision, an ADR or the theory reports.

| # | Principle | What it constrains |
|---|---|---|
| 1 | **Files never leave the institution.** Only hashes, identifiers and chosen metadata are sent. | No upload path for content exists anywhere in the stack. | ADR-009-read-only-post-ingestion-integration.md) |
| 2 | **Read-only towards preservation systems.** | Integration is by exported manifest. Write-back is an institution-side act. | ADR-009-read-only-post-ingestion-integration.md) |
| 3 | **Authentic Memory is not on the validity path.** A proof must verify with the file, the record, the institution's key and public anchor data. | Discovery (the index) is kept apart from validity (the record). An independent verifier must exist. | 
| 4 | **The institution is its own trust root.** Keys live on hardware it holds; identity is published on its own domain. | Authentic Memory never holds a private key. OAPR v1 makes `custodian` a required DID. | 
| 5 | **Authority from the institution, time from the anchors.** | Anchors sit in `anchoring`, outside both canonical forms, and can be added without re-signing. | 
| 6 | **A proof record attests conformity, not truth.** It proves integrity, attestation, inclusion and existence in time, and nothing about content or authorship. | Verifier output separates what is proven from what the custodian declares. | 
| 7 | **Independent witnesses, each named with its trust basis.** Copies of one trace are one witness. | Every anchor entry names `trust_basis` and `relies_on`. The verifier reports each anchor on its own line and never merges them. | 
| 8 | **Evidence outranks the fields that describe it.** | Where a token or `.ots` proof and its descriptive fields disagree, the verifier believes the evidence. | 
| 9 | **Append-only evidence.** A signed form is never changed. | Corrections are new records that name their predecessor in `parent`; withdrawal is a separate signed notice. | 
| 10 | **Every digest and signature names its algorithm.** | One digest shape, `{algorithm, value}`, plus `tree_algorithm` for Merkle trees, so algorithms can be renewed without a format break. | 
| 11 | **Verification never depends on JSON-LD.** | The short-key JSON is what is signed and checked. The namespaced form is a linked-data view. | 
| 12 | **Open standards, open source.** | Published specification, portable per-file proof, permissive licences. | 
| 13 | **Procedure over technology.** A digital signature alone is not enough over the long term. | The record carries identity and custody as signed data and is evidence toward the InterPARES requirements, not a certificate of authenticity. | 

### 1.4 The Architecture at a Glance

Three infographics explain the whole architecture, each from one angle: the steps a proof goes through, who runs each part, and what a record proves. 

![Infographic 1: six numbered steps from hash to verify, with what leaves each step and four headline numbers](./assets/infographic-01-life-of-a-proof.svg)

*Infographic 1. The life of a proof. Six steps turn an archival file into a record anyone can check. Each step is coloured by who performs it, and the boxes below show what it hands to the next step. The file stays on the left of the red line.*

![Infographic 2: four zones for the institution, Authentic Memory, public infrastructure and verifiers, joined by seven numbered flows](./assets/infographic-02-who-runs-what.svg)

*Infographic 2. Who runs what. Every component of the stack, grouped by who operates it. Dashed tiles are in progress. The seven numbered flows are the only things that cross between zones.*

![Infographic 3: an OAPR v1 record as stacked bands beside four numbered proofs and a list of what is only declared](./assets/infographic-03-what-a-record-proves.svg)

*Infographic 3. What a record proves. The parts of an OAPR v1 record, what the signature and the anchors cover, the four proofs the record carries, and what it only declares.*

## 2. Context & Stakeholder Viewpoint (ISO 42010)

*Addresses: Who interacts with the system, external dependencies, and what the key stakeholder concerns are.*

### 2.1 Stakeholders & Concerns

| Stakeholder | Concerns | Addressed in |
|---|---|---|
| **Custodian institutions**: archives, memorial sites, museums. Live pilots include Dachau and Flossenbürg. | Keep custody and authority. Masters untouched. Proofs that outlive Authentic Memory. Little IT capacity. | Sections 3, 4, 6 |
| **Signing officers and key custodians** | A signing act they can inspect. Key custody that works in practice. | Section 6 |
| **Archivists and metadata preparers** | Hash without changing files. Know which description blocks become public, encrypted or withheld before signing. | Sections 3, 4 |
| **Institutional IT and security staff** | Every network connection, permission and dependency of installed tools is documented. | Sections 5, 6 |
| **National archives with a sovereignty mandate** | Run assembly, anchoring and verification on their own systems. | Sections 3, 5 |
| **Readers, journalists, researchers, courts** | Check a file without an account. See which claims are proven and which are declared. Legal weight of the time evidence. | Sections 4.4, 6 |
| **Independent verifiers and auditors** | Reproduce every check with open tools, a frozen specification and a published JSON Schema. | Sections 4, 6 |
| **Linked-data consumers**: catalogues, aggregators, PREMIS and PROV tools | A context that resolves and is accurate, so a record expands to the same facts the JSON states. | Section 4.3 |
| **Trust-list steward** (a new role under ADR-030) | Keep the record of which authorities are qualified, archive trusted-list snapshots, act when an authority loses its status. | Sections 5, 6 |
| **Data subjects and rights holders** | Personal data in public metadata cannot be recalled once published. | Sections 4, 6 |
| **Authentic Memory operators and maintainers** | Operability by a small team. Backup and restore. One codebase to secure. | Sections 5, 7 |
| **Funders**: Stiftung EVZ, BKM, Google.org | Dated commitments on 31 Dec 2026, 31 Jan 2027 and 30 Apr 2027. | Section 10 |
| **Operators of infrastructure the stack depends on**: OpenTimestamps calendars, Bitcoin, time-stamping authorities, EU trusted lists, GitHub, Hetzner, Cloudflare | None is controlled by Authentic Memory. | Sections 5, 7 |

### 2.2 Context Diagram

```mermaid
graph TB
    subgraph Institution["Memory institution: custodian of the files"]
        Preparer(("Archivist /<br/>metadata preparer"))
        Officer(("Signing officer /<br/>key custodian"))
        InstIT(("Institutional IT"))
        PresSys[("Preservation or collection system<br/>Archivematica, Preservica, AtoM, file share")]
        HwKey["Hardware security key<br/>Ed25519 via WebAuthn"]
        InstDomain["Institution web domain<br/>/.well-known/did.jsonl"]
        Catalogue["Catalogue website<br/>embeds proof seal"]
    end

    subgraph Verifiers["Verifying parties: no account needed"]
        Reader(("Reader, journalist,<br/>researcher, court"))
        Auditor(("Independent verifier /<br/>auditor"))
    end

    AMStack[["AUTHENTIC MEMORY STACK<br/>gami-hash, submission-format, gami-local,<br/>gami-app portal, verifier and worker,<br/>gami-verifiable-seal, gami-cli-verifier,<br/>gami-infra, OAPR v1 specification"]]

    Operator(("Authentic Memory operator<br/>and trust-list steward"))

    subgraph PublicInfra["Public and third-party infrastructure"]
        Edge["Cloudflare edge<br/>Project Galileo"]
        OTS["OpenTimestamps calendars"]
        BTC[("Bitcoin blockchain")]
        TSA["RFC 3161 time-stamping authority<br/>FreeTSA now, qualified EU next"]
        EUTL["EU trusted lists"]
        GitHub["GitHub<br/>source, CI, images, releases"]
        SMTP["SMTP provider"]
    end

    Preparer -->|"hashes and chosen metadata only"| AMStack
    PresSys -.->|"files read locally,<br/>never sent"| Preparer
    Officer -->|"approves batch with one key touch"| AMStack
    HwKey -->|"WebAuthn assertion over Merkle root"| AMStack
    InstIT -->|"publishes DID log"| InstDomain
    AMStack -->|"resolves signing key history"| InstDomain
    AMStack -->|"OAPR records, .ots, tokens"| Preparer
    Catalogue -->|"loads badge script"| AMStack

    Reader -->|"hash only"| Edge
    Edge --> AMStack
    Auditor -->|"file + record,<br/>checked offline"| BTC
    Auditor -->|"key resolution"| InstDomain
    Auditor -->|"token chain"| EUTL

    Operator -->|"admits institutions,<br/>keeps trust-list record"| AMStack

    AMStack -->|"batch root"| OTS
    OTS -->|"aggregated root in a transaction"| BTC
    AMStack -.->|"same batch root"| TSA
    AMStack -.->|"qualified status snapshot"| EUTL
    AMStack -->|"magic links, notices"| SMTP
    GitHub -->|"images, releases"| AMStack

    classDef system fill:#1F4E9C,stroke:#111111,color:#F2EFE6,stroke-width:2px
    classDef progress fill:#F2EFE6,stroke:#111111,stroke-dasharray: 5 5,color:#111111
    class AMStack system
    class TSA,EUTL progress
```

*Figure 1. System context. The stack sits between institutions that hold files, parties that verify them, and public infrastructure that supplies time evidence. Dashed elements are in progress. Cloudflare, shown dashed in version 2.0.1, has been live since September 2026.*

What crosses each boundary:

| Boundary | Crosses it | Never crosses it |
|---|---|---|
| Institution to hosted services | SHA-256 hashes, identifiers, filenames, chosen metadata, a WebAuthn assertion | Original files, private keys |
| Hosted services to anchors | The anchored value of a batch: its stamping-tree root | File hashes, metadata, institution names |
| Verifier to hosted services | A 64-character hash | The file being checked |
| Hosted services to verifier | The proof record, its anchor evidence and per-check results | Nothing private; records are public, and encrypted or withheld blocks stay so |

![Figure 1a: What crosses each boundary: an institution holding a file and a key, hosted services, anchors and a verifier](./assets/fig-01a-boundaries.svg)

*Figure 1a. What crosses each boundary. Only a batch root reaches the anchors. This holds for the RFC 3161 authority as for the OpenTimestamps calendars.*

## 3. Functional/Logical Viewpoint (ISO 42010)

*Addresses: How the system is subdivided into modules, their responsibilities, and how they interact logically.*

### 3.1 Logical Architecture

```mermaid
graph TB
    subgraph InstSide["Institution side"]
        Hash["gami-hash 1.6.0<br/>Go engine, WPF on Windows,<br/>Wails on Linux and macOS"]
        Submit["submission-format<br/>gami-submit-1.0 + validator"]
        LocalApp["gami-local 0.1.0<br/>TypeScript workspace + PostgreSQL<br/>IN DEVELOPMENT"]
        Browser["Officer browser<br/>WebAuthn + SHA-256 worker"]
    end

    subgraph Hosted["Hosted services"]
        subgraph Web["gami-app web process: Next.js 16"]
            Accounts["Accounts and sign-in<br/>NextAuth, passkey, magic link"]
            Identity["Identity<br/>did:webvh log, key enrolment"]
            Import["Import pipeline<br/>CSV/XLSX, presigned upload"]
            Builder["Record builder<br/>GPR v1 today, OAPR v1 next"]
            Signing["Signing<br/>Merkle tree, assertion check"]
            Engine["Verification engine<br/>per-check results"]
            PubVerifier["Public verifier<br/>verify. host and public API"]
            ApiV1["API v1 + OpenAPI<br/>submissions, events, status<br/>ON DEV"]
        end
        subgraph Worker["gami-app worker process: same image"]
            Jobs["pg-boss queues<br/>import, sign fan-out, sweeps"]
            OtsLeg["OTS leg<br/>stamp and hourly upgrade"]
            TsaLeg["TSA leg: tsa-anchor queue<br/>anchorRoot, intake, lease<br/>ON BRANCH"]
        end
        Validate["oapr-validate<br/>JSON, Schema, consistency, JSON-LD<br/>PROPOSED"]
        Seal["gami-verifiable-seal<br/>Hono + badge.js"]
        DB[("PostgreSQL 18<br/>records, DID logs, jobs,<br/>batch anchors and evidence")]
        Bucket[("Object storage<br/>bulk uploads, backups")]
    end

    subgraph VerSide["Verifier side"]
        ReaderBrowser["Reader browser<br/>hashes file locally"]
        CLI["gami-verify 0.4.3<br/>--anchor-set ON BRANCH"]
        CatalogueSite["Institution catalogue page"]
    end

    subgraph External["External"]
        OTS["OpenTimestamps calendars"]
        BTC[("Bitcoin")]
        TSA["RFC 3161 authority"]
        EUTL["EU trusted lists"]
        DIDDocs["Institution DID logs"]
    end

    Hash -->|"CSV manifest"| Browser
    Submit -->|"validated package"| Browser
    Hash -.->|"CSV/XLSX"| LocalApp
    Browser -->|"presigned upload"| Bucket
    Browser -->|"start import"| Import
    Browser -->|"assertion over batch root"| Signing
    Import --> Jobs
    Jobs --> Builder
    Builder -.->|"before signing"| Validate
    Builder -->|"unsigned records"| DB
    Identity -->|"key must be published and current"| Signing
    Signing -->|"signed records"| DB
    Signing --> Jobs
    Jobs --> OtsLeg
    Jobs -.-> TsaLeg
    OtsLeg -->|"batch root"| OTS
    TsaLeg -.->|"same batch root"| TSA
    TsaLeg -.->|"qualified status"| EUTL
    OtsLeg -->|"pending, then complete"| DB
    TsaLeg -.->|"batch_anchors, evidence"| DB
    OTS --> BTC
    ApiV1 -.-> DB

    ReaderBrowser -->|"64-character hash"| PubVerifier
    PubVerifier --> Engine
    Engine --> DB
    Engine -->|"key resolution"| DIDDocs
    Engine -->|"block headers"| BTC
    CatalogueSite -->|"badge.js, Origin allow-list"| Seal
    Seal -->|"read-only role"| DB
    CLI -->|"key resolution"| DIDDocs
    CLI -->|"local node or two explorers"| BTC
    CLI -.->|"token chain check"| EUTL

    classDef progress fill:#F2EFE6,stroke:#111111,stroke-dasharray: 5 5,color:#111111
    class LocalApp,ApiV1,TsaLeg,Validate progress
```

*Figure 2. Logical components grouped by where they run. Since July 2026 the portal and the worker are two processes built from one TypeScript image; there is no Go backend. Dashed components are on `dev`, on a branch, or proposed.*

**Functions.** The functional classification analysis defines nine functions with 40 sub-functions. 

| # | Function | Components | Implemented | Partial | Not in code |
|---|---|---|---|---|---|
| 1 | Admit and register partner institutions | Accounts, operator admin | 1 | 1 | 1 |
| 2 | Establish institutional identity | Identity, hardware key, institution domain | 3 | 2 | 0 |
| 3 | Prepare collections for anchoring | gami-hash, submission-format, import pipeline | 1 | 2 | 2 |
| 4 | Create proof records | Record builder | 2 | 3 | 0 |
| 5 | Sign proof records | Signing, hardware key | 1 | 1 | 1 |
| 6 | Timestamp proof records | OTS leg; TSA leg on a branch | 0 | 2 | 1 |
| 7 | Publish, index and retain | PostgreSQL, export, seal, API v1 on `dev` | 0 | 3 | 1 |
| 8 | Verify proof records | Verification engine, public verifier, gami-verify | 1 | 3 | 0 |
| 9 | Maintain proof records over time | Operator scripts only | 0 | 3 | 5 |
| | **Total** | | **9** | **20** | **11** |

![Figure 2a: Coverage of the nine functions, one square per sub-function](./assets/fig-02a-function-coverage.svg)

*Figure 2a. Coverage of the 40 sub-functions at 25 November 2026, one square each.*

**Three operating paths.** An institution can mix them.

| Path | Who assembles and anchors | Components used | State |
|---|---|---|---|
| Managed | The institution uploads a manifest; the portal builds, anchors and publishes. | gami-hash, gami-app | Built |
| Assisted | As managed, with Authentic Memory staff helping with preparation. | gami-hash, gami-app | Built |
| Sovereign | The institution builds, signs and anchors on its own machine and may push finished records. | gami-local, API v1 | In progress |

![Figure 2b: The three operating paths as a grid of who does each step](./assets/fig-02b-operating-paths.svg)

*Figure 2b. Who does each step on each path. Blue is the institution and black is Authentic Memory. The sovereign path is dashed because it is not released.*

### 3.2 Frontend Architecture

- **Framework & Technologies:** React 19 inside Next.js 16, in TypeScript 6 ([ADR-300](./ADRs-tech-stack/index.md)). One build serves several hostnames: `app.` for the portal, `verify.` for the verifier and, on `dev`, `developers.` for the API documentation. Middleware routes by the `Host` header.
- **Key Design Patterns:**
  - **Cryptography in the browser where the secret or the file is.** The portal calls WebAuthn for signing. The verifier hashes the file in a Web Worker and sends only the hash.
  - **Ceremonies as guided components** for adding and revoking devices and for the did:webvh identity.
  - **Bulk work as panels over jobs.** The browser uploads bulk files straight to object storage through presigned URLs ([ADR-325](./ADRs-tech-stack/index.md)).
- **Other user interfaces:**
  - gami-hash has a native WPF interface on Windows over a Go worker, and a Wails interface on Linux and macOS ([ADR-370](./ADRs-tech-stack/index.md)).
  - The seal is an embed script, `badge.js`, loaded by an institution's catalogue page ([ADR-385](./ADRs-tech-stack/index.md)).
  - gami-verify prints one line per check and returns one of three exit codes: success, failed or indeterminate.
  - The public website is an Astro site on Netlify; the documentation is a static build on GitHub Pages ([ADR-395](./ADRs-tech-stack/index.md)).

### 3.3 Backend Architecture

- **Framework & Technologies:**
  - gami-app: Next.js route handlers in TypeScript on Node 22. All server cryptography is TypeScript; the Go backend was removed on 7 July 2026 ([ADR-305](./ADRs-tech-stack/index.md)). Keycloak was replaced by app-native NextAuth sessions on 16 June 2026 ([ADR-310](./ADRs-tech-stack/index.md)).
  - Worker: a separate Node process from the same image, fed by pg-boss 12 queues kept in the same PostgreSQL ([ADR-320](./ADRs-tech-stack/index.md)). It can run on its own server.
  - Data access: Drizzle ORM over PostgreSQL 18 ([ADR-315](./ADRs-tech-stack/index.md)).
  - Mail: Nodemailer over SMTP ([ADR-335](./ADRs-tech-stack/index.md)).
  - gami-verifiable-seal: a Hono service with its own read-only database role, `gami_seal_ro`.
  - gami-hash: a Go engine ([ADR-365](./ADRs-tech-stack/index.md)).
  - gami-cli-verifier: TypeScript, published on npm and as standalone executables ([ADR-380](./ADRs-tech-stack/index.md)).
  - gami-local: a pnpm TypeScript workspace with web, worker, CLI and verifier packages, PostgreSQL, and a .NET Windows service host ([ADR-390](./ADRs-tech-stack/index.md)).
- **API Style:** JSON over HTTPS. Two generations exist:

| API | Routes | Access | State |
|---|---|---|---|
| Portal routes | `app/api/gprs/*`, bulk import and sign, downloads, identity, admin | Portal session, step-up for signing | Built |
| Public routes | `public/verify`, `public/verify/chain`, `public/registry/record`, `public/stats` | No account | Built |
| **API v1** | `/api/v1/` submissions, events, institution status, summary, verification; OpenAPI description; served on `developers.` | API keys | In progress, on `dev` |
| Anchor sets | `/api/public/anchor-sets/[anchoredValue]` | No account | In progress, on the RFC 3161 branch |
| Outbound | Events to a Slack webhook; a DID health check every 15 minutes | — | In progress, on `dev` |

- **Directory Structure Overview:**

| Repository | Layout |
|---|---|
| gami-app | `gami-webapp/src/app/` holds pages and API routes. `src/lib/` holds one folder per concern: `identity/`, `didwebvh/`, `bulk-import/`, `bulk-sign/`, `ots/`, `jobs/`, `verify/`, `db/`. The RFC 3161 branch adds `src/lib/tsa/` (client, protocol, intake, lease, attempt, offline validator, policy snapshot, trusted-list assessment, operator) and `src/lib/anchor/` (membership, record, seal). |
| gami-hash | `internal/engine/` (walk, hash, resume, CSV contract), the Wails `frontend/`, and the Windows WPF project. |
| gami-cli-verifier | `src/commands/` (verify, inspect), `src/domain/` (canonical form, Merkle, signature, DID, timestamp, Bitcoin), `src/adapters/`. |
| gami-verifiable-seal | `src/routes/` (script, badge), `src/lib/` (origin allow-list, read-only query). |
| gami-infra | Terraform, Ansible, k3s manifests with Kustomize overlays and ArgoCD, and the Compose files. |

### 3.4 Component Responsibilities and State

| Component | Responsibility | State and stated gaps |
|---|---|---|
| **gami-hash** | Walk a folder tree in a fixed order, SHA-256 every file, write one CSV manifest. No network, read-only. | Built, 1.6.0, Apache-2.0. |
| **submission-format** | Define the package; ship templates and a dependency-free validator. | Built. The portal does not validate packages. |
| **Accounts and sign-in** | Passkey or magic-link sign-in; roles `realm-admin`, `gami-operator`, `signing-officer`. | Built. Session revocation on disable was an open finding. |
| **Identity** | did:webvh log with pre-rotation; enrol and revoke device keys; check hosting. | Built. No recovery or witnesses. |
| **Import pipeline** | Parse CSV and XLSX, build chunks through a resumable job. | Partial. All metadata becomes public; no disclosure step yet. |
| **Record builder** | Build one unsigned record per file hash and its canonical forms. | Partial. Writes GPR v1. No schema validation before signing. OAPR v1 writer not started (ADR-030 stage B). |
| **Signing** | Build the signing tree, bind the WebAuthn assertion to its root. | Built. |
| **Worker and queues** | Run imports, signing fan-out, the hourly OTS sweep and, on the branch, the `tsa-anchor` queue. | Built for OTS; TSA leg in progress. |
| **OTS leg** | Submit the batch root to calendars, upgrade pending proofs. | Partial. No overdue alert, no automatic resubmission. |
| **TSA leg** | Send the same root to the RFC 3161 authority; check nonce and imprint; store token, chain, revocation data and trusted-list assessment once per batch. | In progress on `feat/rfc3161-worker-292`; demonstrated on staging on 10 and 11 December 2026. |
| **oapr-validate** | One shared package for four validation stages, used by the builder, the portal verifier and gami-verify. | Proposed by the compliance report. |
| **Verification engine** | Check file hash, Merkle inclusion, signature, key status and each anchor. | Built for one anchor. A top-level `valid` that ignored key status was rated critical (T-02). |
| **Public verifier** | Account-free pages and API for lookup by hash. | Built. Edge rate limits since 23 September 2026. |
| **API v1** | Submissions, events, status and verification for machine clients. | In progress, on `dev`. |
| **gami-verifiable-seal** | Serve a badge to allow-listed origins. | Built. |
| **gami-cli-verifier** | Verify a file and its record with no Authentic Memory service. | Built, 0.4.3. `--anchor-set` in progress. |
| **gami-local** | Build, sign, timestamp, export and verify on one workstation. | In progress. |

## 4. Information/Data Viewpoint (ISO 42010)

*Addresses: Data structures, database systems, permanence, caching, and data flow.*

### 4.1 Data Architecture

Three models matter: the hosted store, the record the service writes today (GPR v1), and the record it is to write (OAPR v1).

**As built: the hosted store, with the second-anchor tables**

```mermaid
erDiagram
    INSTITUTIONS ||--o{ INSTITUTION_DOMAINS : "has"
    INSTITUTIONS ||--o{ INSTITUTION_DID : "has identity versions"
    INSTITUTION_DID ||--o{ DID_LOG_ENTRIES : "hash-chained log"
    INSTITUTIONS ||--o{ GPRS : "issues"
    INSTITUTIONS ||--o{ API_KEYS : "holds, on dev"
    GPRS ||--|| RECORD_JSON : "data column holds"
    GPRS }o--o| BATCH_ANCHORS : "anchored_value, on branch"
    BATCH_ANCHORS ||--o{ ANCHOR_EVIDENCE : "token, chain, CRL"
    ANCHOR_EVIDENCE }o--|| EVIDENCE_BLOBS : "stored once by digest"
    BATCH_ANCHORS ||--o{ ANCHOR_ATTEMPTS : "each request"
    PGBOSS_JOBS }o--o| GPRS : "work on"

    INSTITUTIONS {
        string embed_domains "seal allow-list"
        boolean signing_test_mode
    }
    GPRS {
        json data "the record, source of truth"
        string status "unsigned signed stamped upgraded"
        string anchored_value "batch stamping root, on branch"
        string ots_error
    }
    RECORD_JSON {
        string type "gami-proof today"
        string schema "v1"
    }
    BATCH_ANCHORS {
        string anchored_value "64 hex"
        string type "Rfc3161TimeStampToken"
        string status "pending complete failed"
        datetime attested_time
        string trust_basis
    }
    ANCHOR_EVIDENCE {
        string role "token chain crl ocsp trusted-list"
        string blob_digest
    }
    EVIDENCE_BLOBS {
        string digest "sha256"
        bytes der
    }
    ANCHOR_ATTEMPTS {
        datetime at
        string outcome
        int http_status
    }
    PGBOSS_JOBS {
        string queue "import sign ots-upgrade tsa-anchor"
        string state
    }
```

*Figure 3. The hosted store. `gprs.data` holds each record as JSON and is the source of truth. The four anchor tables and `gprs.anchored_value` come from the ADR-030 technical design and exist only on the RFC 3161 branch. Tables for users, credentials and download tokens exist but are not drawn.*

- **Why the token is stored per batch, not per record.** One RFC 3161 token covers a whole batch root. Embedding it with its chain and revocation data in every record would cost 3.3 to 4.6 GB at the 552,897 records already signed in one test institution. The design stores evidence once in `evidence_blobs` and joins it to records by `anchored_value`. Records and anchor-set files carry the evidence when they are exported.
- **Schema management.** Drizzle schema plus SQL migrations. Migrations 0001 and 0002 are on `dev` only.

**As built: GPR v1, the record the code writes**

| Member | Content |
|---|---|
| `@context` | `https://authenticmemory.org/schema/v1` |
| `type`, `schema`, `id` | `gami-proof`, `v1`, a `urn:uuid` |
| `subject` | `file_hash` (`sha256:` plus 64 hex), optional `filename`, a flat `metadata` map, all public |
| `proof` | `created`, `key_id`, `public_key_hex`, `signature`, WebAuthn data, `batch_id`, signing `merkle_root` and `merkle_path`, and one `timestamp` |
| `proof.timestamp` | One OpenTimestamps proof: `document_hash`, `submitted_at`, `upgraded`, `ots_data`, stamping `merkle_root` and `merkle_path` |

**The v1 context has drifted from the code.** The live context at `/schema/v1` defines 25 terms, of which 10 match keys the code writes. Expanding a real v1 record as linked data keeps 6 of its 76 values ([context drift report](./GPRv2-analysis/gpr-v1-context-drift-and-oapr-timestamps.md)). Verification is unaffected, because nothing that is checked passes through JSON-LD. The proposed repair replaces the context at `/schema/v1` with an accurate, frozen one. That changes no signed byte.

**Target: OAPR v1**

```mermaid
erDiagram
    PROOF_RECORD ||--|| FILE : "subject"
    PROOF_RECORD ||--|| ATTESTATION_PROOF : "proof"
    PROOF_RECORD ||--o| ANCHORING : "anchoring, outside both forms"
    PROOF_RECORD |o--o| PROOF_RECORD : "parent replaces"
    WITHDRAWAL_NOTICE }o--|| PROOF_RECORD : "withdraws"
    ANCHOR_SET }o..o{ PROOF_RECORD : "matches by anchored value"

    FILE ||--|{ IDENTIFIER : "identifiers"
    FILE ||--|{ FIXITY_ENTRY : "fixity, one equals file_hash"
    FILE ||--o| FORMAT_DETAIL : "format_detail"
    FILE ||--o| CUSTODY : "custody"
    CUSTODY ||--o| COLLECTION : "collection"
    CUSTODY ||--o| EXPORT : "export"
    CUSTODY ||--o{ EVENT : "events"
    FILE ||--o{ DESCRIPTION_BLOCK : "descriptions"

    EVENT ||--|| IDENTIFIER : "identifier"
    EVENT }o--o| SOFTWARE_AGENT : "source_system"
    FIXITY_ENTRY }o--o| SOFTWARE_AGENT : "computed_by"
    DESCRIPTION_BLOCK ||--o| CONTENT_COMMITMENT : "encrypted or withheld"

    ANCHORING ||--|| COMMITMENT : "commitment"
    ANCHORING ||--|{ ANCHOR_ENTRY : "timestamps"
    ANCHOR_SET ||--|{ ANCHOR_ENTRY : "timestamps"
    ANCHOR_ENTRY ||--o{ RENEWAL : "renewals"

    PROOF_RECORD {
        uri context "versioned, frozen"
        string id "urn:uuid"
        string type "ProofRecord"
        string custodian "DID, required"
        string parent "nullable"
    }
    FILE {
        string file_hash "sha256 + 64 hex"
        string filename
        int size_bytes
        string format "MIME type"
        map metadata "declared"
    }
    IDENTIFIER {
        string scheme
        string value
        string origin "source or generated"
    }
    FIXITY_ENTRY {
        string checksum_type "sha256 sha3-256 md5"
        string value
    }
    FORMAT_DETAIL {
        string label
        string version
        uri registry "PRONOM"
    }
    EVENT {
        string id "urn:uuid"
        string type "accession ingestion fixity_check"
        datetime ended_at "or ended_on"
        string outcome "success fail"
    }
    DESCRIPTION_BLOCK {
        string label "always public"
        string format
        uri conforms_to
        json content "public only"
        string content_encrypted "JWE"
    }
    CONTENT_COMMITMENT {
        string method "hmac-sha256"
        string value
    }
    ATTESTATION_PROOF {
        datetime created
        string key_id "DID URL"
        string signature "ed25519"
        string batch_id
        string tree_algorithm "sha256"
        string merkle_root "signing tree"
    }
    COMMITMENT {
        digest document_digest "algorithm + value"
        string tree_algorithm "sha256"
        string merkle_root "anchored value"
        list merkle_path
    }
    ANCHOR_ENTRY {
        string id "urn:uuid"
        string type "OpenTimestampsProof or Rfc3161TimeStampToken"
        string status "pending or complete"
        string trust_basis "public-blockchain, trusted-third-party, qualified"
        list relies_on "bitcoin, x509-pki, eu-trusted-list"
        datetime submitted_at
        datetime attested_time
        duration accuracy
        bytes ots_proof "detached .ots"
        bytes token "DER TimeStampToken"
    }
    RENEWAL {
        string covers
        datetime attested_time
    }
    WITHDRAWAL_NOTICE {
        string type "opr-withdrawal"
        string withdraws "urn:uuid"
        string withdrawal_reason
    }
    ANCHOR_SET {
        string type "gami-anchor-set"
        string anchored_value
        string batch_id
    }
```

*Figure 4. Entities of OAPR v1 as revised in December 2026. Attribute lists are abridged to the fields that carry the design.*

What OAPR v1 changes from GPR v1:

| Area | GPR v1 as built | OAPR v1 |
|---|---|---|
| Identity of the record | `type: gami-proof`, `schema: v1` | `type: ProofRecord`; the version is carried by the context address |
| Custodian | Only inside `proof.key_id` | `custodian`, a DID, required |
| Fixity | One `file_hash` | `file_hash` kept, plus a PREMIS `fixity` list that must contain one entry equal to it and may add SHA3-256 and others |
| File | Hash and filename | Required `identifiers` (each with `origin`: source or generated), `size_bytes`, `format`, `format_detail` linking PRONOM |
| Custody | None | Optional `collection`, `export` and `events` imported from the source system, each event with an identifier |
| Description | Flat map, all public | Description blocks, each public, encrypted (JWE, with a mandatory `content_commitment`) or withheld (HMAC commitment) |
| Signature | `proof` holds signature and timestamp | `proof` is an `AttestationProof` and holds the signature only, with `tree_algorithm` |
| Anchors | One `proof.timestamp`, OpenTimestamps only | Top-level `anchoring`: one `commitment` and a `timestamps` list of typed entries |
| Anchor evidence | Base64 `ots_data` | Ecosystem-native evidence: `ots_proof` holds the detached `.ots` bytes, `token` holds the DER TimeStampToken |
| Digests | Prefixed strings | One shape, `{algorithm, value}`, for every new digest |
| Correction | `parent` written, never read | `parent` names the replaced record; a separate signed withdrawal notice with a reason from six values |
| Old records | — | A v1 batch gets its second anchor in a separate anchor-set file that names the batch's anchored value |
| Vocabulary | A context that matches 10 of 25 terms | A JSON-LD 1.1 context with scoped, protected terms, mapping 91 properties to 12 vocabularies |

**The two canonical forms and the anchored value.** This is the part of the format most often misread.

| Step | Bytes | Result |
|---|---|---|
| Signed form | The record without `anchoring`, without the signature and WebAuthn fields and without the batch fields, serialised with JCS (RFC 8785) | SHA-256 gives the signing leaf |
| Signing tree | Leaves of one signing batch | Root is `proof.merkle_root` and is the WebAuthn challenge |
| Timestamp form | The whole record without `anchoring`, serialised with JCS | SHA-256 gives `commitment.document_digest` |
| Stamping tree | Document digests of one stamping batch | Root is `commitment.merkle_root`, the **anchored value** |
| Anchors | Each entry in `timestamps` | Each attests the anchored value on its own. For a record stamped alone, the anchored value is the document digest. |

The timestamp form covers the signature; the signature does not cover the anchors. That is what lets a second anchor, or a renewal, be added to records already signed.

![Figure 3a: Three nested boxes: signed form, signature, anchors](./assets/fig-03a-what-each-layer-covers.svg)

*Figure 3a. What each layer covers. The signed form is fixed, the signature covers it, and the anchors cover both and can be added to.*

### 4.2 Anchor Entries and the Dual-Anchor Profile

Every anchor entry names what it is, how far along it is, and what it relies on:

| Field | Meaning |
|---|---|
| `id` | A `urn:uuid`, so other entries and renewals can refer to it |
| `type` | `OpenTimestampsProof` or `Rfc3161TimeStampToken`; an entry of an unknown type carries its own `@context` |
| `status` | `pending` or `complete` |
| `trust_basis` | `public-blockchain`, `trusted-third-party` or, for an eIDAS-qualified token, a qualified basis |
| `relies_on` | What must hold for the entry to count: `bitcoin`, `x509-pki`, `eu-trusted-list` |
| `submitted_at`, `attested_time`, `accuracy` | When it was sent, the time it attests, and the stated precision (Bitcoin: `PT2H`) |
| `ots_proof` or `token` | The evidence itself, in the form its own ecosystem's tools read |
| `qualified_claim` | `false` for FreeTSA tokens; the verifier labels them "trusted third party" |
| `renewals` | Later anchors over the same value with stronger algorithms |

**The dual-anchor profile.** A record is **complete** when it has at least one complete Bitcoin anchor and at least one complete anchor that does not rely on Bitcoin. A record whose token is complete and whose Bitcoin proof is still pending is **issued**: it can be published, and it states a time, but it is not yet complete. The profile is a rule over the record, not part of the record's syntax, so records that hold only one anchor remain valid OAPR.

**Two releases of the second anchor** ([ADR-030](./Anchoring-alternatives/ADR-030-eidas-qualified-rfc-3161-time-anchor.md), [interim plan](./Anchoring-alternatives/adr-030-freetsa-interim-plan.md)):

| Release | Authority | Entry | State |
|---|---|---|---|
| RFC 3161 v1 | FreeTSA, rate-limited to 1 request per second, revocation by CRL | `trust_basis: trusted-third-party`, `qualified_claim: false` | In progress on a branch. FreeTSA answered every request with HTTP 500 on 9 December 2026. |
| RFC 3161 v2 | An eIDAS-qualified authority: Disig primary, Izenpe standby (proposed) | Qualified, with a trusted-list snapshot digest | Planned; committed for 31 December 2026 |

ADR-030 delivers this in two stages. **Stage A** writes anchor-set files beside the v1 records the service still issues. **Stage B** adds the OAPR v1 writer, which puts the entries into the record itself.

### 4.3 Vocabulary, Context and Validation

**Vocabulary layers.** PROV-O supplies entity, activity and agent. PREMIS 3 with the Library of Congress vocabularies supplies file, event, fixity, identifier and format. DCMI, EBU Core (`ebucore:hasMimeType`), SKOS and schema.org fill the rest, and the W3C Security vocabulary covers the proof. The `oapr:` namespace adds only record, proof, commitment and anchor terms. In the 2.0.2 draft it was `opr:`. C2PA is not a layer: a manifest is evidence a record may refer to by hash.

![Figure 4a: Three stacked vocabulary layers with C2PA beside them](./assets/fig-04a-vocabulary-layers.svg)

*Figure 4a. The vocabulary layers. C2PA stands beside the stack and is not part of it.*

**Short keys are signed; namespaced keys are a view.** The record is signed and checked in its short-key JSON form. The context maps each key to its namespaced property, so a linked-data consumer can expand it. The [compliance report](./GPRv2-analysis/oapr-jsonld-and-json-schema-compliance.md) found the December sample to be sound JSON-LD (393 statements). It also found that the namespaced form hides typos and that the draft context needs four repairs. The context's placeholder address, `https://authenticmemory.org/ns/oapr/draft-2026-12`, returns 404.

**Context rules** (from the [context drift report](./GPRv2-analysis/gpr-v1-context-drift-and-oapr-timestamps.md)):

- Terms are scoped and protected, so one record cannot redefine another's keys.
- Contexts are immutable and versioned, and verifiers bundle them instead of fetching them at check time.
- Every entry in a list carries an `id`. A `timestamps` list may hold a reference to an entry stored elsewhere, such as an anchor set.
- Mutation rules are exact: only `anchoring` may change after signing, and only by adding entries, completing a pending entry or adding renewals.

**Validation in four stages.** There is no real OAPR JSON Schema yet. The 2.0.2 schema rejects all six December samples. In the compliance test, JSON-LD processing caught 1 of 10 damaged copies of a record, and a trial JSON Schema caught 9. The report proposes:

| Stage | Checks | At signing | At verification |
|---|---|---|---|
| 1. JSON | Parses, UTF-8, no duplicate keys | Blocks | Advisory |
| 2. JSON Schema | Required members, types, enumerations | Blocks | Advisory |
| 3. Consistency | Fixity contains `file_hash`; digests agree; entry ids unique; profile rules | Blocks | Advisory |
| 4. JSON-LD | Expands without loss against the bundled context | Blocks | Advisory |

Rules have stable IDs (`OAPR-S-nnn` for schema, `OAPR-C-nnn` for consistency) and ship as one package, `@authenticmemory/oapr-validate`, shared by the builder, the portal verifier and gami-verify. At verification the stages are advisory, because a record that fails a schema rule may still carry a valid signature and valid anchors, and the verifier must report those.

**Other data objects**

| Object | Form | Holder |
|---|---|---|
| Hash manifest | CSV from gami-hash | Institution |
| Submission package | `manifest.json` plus `records.csv` or `records.xlsx` | Institution, then portal |
| DID log | `did.jsonl`, hash-chained, with pre-rotation | Institution domain; a copy in `did_log_entries` |
| Detached timestamp | `.ots` file | Portal, institution |
| Time-stamp token | DER `.tsr` or the `token` member | Portal (once per batch), institution, record |
| Anchor-set file | `gami-anchor-set` JSON for a v1 batch | Portal, `/api/public/anchor-sets/…` |
| Withdrawal notice | Signed and anchored `opr-withdrawal` JSON | Institution, portal |
| Trusted-list snapshot | Archived XML and its digest | Portal, trust-list steward |

### 4.4 Database Decisions

- **Primary Database:** PostgreSQL 18 through Drizzle ([ADR-315](./ADRs-tech-stack/index.md)), keyed for lookup by the 64-character file hash. It is the system of record and the only durable copy of the records Authentic Memory holds.
- **Queue:** pg-boss in the same database ([ADR-320](./ADRs-tech-stack/index.md)), so a job and the rows it changes can be committed together.
- **Object storage:** a private S3-compatible bucket at Hetzner (Falkenstein) for bulk uploads and backups ([ADR-325](./ADRs-tech-stack/index.md)).
- **Caching Strategy:** no cache layer. DID resolution is cached inside the verification engine. Contexts are to be bundled with verifiers.
- **Retention:** records are meant to be permanent. Withdrawal does not delete; it adds a notice.
- **Sizing (design estimates):** 1 to 3 KB per v1 record. An OAPR record with a full custody history is larger; token evidence is stored once per batch, not per record.

### 4.5 What a Record Proves

| Claim | Evidence in the record | Limit |
|---|---|---|
| Integrity | SHA-256 of the file, repeated in `fixity` | Exact bytes only |
| Attestation | Ed25519 signature by a key in the custodian's DID log | The link from key to institution rests on control of a domain |
| Inclusion | The two Merkle paths | None |
| Existence in time | Each anchor entry, checked on its own | A bound: no later than the attested time. Bitcoin to about two hours; a token to its stated accuracy. |
| Custody history and description | Declared by the custodian and signed | Declared, not verified |

![Figure 4b: Five claims in a row, four proven and one declared](./assets/fig-04b-what-a-record-proves.svg)

*Figure 4b. What a record proves, with its evidence and its limit.*

With a qualified token, eIDAS Article 41(2) gives a rebuttable presumption of the time and integrity of the stamped data, which is the batch root. The step from file to root is the Merkle path, which a court weighs as ordinary evidence. The Bitcoin anchor has at most Article 41(1). This reading is in [ADR-030 implementation](./Anchoring-alternatives/adr-030-implementation.md) and needs review by counsel.

## 5. Deployment/Physical Viewpoint (ISO 42010)

*Addresses: How the logical components are mapped onto physical hardware, cloud instances, or container networks.*

### 5.1 Infrastructure Architecture

```mermaid
graph TB
    subgraph InstNet["Institution network"]
        Workstation["Archivist workstation<br/>gami-hash, browser, gami-local"]
        Storage[("Archive storage<br/>originals stay here")]
        YubiKey["Hardware keys<br/>primary + backup"]
        WebServer["Institution web server<br/>/.well-known/did.jsonl"]
    end

    subgraph Internet["Public internet"]
        VerifierDevice["Verifier device<br/>browser or gami-verify"]
        Cloudflare["Cloudflare edge, Project Galileo<br/>DNSSEC, WAF, rate limits"]
    end

    subgraph Hetzner["Hetzner, Germany"]
        subgraph ProdHost["Production server"]
            Caddy["Caddy<br/>TLS, host routing"]
            WebApp["gami-webapp container<br/>portal, verifier, API"]
            WorkerC["gami-worker container<br/>pg-boss queues, OTS, TSA"]
            SealProd["gami-verifiable-seal"]
            Pg[("PostgreSQL 18<br/>system of record")]
        end
        K3s["k3s + ArgoCD path<br/>also promoted to production 27 Nov"]
        subgraph StgHost["Staging server, own host since July 2026"]
            Stg["Staging stack under ArgoCD<br/>RFC 3161 demo 10 and 11 Dec"]
        end
        ObjStore[("Object storage, Falkenstein<br/>bulk uploads, backups")]
    end

    subgraph ThirdParty["Third-party services"]
        Calendars["OpenTimestamps calendars"]
        Bitcoin[("Bitcoin network")]
        TSAs["RFC 3161 authority<br/>FreeTSA, then a qualified EU authority"]
        TL["EU trusted lists"]
        Smtp["SMTP provider"]
        GitHubRel["GitHub: source, Actions,<br/>container registry, releases"]
        Sites["Netlify website,<br/>GitHub Pages docs"]
    end

    Storage --- Workstation
    YubiKey --- Workstation
    Workstation -->|"HTTPS"| Cloudflare
    VerifierDevice -->|"HTTPS"| Cloudflare
    Cloudflare -->|"origin locked to Cloudflare ranges"| Caddy
    Caddy --> WebApp
    Caddy --> SealProd
    WebApp --> Pg
    WorkerC --> Pg
    SealProd -->|"read-only role"| Pg
    Workstation -->|"presigned PUT"| ObjStore
    WorkerC --> ObjStore
    Pg -->|"backup"| ObjStore
    WorkerC -->|"HTTPS"| Calendars
    Calendars --> Bitcoin
    WorkerC -.->|"timestamp-query, 1 per second"| TSAs
    WorkerC -.->|"snapshot"| TL
    WebApp -->|"SMTP"| Smtp
    WebApp -->|"HTTPS GET did.jsonl"| WebServer
    VerifierDevice -->|"HTTPS"| WebServer
    VerifierDevice -->|"headers or explorers"| Bitcoin
    GitHubRel -->|"images, manual deploy"| ProdHost
    GitHubRel -.->|"ArgoCD sync"| K3s
    GitHubRel -->|"ArgoCD sync"| Stg
    GitHubRel --> Sites
    Sites -->|"signed binaries"| Workstation

    classDef progress fill:#F2EFE6,stroke:#111111,stroke-dasharray: 5 5,color:#111111
    classDef risk fill:#F2EFE6,stroke:#D7261E,stroke-width:3px,color:#111111
    class TSAs,TL progress
    class K3s risk
```

*Figure 5. Deployment. Production runs as a Docker Compose stack behind Caddy on one server, deployed by a manual GitHub workflow. A k3s and ArgoCD path also exists and was promoted to production on the same day; the red outline marks that unresolved conflict. Dashed elements are in progress. No IP addresses are given; gami-infra keeps them out of its public repository.*

| Node | Runs | Notes |
|---|---|---|
| Institution workstation | gami-hash, a browser, later gami-local | gami-hash builds for Windows, Linux and macOS. |
| Institution web server | `/.well-known/did.jsonl` | Publishing depends on the institution's IT. |
| Cloudflare edge | DNSSEC and WAF since 22 September 2026; edge rate limits since 23 September 2026 | Under Project Galileo ([ADR-350](./ADRs-tech-stack/index.md)). The origin accepts traffic only from Cloudflare's address ranges. |
| Production server | Caddy, the web container, the worker container, the seal, PostgreSQL | Hetzner, Germany ([ADR-340](./ADRs-tech-stack/index.md)); Compose and Caddy ([ADR-345](./ADRs-tech-stack/index.md)). The worker can move to its own server. |
| Staging server | The same stack under k3s and ArgoCD | Separate server since 13 July 2026 ([ADR-355](./ADRs-tech-stack/index.md)). Ran the RFC 3161 demonstration on 10 and 11 December 2026. |
| Object storage | Bulk uploads; backups | Hetzner Object Storage, Falkenstein. A restore has not been tested. |
| Third parties | Calendars, Bitcoin, an RFC 3161 authority, the EU trusted lists, SMTP, GitHub, Netlify | Authentic Memory runs no calendar, no Bitcoin node and no time-stamping authority. |

![Figure 5b: Two deployments side by side: Caddy and docker-compose on one host, and ArgoCD with Kustomize overlays](./assets/fig-05b-two-deployment-stories.svg)

*Figure 5b. The two deployment paths. On 27 November 2026 both deployed production; which one serves traffic must be settled (see section 10).*

### 5.2 CI/CD Pipeline

- **Orchestration / Tooling:** GitHub for source, review, Actions, the container registry and releases ([ADR-360](./ADRs-tech-stack/index.md)). Production is deployed by a manually triggered workflow over SSH. Staging is synced by ArgoCD from gami-infra. Hosts are provisioned with Terraform and Ansible.
- **Supply chain:** cryptographic and authentication dependencies are pinned exactly, and only releases at least two weeks old are taken ([ADR-330](./ADRs-tech-stack/index.md)). The `dev` branch of gami-app has no lockfile, so its installs are not reproducible.
- **Releases:** tool binaries are signed, with published checksums and provenance ([ADR-375](./ADRs-tech-stack/index.md)). gami-verify also publishes to npm.
- **Validation in CI:** the proposed `oapr-validate` package would run the four stages against every sample and fixture. It is not built.

## 6. Security Viewpoint (ISO 42010)

*Addresses: Threat vectors, authentication boundaries, and data protection mechanisms.*

### 6.1 Authentication Flow

Two things are authenticated and they are kept apart: the person signing in, and the institution signing a batch. A stolen session cannot produce an institutional signature, because signing needs the hardware key, its PIN and a touch.

```mermaid
sequenceDiagram
    autonumber
    actor Officer as Signing officer
    participant Key as Hardware key
    participant Browser as Portal in browser
    participant App as gami-app web
    participant DB as PostgreSQL
    participant Domain as Institution domain

    rect rgb(242, 239, 230)
    Note over Officer,DB: Sign-in, no password, no external identity provider
    Officer->>Browser: Open the portal
    alt Passkey
        Browser->>App: WebAuthn sign-in assertion
    else Magic link
        App-->>Officer: Email with single-use token
        Officer->>App: Follow link
    end
    App-->>Browser: NextAuth session with role
    end

    rect rgb(230, 236, 245)
    Note over Officer,Domain: Signing a batch: the signing key never leaves the hardware
    Officer->>Browser: Review batch and its description blocks, choose Sign
    Browser->>App: Request step-up challenge
    App->>Domain: Fetch did.jsonl
    Domain-->>App: Hosted log
    App->>App: Refuse unpublished, retired or<br/>mismatched key, or stale hosting
    App->>DB: Load unsigned records, build signing tree
    App-->>Browser: Challenge = signing Merkle root
    Browser->>Key: WebAuthn get, PIN and touch
    Officer->>Key: Enter PIN, touch
    Key-->>Browser: Ed25519 signature
    Browser->>App: Assertion
    App->>DB: Rebuild tree, check the assertion<br/>covers exactly this root
    App->>DB: Write signature and per-record path, status = signed
    App->>DB: Enqueue anchoring for the batch
    App-->>Browser: Batch signed
    end
```

*Figure 6. Sign-in and batch signing. The Merkle root of the batch is the WebAuthn challenge, so one touch covers every record in the batch. Anchoring is queued, not done in the request.*

![Figure 6a: A person signing in to get a session, and a hardware key producing a signature, kept apart by a dashed line](./assets/fig-06a-two-authentications.svg)

*Figure 6a. The two authentications of Figure 6, reduced to their credentials and results.*

Verification needs no authentication. With two anchors, it runs one check per anchor and reports each on its own line.

```mermaid
sequenceDiagram
    autonumber
    actor Reader as Reader
    participant RB as Reader browser
    participant Pub as Public verifier
    participant Eng as Verification engine
    participant DB as Record index
    participant Domain as Institution domain
    participant BTC as Bitcoin headers
    participant TL as Trust store and EU lists

    Note over Reader,TL: Lookup mode, hosted. The file never leaves the device.
    Reader->>RB: Drop file on the verifier
    RB->>RB: SHA-256 in a Web Worker
    RB->>Pub: Hash only
    Pub->>DB: Look up record by file hash
    alt No record
        Pub-->>RB: Not found, which is not a verdict of fake
    else Record found
        DB-->>Eng: Record and anchor evidence
        Eng->>Eng: 0. Validate: JSON, schema, consistency (advisory)
        Eng->>Eng: 1. File hash equals subject.file_hash
        Eng->>Eng: 2. Signed form, leaf, signing path to root
        Eng->>Eng: 3. Root equals WebAuthn challenge, verify Ed25519
        Eng->>Domain: 4. Resolve key_id, check key status
        Domain-->>Eng: did.jsonl
        Eng->>Eng: 5. Timestamp form, document digest, stamping path to anchored value
        par Each anchor on its own
            Eng->>BTC: 6a. OTS proof over anchored value against a block header
            BTC-->>Eng: Header and height
        and
            Eng->>TL: 6b. Token signature, imprint equals anchored value,<br/>chain, revocation, qualified status at issuance
            TL-->>Eng: Chain and status
        end
        Eng-->>Pub: Per-check results, one line per anchor
        Pub-->>RB: Institution, key status, each anchor with its time,<br/>precision and trust basis, declared metadata labelled as declared
    end

    Note over Reader,TL: Direct mode. gami-verify runs the same checks with no Authentic Memory service.<br/>For a v1 record it reads the second anchor from an anchor-set file.
```

*Figure 7. Verification with two anchors. Checks 6a and 6b are independent; one failing does not hide the other, and their times are never merged.*

![Figure 7a: Six numbered checks in a row, coloured by what each needs](./assets/fig-07a-six-checks.svg)

*Figure 7a. The checks of Figure 7 and what each one needs (drawn for one anchor; check 6 now runs once per anchor).*

### 6.2 Security Measures

- **Secrets Management:**
  - Institutional signing keys are Ed25519 WebAuthn credentials on hardware keys, primary and backup. Authentic Memory never holds them ([ADR-120](./ADRs-cryptography/ADR-120-hardware-key-webauthn-signing.md)).
  - The did:webvh update key is wrapped with the hardware key's PRF secret, one ciphertext per device.
  - Encrypted description blocks use JWE. Key wrapping with X25519 is an open decision.
  - Release signing keys protect tool downloads ([ADR-375](./ADRs-tech-stack/index.md)).
- **Network Boundaries:**
  - Every public host sits behind Cloudflare, and the origin accepts only Cloudflare's ranges ([ADR-350](./ADRs-tech-stack/index.md)).
  - gami-hash makes no network connections. gami-local listens on loopback only.
  - The portal and the public verifier are one application on two hostnames; they share a failure domain.
  - The seal checks the browser's `Origin` against each institution's allow-list and reads through a read-only role.
  - The worker makes the only outbound calls to anchors, and sends only a 32-byte root.
- **Trust boundaries and what protects each:**

| Boundary | Control | State |
|---|---|---|
| Person to portal | Passkey or single-use magic link; roles; step-up with PIN and touch | Built |
| Institution to record | Signature bound to the exact batch root; signing refused for unpublished or retired keys | Built |
| Key to institution | did:webvh log on the institution's domain, with pre-rotation | Built. Witnesses and recovery not built. |
| Record to time, Bitcoin | OpenTimestamps proof against block headers | Built |
| Record to time, authority | RFC 3161 token: nonce, imprint, chain, revocation, trusted-list status at issuance | In progress |
| Authority to qualified status | Trusted-list snapshot archived and its digest stored; a trust-list steward | Planned for RFC 3161 v2 |
| Verifier result to reader | Per-check results, proven and declared kept apart | Partial. Gating the top-level result on key status was rated critical (T-02). |
| Record to linked-data consumer | Frozen, bundled, protected contexts | Proposed. The v1 context is inaccurate; the OAPR context address returns 404. |

![Figure 7b: Institution, key, record and time joined in a row, with a red link from the record down to the reader](./assets/fig-07b-four-links-of-trust.svg)

*Figure 7b. Four trust boundaries drawn as links. The red link from the verifier result to the reader is risk T-02.*

- **Privacy:**
  - No content is stored. Public records still disclose holdings.
  - OAPR v1 lets each description block be public, encrypted or withheld. Labels are always public, so the label itself must not carry personal data.
  - A withdrawal notice with reason `published-in-error` or `no-longer-held` stops a record being shown as current. It cannot recall copies already made.
- **Cryptographic lifetime:**
  - Ed25519 is not quantum-safe. Each anchor bounds the damage, because a later forgery cannot be placed before the attested time.
  - `renewals` hold later anchors with stronger algorithms; SHA3-256 can already appear in `fixity` ([ADR-100](./ADRs-cryptography/ADR-100-sha256-file-fingerprint-v2.md)).
  - A qualified token's presumption lasts while it can be validated, so chain, revocation and trusted-list evidence are kept and renewal is planned.

## 7. Performance & Concurrency Viewpoint (ISO 42010)

*Addresses: Scalability, error handling, rate limiting, and system observation mechanisms.*

A record has two kinds of state: where it is in the build (unsigned, signed), and how far each anchor has got. The dual-anchor profile combines them into **issued** and **complete**.

```mermaid
stateDiagram-v2
    [*] --> Unsigned: import job builds record
    Unsigned --> Signed: batch-sign, one key touch per batch
    Signed --> Anchoring: worker sends batch root to each anchor

    state Anchoring {
        [*] --> BothPending
        BothPending --> TokenComplete: token returned in seconds
        BothPending --> BitcoinComplete: block confirmed in hours
        TokenComplete --> BothComplete: block confirmed
        BitcoinComplete --> BothComplete: token returned
    }

    Anchoring --> Issued: token complete, Bitcoin pending
    Issued --> Complete: Bitcoin complete
    Anchoring --> Complete: both complete
    Complete --> Renewed: renewal added (PLANNED)
    Complete --> Replaced: successor names it in parent
    Complete --> Withdrawn: signed withdrawal notice

    note right of Issued
        Publishable, with a time.
        Not yet dual-anchored.
    end note
    note right of Complete
        At least one complete Bitcoin anchor and
        one complete anchor that does not rely on Bitcoin.
        Only anchoring may change from here.
    end note
```

*Figure 8. Record and anchor states under OAPR v1. As built today, a record moves Unsigned, Signed, Stamped (OTS pending), Upgraded (OTS complete); the token leg, the issued state and the states below Complete are in progress or proposed.*

![Figure 8a: Four built record states in a row, leading to four dashed states that are not built](./assets/fig-08a-record-states.svg)

*Figure 8a. The states as built in v1, with the time each step takes.*

```mermaid
sequenceDiagram
    autonumber
    participant API as gami-app web
    participant Q as pg-boss
    participant W as Worker
    participant DB as PostgreSQL
    participant Cal as OTS calendars
    participant BTC as Bitcoin
    participant TSA as RFC 3161 authority

    API->>Q: Batch signed: enqueue anchoring
    Q->>W: Job for batch
    W->>W: anchorRoot: stamping tree over document digests

    par OpenTimestamps leg
        W->>Cal: Submit anchored value
        alt a calendar accepts
            Cal-->>W: Pending attestation
            W->>DB: OTS entry pending
        else all unreachable
            W->>DB: Record error, retry later
        end
    and RFC 3161 leg, tsa-anchor queue
        W->>DB: Take lease on the batch, write attempt
        W->>TSA: TimeStampReq: SHA-256 of anchored value, nonce, cert requested
        alt Granted
            TSA-->>W: TimeStampResp with token
            W->>W: Check status, nonce, imprint, chain, revocation
            W->>DB: batch_anchors complete, token, chain and CRL to evidence_blobs
        else Error or HTTP 500
            W->>DB: anchor_attempts failed, back off and retry
        end
    end

    Cal->>BTC: Aggregated root in one transaction
    loop hourly sweep
        W->>Cal: Upgrade pending proofs
        alt block confirmed
            Cal-->>W: Complete proof and height
            W->>DB: OTS entry complete
        else not yet
            Cal-->>W: Still pending
        end
    end
    W->>DB: Batch issued when token complete, complete when both are
```

*Figure 9. Anchoring with two legs. The two legs run independently: a failing authority does not hold up Bitcoin, and a slow block does not hold up the token. `anchorRoot()` replaces `stampHash()` at its three call sites on the RFC 3161 branch.*

### 7.1 Scalability Constraints

- **Known Bottlenecks:**

| Bottleneck | Effect |
|---|---|
| One application serves portal, verifier and API | Load on the public verifier reaches the portal. Edge rate limits now absorb most of it. |
| FreeTSA allows 1 request per second and has failed for whole periods | Fine for a few roots a day; a backlog must queue, and the record stays at "Bitcoin only" until a token arrives. |
| Pending OTS proofs depend on the calendars that received them | If all fail before upgrade, the batch must be stamped again later. |
| Token evidence per record | Avoided by storing it once per batch; exports must assemble it. |
| Hardware-key signing needs a person | Throughput per institution is bounded by batches, not records. |
| Bulk download capped at 500 records | Large exports must be chunked. |

- **Mitigation:**
  - **Built:** Merkle batching makes signing and anchoring cost independent of batch size. The worker is a separate process that can move to its own server. Imports are chunked and resumable. One test institution has 552,897 signed records.
  - **In progress:** leases and attempt records for the TSA leg; a standby authority for RFC 3161 v2.
  - **Committed:** a 1,000,000-record load test by 31 January 2027; a redundant public verifier by 30 April 2027.
- **Timing of each anchor type:**

| Anchor | Latency | Precision | State |
|---|---|---|---|
| OpenTimestamps and Bitcoin | Seconds to submit, hours to confirm | About two hours (`PT2H`) | Built |
| RFC 3161, FreeTSA | One request per batch, seconds | Not stated by FreeTSA | In progress |
| RFC 3161, qualified | One request per batch, seconds | One second or better | Planned |

### 7.2 Observability & Monitoring

- **Logging Subsystems:** Caddy access logs; Cloudflare analytics; per-record `ots_error`; `anchor_attempts` for every authority request (on the branch); an operator page for bulk jobs.
- **Tracing / Alerting:** on `dev`, events go to a Slack webhook and a DID health check runs every 15 minutes, and verification counts are kept. There is still no alert for overdue pending proofs and no completeness audit that everything submitted was signed, anchored and published.

## 8. Technology Decisions Summary

| Layer | Technology | Rationale (Driven by ADRs) |
|---|---|---|
| Architecture style | Post-ingestion, read-only layer; one hosted TypeScript application plus offline tools | [ADR-300](./ADRs-tech-stack/index.md), [ADR-305](./ADRs-tech-stack/index.md) |
| File fingerprint | SHA-256, with SHA3-256 as an optional second fixity value | [ADR-100](./ADRs-cryptography/ADR-100-sha256-file-fingerprint-v2.md) |
| Signature | Ed25519 | [ADR-110](./ADRs-cryptography/ADR-110-ed25519-institutional-signatures.md) |
| Signing mechanism | WebAuthn on institution-held hardware keys; Merkle-root batch signing | [ADR-120](./ADRs-cryptography/ADR-120-hardware-key-webauthn-signing.md) |
| Identity | did:webvh on the institution's domain | [ADR-130](./ADRs-cryptography/ADR-130-did-web-institutional-identity.md) |
| Time anchor 1 | Bitcoin through OpenTimestamps | [ADR-010](https://docs.authenticmemory.org/decisions/anchoring/ADR-010-bitcoin-blockchain-time-anchor.html), [ADR-020](https://docs.authenticmemory.org/decisions/anchoring/ADR-020-opentimestamps-time-anchor.html) |
| Time anchor 2 | RFC 3161 token; FreeTSA in the interim, an eIDAS-qualified authority next | [ADR-030](./Anchoring-alternatives/ADR-030-eidas-qualified-rfc-3161-time-anchor.md) |
| Proof record | GPR v1 today; OAPR v1 next | **No ADR.** The proof-record section of the decisions is empty. |
| Canonical form | JCS, RFC 8785 | [ADR-007 (V1)](./Software-dev/V1/V1%20ADRs/ADR-007-jcs-canonicalization.md) |
| Linked data | JSON-LD 1.1 context over PROV-O, PREMIS 3, DCMI and others | **No ADR** |
| Frontend and backend | Next.js 16, React 19, TypeScript 6 | [ADR-300](./ADRs-tech-stack/index.md), [ADR-305](./ADRs-tech-stack/index.md) |
| Authentication | App-native NextAuth, passkeys, magic links | [ADR-310](./ADRs-tech-stack/index.md) |
| Database | PostgreSQL 18 with Drizzle | [ADR-315](./ADRs-tech-stack/index.md) |
| Background work | Separate worker, pg-boss queues | [ADR-320](./ADRs-tech-stack/index.md) |
| Bulk upload | Presigned upload to object storage | [ADR-325](./ADRs-tech-stack/index.md) |
| Supply chain | Exact pins and a two-week delay | [ADR-330](./ADRs-tech-stack/index.md) |
| Email | SMTP through Nodemailer | [ADR-335](./ADRs-tech-stack/index.md) |
| Hosting | Hetzner, Germany | [ADR-340](./ADRs-tech-stack/index.md) |
| Production runtime | Docker Compose behind Caddy | [ADR-345](./ADRs-tech-stack/index.md) |
| Edge | Cloudflare under Project Galileo | [ADR-350](./ADRs-tech-stack/index.md) |
| Environments as code | Terraform, Ansible, k3s, ArgoCD | [ADR-355](./ADRs-tech-stack/index.md); accepted for staging only |
| Source and CI | GitHub, Actions, registry, manual deploys | [ADR-360](./ADRs-tech-stack/index.md) |
| Hashing tool | Go engine; WPF and Wails interfaces | [ADR-365](./ADRs-tech-stack/index.md), [ADR-370](./ADRs-tech-stack/index.md) |
| Releases | Signed binaries with provenance | [ADR-375](./ADRs-tech-stack/index.md) |
| Independent verifier | gami-verify in TypeScript | [ADR-380](./ADRs-tech-stack/index.md) |
| Seal | Hono service, read-only role | [ADR-385](./ADRs-tech-stack/index.md) |
| Sovereign path | gami-local, TypeScript and PostgreSQL | [ADR-390](./ADRs-tech-stack/index.md) |
| Website and docs | Astro on Netlify; static docs on GitHub Pages | [ADR-395](./ADRs-tech-stack/index.md) |

## 9. Architecture Decision Records

The project rule in [iso-42010-adr.md](../.agents/kb/iso-42010-adr.md) requires nine information items in every ADR.

### 9.1 State of the Records

| Range | Topic | Where | State |
|---|---|---|---|
| 010–030 | Anchoring | Documentation repository; 010 and 020 published | 010, 020 Accepted; 030 Accepted |
| 100–130 | Cryptography | [ADRs-cryptography/](./ADRs-cryptography/), mirrored in the documentation repository | Accepted |
| 200s | Proof record | Documentation repository, section empty | **None written** |
| 300–395 | Tech stack | Documentation repository, `content/01-decisions/400-tech-stack/`; [index](./ADRs-tech-stack/index.md) here | 0.1, 14 December 2026; ADR-355 accepted for staging only |
| 001–020 | V1 | [V1 ADRs](./Software-dev/V1/V1%20ADRs/) | Superseded by the ranges above; ADR-007 (JCS), 009 (read-only integration) and 010 (submission format) have no successor yet |

All 20 tech-stack records were checked for the nine items when they were written. Defects that remain:

1. The documentation repository is being reorganised (`01-anchoring` to `000-anchoring` and similar). Published URLs may change, so this document links the two published anchoring ADRs by URL and all others by their source location.
2. The [tech-stack index](./ADRs-tech-stack/index.md) in this repository links to files that have moved to the documentation repository.
3. ADR-030 cites tables, queues and routes that exist only on a branch.

### 9.2 Decisions in Use or Pending Without an ADR

| Decision | Where | Why it needs a record |
|---|---|---|
| OAPR v1 as the successor to GPR v1, and its name | [OAPR v1 draft](../GPR/OAPR-v1-.md) | ADR-030 stage B depends on it; the proof-record section is empty |
| `anchoring` outside both canonical forms; the dual-anchor profile and the issued state | OAPR v1, ADR-030 | Defines what "complete" means for every record |
| Ecosystem-native evidence (`ots_proof`, `token`) and evidence over fields | Context drift report | Changes how verifiers read anchors |
| One digest shape and `tree_algorithm` | Context drift report | Affects every digest in the format |
| JSON-LD context: hosting, versioning, protection, bundling; `oapr:` against `opr:` | Compliance report | The address returns 404 and the namespace has two spellings |
| Repairing the v1 context at `/schema/v1` | Context drift report | Changes a published artefact without changing a signed byte |
| Four-stage validation and `@authenticmemory/oapr-validate` | Compliance report | Blocks signing; must be shared by three implementations |
| Description-block privacy: encrypted and withheld, key wrapping | OAPR v1 | Long-lived secrets and salts |
| Who may withdraw a record | OAPR v1 open decision | Governance of the evidence |
| Trust-list steward role and procedure | ADR-030 | A new standing duty |

## 10. Conflicts, Gaps and Risks

### 10.1 Where Sources Disagree

| Topic | One source says | Another shows |
|---|---|---|
| Production deployment | Compose and Caddy, manual workflow ([ADR-345](./ADRs-tech-stack/index.md)) | k3s and ArgoCD also promoted to production on 27 November 2026 |
| Record name | The OAPR v1 draft's title still reads "Open Proof Record v2: working draft 2.0.2" | Renamed OAPR v1 |
| "The record the service writes today" | The OAPR v1 draft uses this phrase for OAPR v1 | The code writes GPR v1 (`gami-proof`, `schema: v1`) |
| Namespace | `opr:` in the draft | `oapr:` in the December samples |
| Document digest | `document_hash` in the draft | `document_digest` as `{algorithm, value}` in the December samples |
| JSON Schema | The [OAPR v1 schema](../GPR/OAPR-v1-schema.json) | Rejects all six December samples |
| v1 context | `/schema/v1` describes v1 | 10 of its 25 terms match the code |
| API | Submission API due 31 January 2027 | `/api/v1` exists on `dev`, not on `main` |
| Lockfile | ADR-330 requires exact pins | No lockfile on `dev` |

### 10.2 Risks

| Risk | Statement | Architectural consequence |
|---|---|---|
| T-01 | The proof contract is not frozen | OAPR v1 has open decisions, no valid schema and an unresolvable context. Independent implementations cannot be written yet. |
| T-02 | The verifier's top-level result did not depend on key authorisation | A retired key can show as valid. Must hold for each anchor as well. |
| T-08 | The second anchor is not in production | All time evidence still shares Bitcoin's failure modes. The work is on a branch; FreeTSA itself failed on 9 December. Committed for 31 December 2026. |
| T-15 | Key custody fails in practice | The trust model rests on a procedure institutions do not always follow. |
| New | Two production deploy paths | An unreviewed path can change production. |
| New | Context address returns 404 | Linked-data consumers cannot expand records; verifiers must bundle contexts. |
| New | FreeTSA is a single, unsupervised, rate-limited service | RFC 3161 v1 is evidence of time, not qualified evidence; it must not be presented as eIDAS-qualified. |

### 10.3 Structural Gaps

- **Function 9 has no component.** Withdrawal and replacement now have a format, but no code writes them, and renewal, completeness audit and succession are still drafts.
- **One durable copy.** PostgreSQL and its backup are the only copies Authentic Memory holds. Bitcoin and the authority hold only roots.
- **No specification, PRD or SRS** for the whole stack.
- **Funding ends in April 2027**, the month of the external audit, the renewal prototype and the redundant verifier.

### 10.4 Committed Changes to the Architecture

| Date | Change | Viewpoints affected |
|---|---|---|
| 31 Dec 2026 | Second anchor in production (RFC 3161 v1, then v2); widget released; open standard v1.0 (OAPR v1 frozen); metadata privacy; Apache 2.0 relicensing | Data, Logical, Concurrency |
| 31 Jan 2027 | Submission API (`/api/v1`) released; connectors; 1,000,000-record load test | Logical, Concurrency |
| 30 Apr 2027 | External audit; renewal prototype; redundant verifier with mirrors; C2PA export proof of concept | Security, Deployment |
| Not dated | OAPR v1 writer (ADR-030 stage B); `oapr-validate`; sovereign toolchain; transparency log | Data, Logical |

![Figure 9a: A time line of four dated commitments, the last marked as the month the funding ends](./assets/fig-09a-committed-changes.svg)

*Figure 9a. The committed changes on a time line, as drawn for version 2.0.1.*

## Appendix A. Source Coverage

| Source | How it was read |
|---|---|
| [architecture v2.0.1](./architecture_v2.0.1.md) | In full; the base of this version. |
| [GPR/](../GPR/) | The OAPR v1 draft, schema, context and examples in full. |
| [GPRv2-analysis/](./GPRv2-analysis/) | The context drift, compliance and namespaced-properties reports in full; the December samples' structure and README. |
| [Anchoring-alternatives/](./Anchoring-alternatives/) | ADR-030, its interim plan, technical design, implementation note and the RFC 3161 example in full. |
| [ADRs-cryptography/](./ADRs-cryptography/) and the tech-stack ADRs | Read when they were written; the tech-stack ADRs were drafted from the code on 14 December 2026. |
| Code repositories | gami-app `main`, `dev` and `feat/rfc3161-worker-292`; gami-infra; gami-hash; gami-cli-verifier; gami-verifiable-seal; gami-local. Read, not run. |
| `reports/Software-dev/` | As for version 2.0.1. Function coverage counts were not recounted. |