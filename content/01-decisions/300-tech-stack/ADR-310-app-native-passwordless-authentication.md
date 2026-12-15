---
version: 0.1
modified: 2026-12-14
---
# App-native passwordless authentication
Architectural Decision Record (ADR) **310**

## Description

Make the portal its own identity provider: sign-in by passkey or single-use email link, sessions managed by NextAuth, and a fresh hardware-key assertion required for every consequential action. No external identity provider.

## Status

Accepted. Implemented 2026-06-16, replacing Keycloak.

## Context / Requirement Reference

The portal is where institutional signing authority is exercised. Each institution has at most two signing officers, plus Authentic Memory operators. Officers sign in rarely and vary widely in technical confidence. The public verifier needs no account at all.

The first version used **Keycloak** as an external OpenID Connect provider, with its own realm template, admin API wrapper and console. That added a second server to run, secure and back up, for a user base of a few people per institution.

Authentication therefore has to:

- avoid passwords, so the service stores none and officers have none to forget;
- work in whatever browser an officer opens a link in;
- keep login separate from signing authority, so that a stolen session cannot produce an institutional signature.

## Decision

- **Identity provider:** the application itself. Users, roles and institution membership live in PostgreSQL (`users` table).
- **Session plumbing:** NextAuth v5 (Auth.js), Credentials providers only, with an encrypted JWT cookie. NextAuth is pinned exactly at `5.0.0-beta.32`.
- **Sign-in methods:**
  - **passkey** (WebAuthn, usernameless; any authenticator may be used to log in);
  - **magic link**: a single-use token, stored hashed, valid 60 minutes for login and 15 days for invitations.
- **Roles:** `realm-admin`, `gami-operator`, `signing-officer`.
- **Step-up:** signing, key enrolment and identity changes require a fresh WebAuthn assertion with user verification (PIN and touch), sent with the request and checked by `requireStepUp`. Login alone authorises nothing consequential.
- **Onboarding:** an operator creates an officer, who receives an activation link. The first operator is seeded from configuration.

## Rationale

- **The product needs only a handful of accounts per institution.** A full identity server was out of proportion.
- **One less service.** Removing Keycloak removed a server, a realm configuration and an admin API from the attack surface and the backup set.
- **Magic links work in any browser.** The link sets the session directly, with no OpenID Connect PKCE state tied to the browser that started the flow.
- **Signing authority is bound to the hardware key, not to the session** (ADR-120). Step-up makes this explicit for every route that changes keys, identity or records.

## Assumptions

- Institutional email accounts are adequately secured, since a magic link grants a session.
- Officers' browsers support passkeys and security keys. Onboarding evidence shows this differs between Chrome, Edge and Safari and between key firmware versions.
- A beta release of NextAuth v5 is acceptable when pinned exactly and covered by tests.

## Alternatives Considered

- **Keycloak** (used until 2026-06-16). Removed as disproportionate to the user base.
- **Password sign-in.** Not adopted: passwords would add storage, reset flows and phishing exposure.
- **Institutional single sign-on.** Not recorded as evaluated.