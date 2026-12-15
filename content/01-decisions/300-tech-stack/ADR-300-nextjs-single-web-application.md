---
version: 0.1
modified: 2026-12-14
---
# One Next.js application for portal and verifier
Architectural Decision Record (ADR) **300**

## Description

Build the institutional portal and the public verifier as one Next.js application, written in TypeScript with React, deployed as one image and served on two hostnames.

## Status

Accepted

## Context / Requirement Reference

Authentic Memory needs two hosted web surfaces:

- an **institutional portal** (`app.authenticmemory.org`) where signing officers import manifests, build proof records, sign them with a hardware key, anchor them and download them, and where operators administer institutions and users;
- a **public verifier** (`verify.authenticmemory.org`) where anyone, without an account, checks a file against its proof record.

Both depend on the same browser capabilities (WebAuthn for signing, local SHA-256 for hashing) and the same server logic (record building, canonicalisation, Merkle trees, OpenTimestamps, DID resolution, the verification engine). 

The application has to:

- let browser and server share types and cryptographic code, so that what the browser signs is exactly what the server checks;
- keep the number of services a small team builds, deploys and secures to a minimum;
- apply a strict Content Security Policy on the signing surface and a looser one on the verifier, which renders PDFs and media.

## Decision

Implement both surfaces as one **Next.js** application (`gami-app`, code in `gami-webapp/`) using the App Router, **React** for the interface and Next.js **route handlers** for the JSON API.

- **One build, two hosts.** `src/middleware.ts` reads the request `Host`. On `verify.*` and `verify-*` hosts it rewrites `/` and `/r/<hash>` into the `/verify` route tree and applies the verifier's Content Security Policy. Every other host gets the portal and its strict policy (nonce plus `strict-dynamic`, no `unsafe-inline`, no `unsafe-eval`).
- **One image, two processes.** The same image runs the web process and the background worker (ADR-320).
- **Versions at the time of writing:** Next.js 16, React 19, TypeScript 6, Node.js 22, Tailwind CSS 4, Radix UI primitives.

## Rationale

- **One language end to end.** Signing payloads are built in the browser and checked on the server. Sharing one TypeScript implementation removes a class of drift between the two (see ADR-305 for the cost of having had two).
- **Fewer moving parts.** Pages, API and middleware deploy as one unit, which suits a team without dedicated operations staff.
- **Host-based split instead of two apps.** Routing by host keeps the verifier on its own origin, with its own CSP and no portal cookies, without a second codebase.

## Assumptions

- One application can meet the security, load and availability needs of both the authenticated portal and the anonymous verifier at current scale.
- The Next.js release cadence, including major-version upgrades, is manageable for a small team.
- Mature TypeScript libraries exist for every cryptographic operation the service needs (confirmed when the Go backend was removed; see ADR-305).

## Alternatives Considered

- **Separate front end and API services** the original design: a Next.js front end calling a Go API. Replaced in July 2026.

## Consequences / Implications

- **Easier:** one codebase, one build, one deployment and shared code between portal and verifier.
- **Shared failure domain:** an overload of the public verifier, for example during a denial campaign, also affects the portal, and the reverse. Cloudflare (ADR-350) reduces but does not remove this.
- **Shared attack surface:** a vulnerability in a shared dependency affects both surfaces. The verifier's looser CSP must never be applied to a page that signs.
- **Framework coupling:** route handlers that touch OpenTimestamps must declare `runtime = "nodejs"`, and modules that must stay server-side use `server-only`.
- **No published API contract:** the route handlers are REST-like JSON with no versioning. A versioned public API is planned separately.
