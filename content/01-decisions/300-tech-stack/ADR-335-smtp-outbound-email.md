---
version: 0.1
modified: 2026-12-14
---
# Outbound email over SMTP
Architectural Decision Record (ADR) **335**

## Description

Send every portal email (sign-in links, account activation, DID publication instructions, batch download links) over plain SMTP through Nodemailer, with the provider set by configuration.

## Status

Accepted

## Context / Requirement Reference

With passwordless sign-in, email is part of authentication: an officer's first sign-in and every magic link arrive by mail. The portal also emails institution IT the files and instructions for publishing their DID, and emails officers a download link when a batch is confirmed in Bitcoin.

The mail path therefore has to be reliable, provider-neutral and testable locally without sending real mail.

## Decision

- **Library:** Nodemailer, configured by `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` and `SMTP_FROM_NAME`.
- **Provider:** a standard SMTP relay.
- **Local and test:** Mailpit catches all mail on the developer's machine. `EMAIL_REDIRECT_TO` sends every message to one address on staging, and must never be set in production.
- **Without SMTP configured,** the portal falls back to showing a `mailto:` link.
- **Who sends what:** the web process sends sign-in and activation mail; the worker sends batch download links. Internal team notifications go to Slack through an incoming webhook, from the worker only, with one webhook per environment.

## Rationale

- **SMTP is the lowest common denominator.** Any provider works without code changes, which avoids lock-in to a vendor's HTTP API.
- **Mailpit makes the passwordless flow testable** end to end on a laptop.


## Assumptions

- The SMTP provider's deliverability is good enough for institutional inboxes, including national archives with strict filtering.
- Email accounts at partner institutions are adequately protected, because a magic link grants a session.

## Alternatives Considered

- **A transactional email API** (provider-specific SDK). 