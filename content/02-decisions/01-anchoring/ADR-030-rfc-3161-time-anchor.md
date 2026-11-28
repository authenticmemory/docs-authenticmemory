# RFC 3161 time anchor
Architectural Decision Record (ADR) **030**

## Description

Use an eIDAS-qualified RFC 3161 time-stamp from one EU-native time-stamping authority, with a second authority on standby, as the second, Bitcoin-independent time anchor for Authentic Memory proof records.

## Status

Proposed.

## Context / Requirement Reference

**Current state.** The Bitcoin blockchain ([ADR-010](https://docs.authenticmemory.org/decisions/anchoring/ADR-010-bitcoin-blockchain-time-anchor.html)), reached through OpenTimestamps calendars ([ADR-020](https://docs.authenticmemory.org/decisions/anchoring/ADR-020-opentimestamps-time-anchor.html)), is the only time anchor. Every live proof shares one failure mode.

**Commitment.** Authentic Memory has a funder commitment to a second independent timestamping system in production by 31 December 2026, where "every batch goes to both, the verifier shows both".

## Gaps in the Bitcoin anchor

- No recognised legal effect; evidence value must be argued 
- Hours of latency; a record is issued with a pending proof
- Until a proof is upgraded it depends on a calendar. If every calendar that received a batch failed in that window, the proof could not be completed. 
- Coarse precision (block time)
- Calendars are volunteer infrastructure run by a few people and companies 
- Some public authorities may reject Bitcoin or require a sovereign alternative

## Requirements for second anchor

- fail for different reasons than Bitcoin and the OpenTimestamps calendars;
- carry recognised legal effect for institutions with legal retention duties;
- stay verifiable by third parties, offline, without Authentic Memory;
- receive only batch roots, never file digests;
- stay cheap and light to operate for a small non-profit, without dependence on any one vendor;
- run on EU-native infrastructure where a suitable provider exists: the project favours providers that are established, owned and hosted in the EU;
- meet basic acceptance criteria for any external anchor: a written specification, frozen formats and a standalone verifier.

## Evaluation criteria for second anchor

- Bitcoin independence: Does the time evidence avoid any reliance on Bitcoin? 
- Legal standing: Does the evidence have recognised legal effect?-
 Long-term verification: Can a third party check it offline, decades later, from what is stored in the record?
 - Independent failure: Does it fail for different reasons than Bitcoin and the calendars?
 - Integration effort: Can it be built and explained with existing standards and tools?
 - Cost and entitlement: Is it affordable, and do we have a right to use it?
 - Continuity: Is the operator accountable and likely to last?

## Decision

**Anchor every batch a second time with an RFC 3161 time-stamp token from one eIDAS-qualified time-stamping authority, with a second standby authority identified.**

## Alternatives Considered

- ***Non-qualified RFC 3161 time-stamps*** certificate authorities' public endpoints. Same integration as the decision, so supporting them costs nothing extra. Not chosen because they carry no legal presumption in the EU and use roots that a verifier must be told to trust.
  - DigiStamp is an accountable US operator since 1998 at $10 for 30 stamps. No EU qualification was confirmed. It is the fallback if no qualified source can be contracted in time, and it would add a trust root outside the EU.
  - FreeTSA is free and works, but names no legal entity, states no clock accuracy and makes no availability commitment. Usable as an extra token only.
  - The certificate authorities' code-signing endpoints publish no terms that grant general use.
- **Certificate Transparency anchor**  Rejected as the mandatory anchor:
  - logs accept certificates, not hashes;
  - a signed certificate timestamp is a promise to include, not a proof;
  - the evidence bundle is large and decays as logs retire;
  - it depends on a certificate authority's tolerance and rate limits;
  - it has no legal standing and needs custom verifier code.

  Its strength is many independent operators under public monitoring. It stays a candidate for a later, additional anchor.
- **Two qualified authorities on every batch.** Not chosen: it covers one further case, a compromised authority together with a failed Bitcoin anchor, at the price of double the contracts, storage and renewal work. A second RFC 3161 anchor authority can be added later without an OPR format change.

- **Rejected because they rely on Bitcoin**
  - **A second OpenTimestamps proof or calendar**, **Let's Seal**, **Project Timestamper**, and the **Bitcoin leg of OriginStamp**. The same anchor under another name. Project Timestamper is also not a service that accepts hashes. However, its header-only Bitcoin verifier is worth using

- **Rejected because they are not time sources**
  - **C2PA**  It stores RFC 3161 tokens and does not issue time. As of OPR v2 a manifest holds only one time-stamp, which the OPR should not copy.
    - **IdentityTrusts** Signed consent records with no time attestation.

- **Rejected as immature, unspecified or not independently verifiable**
  - **Zeitwerk** The design fits: a federation of independent European witnesses and no blockchain. It is a prototype with no co-signers, no written specification and no continuation funding, and it has hour precision. Authentic Memory decided in October 2026 not to take part as a co-signer. Reassess only against the published acceptance criteria: frozen tags, a written specification, at least three co-signers, a standalone verifier and signer-departure rules.
  - **Sanning** A profile for signed event records written by AI agents. Sanning collects signed envelopes, builds a Merkle tree for each interval and anchors the root "on a permanent public record".
  - The specification does not name that public record, so the gate cannot be assessed.
  - How a holder obtains an inclusion proof, the evidence-pack format and where a stamp is published are left to a later release, so it does not meet the acceptance criteria.
  - It is a single-vendor service that stores the envelopes it receives.
  - No legal standing is claimed.
  Not a candidate now. 
  - **OriginTrail** Needs tokens and a node; the on-chain commitment is undocumented; no offline verification.
  - **WordProof** 
A publisher service on EOS with vendor-dependent verification. Its proposed schema.org terms were never adopted and are not used.
  - **Other blockchains**: the Ethereum leg of OriginStamp, or writing directly to Ethereum, the Ethereum Attestation Service, Algorand, Tezos, Cardano or Arweave. Not Bitcoin in name, but the same class of risk as the first anchor, with key and fee management and no legal standing.
  - **European Blockchain Services Infrastructure.** Has a timestamp interface in its conformance catalogue; production access for outside organisations was not confirmed.
  - **Guardtime KSI.** Needs neither a blockchain nor a certificate to verify. Deferred for cost, a single-vendor format and unconfirmed trusted-list status. Candidate for a later third kind of anchor once a quotation and a trusted-list check are in hand.
  - **Surety AbsoluteProof.** Publishes a weekly hash in a newspaper. Proprietary and sales-quoted.
  - **Sigstore Rekor.** Built for software signing; version 2 has no time of its own and retires log shards about every six months.
  - **A self-hosted time-stamping authority or transparency log**, including the open-source Sigstore timestamp authority. Gives no independent trust.
  - **IETF SCITT, Roughtime and randomness beacons** (drand, NIST). No neutral public service, experimental status, or proof of "not before" only. A beacon value mixed into a batch could complement a time-stamp.
  - **eIDAS qualified electronic ledgers.** Defined in law since 2024, with implementing rules adopted in December 2025. No provider was found in operation.
  - **Publishing roots widely** (DOI deposit, Internet Archive, AT Proto feed, partner websites, print). Nearly free and suited to an archives organisation. Its trust is social, so it is an extra and not the formal second anchor.
  - **A permissioned ledger run by archives**, as in the UK National Archives' ARCHANGEL pilot. It remained a research project; sustainability was its noted weakness.


## RFC 3161 authority provider candidates

### Providers that are EU-established, EU-owned and EU-hosted

Prices are list prices without VAT, read on 28 November 2026 unless noted.

| Provider | Legal seat | Ultimate owner | Endpoint network | Access | Price |
|----------|------------|----------------|------------------|--------|-------|
| **Disig, a.s.** | Bratislava, Slovakia | Not confirmed; a Slovak company since 2006 | Slovanet a.s., Slovakia | Prepaid pack from a web shop, no order needed; access certificate valid 3 years | 100 stamps €11.67; 500 €39.17; 1,000 €62.50; 2,000 €116.67 |
| **Izenpe** | Vitoria-Gasteiz, Spain | Basque Government and Basque public bodies | EJIE, the Basque Government's IT company, Spain | Open endpoint; probed and matched to the Spanish trusted list | No charge found; terms not confirmed |
| **GLOBALTRUST** (e-commerce monitoring GmbH) | Vienna, Austria | Not confirmed | Not checked | Online order; annual subscription | 1,000 stamps €185 a year; unused stamps expire at year end |
| **LVRTC** | Riga, Latvia | Latvian state (state joint stock company) | Not checked | Contract through an account manager; free test environment | "Less than one cent" per stamp, billed monthly by use |
| **SK ID Solutions AS** | Tallinn, Estonia | Swedbank, SEB Pank and Telia Eesti (Swedish banking and telecom groups) | SK ID Solutions' own network, Estonia | Contract; access by IP address; free demo | €0.036 per stamp on a 1,000-stamp monthly plan, about €430 a year |
| **D-Trust GmbH** | Berlin, Germany | Bundesdruckerei group, owned by the German federal state | Not checked | Access certificate; by enquiry | Not published |
| **Certum** (Asseco Data Systems) | Poland | Asseco group, Poland | Asseco Cloud, Poland | By enquiry | "Call for price" |
| **EADTrust** | Madrid, Spain | Not confirmed | SAREnet, Spain | By enquiry | Not published |
| **ACCV** | Valencia, Spain | Valencian regional government | Telefónica de España | Free for citizens only; organisations must contract | On request |
| **HARICA** | Greece | Greek Universities Network, a non-profit | Not checked | Through a reseller (TBS Internet) or direct | 1,000 stamps £96 from the reseller; direct price not found |
| **SI-TRUST** | Slovenia | Slovenian state | Not checked | Meant mainly for public administration; documents in Slovenian only | Not published |
| **PostSignum** (Česká pošta) | Czech Republic | Czech state | Not checked | Prepaid packs ordered online | On a separate price list, not read |

### Providers that are EU-established but not EU-native

| Provider | Legal seat | Ultimate owner | Endpoint network | Access | Price |
|----------|------------|----------------|------------------|--------|-------|
| **Sectigo (Europe) SL** | Spain | Sectigo, a US-headquartered group owned by the US private-equity firm GI Partners | Sectigo Limited, United Kingdom | Open endpoint; probed and matched to the Spanish trusted list | No charge today; its statement reserves the right to charge |
| **DigiCert Europe Netherlands BV** (formerly QuoVadis) | Netherlands | DigiCert, Inc., United States | DigiCert, Inc., United States | Open endpoint; probed and matched to the Dutch trusted list | No charge today; its policy says use may be limited to certificate holders |
| **Universign** | France | Signaturit Group, now joining Namirial (Italy), whose majority owner since 2025 is the US private-equity firm Bain Capital | Cloudflare, United States (in front of the service) | Prepaid pack bought online | 100 stamps €39; 500 €99; 2,000 €299; pack valid one year |

Namirial S.p.A. (Italy) also sells qualified time-stamps and falls under the same ownership. It publishes no price.

### Findings

- **Disig is the best fit on the evidence so far.** It is the only EU-native provider found that combines a published price, purchase without a sales contact and an entitlement. One 500-stamp pack (€39.17) covers a year at one batch a day; a 2,000-stamp pack (€116.67) covers three a day.
  - Its ownership was not confirmed; the Slovak commercial register will show it.
  - Its endpoint has not been probed and its certificate has not been matched to the Slovak trusted list.
  - The price list states a "minimum timestamp validity" of 365 days. Whether unused stamps expire, and after how long, needs confirming.
- **Izenpe is the best fit for the standby.** It is publicly owned, hosted on a government network and already probed and matched to the trusted list. Its terms of use for outside organisations are not confirmed.
- **Among the remaining EU-native providers, the publicly owned ones (LVRTC, D-Trust) need a contract and a price enquiry.** They are worth an enquiry if Disig or Izenpe falls through.
- **The pair tested for the evaluation is not EU-native.** Sectigo and DigiCert Europe work, are free today and are qualified, but both are owned in the United States and neither endpoint is on an EU-operated network. They remain usable as a stopgap if no contract is in place by 31 December 2026.
- **Universign looks French but is no longer EU-owned**, and its service sits behind a US content-delivery network.
- **An open endpoint is a tolerated use, not an entitlement.** This applies to Izenpe, Sectigo and DigiCert Europe alike, which is why an open endpoint suits the standby role and not the primary.
- **Qualified status changes.** The Dutch trusted list was reissued on 26 November 2026, withdrawing some time-stamping units and granting new ones.
- **Do not use government citizen-identity endpoints** (Belgium and Portugal answered). They exist for national identity schemes.

## Proposal to implement ADR 030
**"use an eIDAS-qualified RFC 3161 time-stamp from one EU-native time-stamping authority"**

| Role | Provider | Still to do |
|------|----------|-------------|
| Primary | Disig | Confirm ownership; buy the smallest pack; probe the endpoint; match the signer to the Slovak trusted list; confirm pack expiry and data-centre location |
| Standby | Izenpe | Obtain written confirmation that this use is acceptable |
| Stopgap, only if the primary is not ready by 31 December 2026 | Sectigo open endpoint | Written confirmation; replace once the primary is live |