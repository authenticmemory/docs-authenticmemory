---
version: 0.1
modified: 2026-12-14
---
# Hetzner hosting in Germany
Architectural Decision Record (ADR) **340**

## Description

Host Authentic Memory's servers, object storage and infrastructure state with Hetzner, in its German data centres.

## Status

Accepted

## Context / Requirement Reference

The hosted services need servers, a database, object storage and backups. Authentic Memory is a German non-profit (gemeinnützige UG). Its partners are mostly European memory institutions, its funders include German public bodies, and national archives are sensitive to where data about their holdings is kept.

The service holds no collection files, but it does hold file hashes, filenames, descriptive metadata and the identity of the institutions that anchored them.

## Decision

- **Servers:** Hetzner Cloud virtual machines. Production runs on one server; staging runs on its own server; separate servers can run the bulk workers as needed.
- **Object storage:** Hetzner Object Storage in the same location as the servers (`fsn1`, Falkenstein) for bulk uploads, database backups and Terraform state.
- **Network protection at the origin:** a Hetzner Cloud Firewall restricts inbound HTTPS to Cloudflare's published address ranges, and SSH and the Kubernetes API to administrators.

## Rationale

- **Stated preference for European services,** for data residency and for the expectations of European public institutions.
- **Cost.** Hetzner's prices suit a grant-funded organisation running small servers (the k3s nodes are the 2-vCPU `cx22` type).
- **One provider for compute, storage and firewall** keeps account administration small.

## Assumptions

- A single provider and region give adequate availability for current service commitments.
- Hetzner's S3-compatible storage is close enough to the S3 API for the AWS SDK and for PostgreSQL backup tools.
- European hosting meets partner institutions' data-protection expectations.

## Alternatives Considered

- **AWS, European region first.** Retained as the fallback, not adopted.
- **Fly.io.** Evaluated and rejected during early development.