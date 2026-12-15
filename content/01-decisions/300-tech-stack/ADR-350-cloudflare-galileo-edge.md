---
version: 0.1
modified: 2026-12-14
---
# Cloudflare edge under Project Galileo
Architectural Decision Record (ADR) **350**

## Description

Put Cloudflare in front of every public Authentic Memory web host, for DNS, DDoS protection, TLS, managed WAF rules and edge rate limiting, using the Business plan sponsored through Cloudflare's Project Galileo.

## Status

Accepted. 

DNS, proxym TLS, DNSSEC and managed WAF live.

## Context / Requirement Reference

The public verifier is the part of the service an adversary is most likely to attack. Authentic Memory exists to produce evidence that can be used against organised denial of documented events, so floods, scraping and abuse of the public lookup are expected. The origin is a single server in one region (ADR-340, ADR-345), with no load balancer.

Authentic Memory cannot afford enterprise DDoS protection. Cloudflare's Project Galileo offers its Business plan free to organisations working in public-interest journalism, human rights and civil society.

## Decision

- **Authoritative DNS** for `authenticmemory.org` on Cloudflare, with **DNSSEC** (ECDSA P-256)
- **Proxied hosts:** the apex, `www`, `app`, `verify`, `staging` and `verify-staging`. 
- **TLS:** universal certificate for apex and wildcard, TLS 1.2 minimum, TLS 1.3 enabled, origin mode Full (strict).
- **Managed WAF ruleset** on all application and verifier hosts, staging and production.
- **Edge rate limits** (per IP, block): magic-link requests 20 per minute, verification chain 40 per minute, registry record lookup 80 per minute.
- **Origin lock:** the origin's firewall accepts HTTPS only from Cloudflare's published ranges. As a result, `CF-Connecting-IP` is trustworthy and is the key the application uses for its own rate limits.
- **Caching:** static assets only. No blanket "cache everything" over authenticated pages or verification results.


## Rationale

- **DDoS protection proportionate to the threat, at no cost,** through Galileo.
- **Origin lock turns the edge into the only way in,** so client IPs seen by the application cannot be spoofed with forwarding headers.
- **Rate limits at the edge** protect the database before requests reach it, and are tuned to the routes that are public and cheap to call.

## Assumptions

- Galileo sponsorship continues. Authentic Memory does not control it.
- Cloudflare's Data Processing Addendum, part of the self-serve agreement, is an acceptable basis for processing visitor data.

## Alternatives Considered

- **No edge; Caddy only.** The state before 2026; no protection against volumetric attacks on a single origin.
- **Keep the file hash out of verifier URLs** (in a fragment or request body) so the edge never sees it. Deferred as a possible future change (see Consequences).