---
version: 1.1
modified: 2026-12-16
---
# eIDAS RFC 3161 time anchor
Architectural Decision Record (ADR) **030**

## Description

Use an eIDAS-qualified RFC 3161 time-stamp from one EU-native time-stamping authority, with a second authority on standby, as the second, Bitcoin-independent time anchor for Authentic Memory proof records.

## Status

Accepted

## Context / Requirement Reference

**Current state.** The Bitcoin blockchain ([ADR-010](https://docs.authenticmemory.org/decisions/anchoring/ADR-010-bitcoin-blockchain-time-anchor.html)), reached through OpenTimestamps calendars ([ADR-020](https://docs.authenticmemory.org/decisions/anchoring/ADR-020-opentimestamps-time-anchor.html)), is the only time anchor. Every live proof shares one failure mode.

**Commitment.** Authentic Memory has a funder commitment to a second independent timestamping system in production by 31 December 2026, where "every batch goes to both, the verifier shows both".

## Gaps in the Bitcoin anchor

- No recognised legal effect; evidence value must be argued. 
- Hours of latency; a record is issued with a pending proof.
- Until a proof is upgraded it depends on a calendar. If every calendar that received a batch failed in that window, the proof could not be completed. 
- Coarse precision (block time)
- Calendars are volunteer infrastructure run by a few people and companies. 
- Some public authorities may reject Bitcoin or require a sovereign alternative.

## Requirements for second anchor

- Fails for different reasons than Bitcoin and the OpenTimestamps calendars.
- Carries recognized legal effect for institutions with legal retention duties.
- Stays verifiable by third parties, offline, without Authentic Memory.
- Receives only batch roots, never file digests.
- Stays cheap and light to operate for a small non-profit, without dependence on any one vendor.
- Runs on EU-native infrastructure where a suitable provider exists; the project favours providers that are established, owned and hosted in the EU.
- Meets basic acceptance criteria for any external anchor: a written specification, frozen formats and a standalone verifier.

## Evaluation criteria for second anchor

- Bitcoin independence: Does the time evidence avoid any reliance on Bitcoin? 
- Legal standing: Does the evidence have recognized legal effect?
- Long-term verification: Can a third party check it offline, decades later, from what is stored in the record?
- Independent failure: Does it fail for different reasons than Bitcoin and the calendars?
- Integration effort: Can it be built and explained with existing standards and tools?
- Cost and entitlement: Is it affordable, and do we have a right to use it?
- Continuity: Is the operator accountable and likely to last?

## Decision

**Anchor every batch a second time with an RFC 3161 time-stamp token from one eIDAS-qualified time-stamping authority, with a second standby authority identified.**

### Authority tested: Izenpe

Izenpe, a Spanish trust service provider, is the proposed standby authority. Disig is the proposed primary. Neither choice is final.

One token was requested from `http://tsa.izenpe.com` on 16 December 2026 (UTC):

| Question | Result |
|---|---|
| Does the service answer a standard RFC 3161 request? | Yes, without an account |
| Does the token verify? | Yes, with `openssl ts -verify` |
| What accuracy does it state? | One second |
| Is the authority qualified? | Yes. The Spanish trusted list, number 191, has the signing certificate under a qualified timestamping service with the status *granted* |
| Does it fit the record format? | Yes. OAPR v1.0 holds it without a change to the schema or context. See the timestamps in the [sample records](../200-proof-record/OAPR-v1.0/03-example.md#timestamps) |

Still open before Izenpe is used for real batches:

- Izenpe's terms, price and permission for production use. An endpoint that answers without an account does not grant a right to use it.
- A check of the XML signature on the trusted list, which the test did not make.

## Rationale

### Why RFC 3161

- **It fails for different reasons than the Bitcoin anchor.** Trust rests on an authority's signing key and certificate chain, not on a blockchain or a calendar. Nothing that stops Bitcoin or the OpenTimestamps calendars stops a token from being issued or checked.
- **Only the batch root leaves Authentic Memory.** The protocol time-stamps a hash. The 32-byte root is sent as the `messageImprint`. The authority must not examine it beyond its length and must not identify the requester in the token (RFC 3161 §2.1).
- **Third parties can verify offline.** A token is a self-contained signed object. With the certificate chain and revocation evidence stored in the proof record, anyone can check it with stock tools such as `openssl ts -verify`, without Authentic Memory.
- **It closes the latency and precision gaps.** A token is issued in seconds and states time to the second, with a declared accuracy. A record therefore holds one complete anchor at issue, while its Bitcoin proof is still pending.
- **It is a standard, not a product.** RFC 3161 dates from 2001 and many authorities implement it. The same request works with any of them, so changing authority means changing an address and a trust root, not a format.
- **Its known weakness is covered.** Certificates expire and keys can be compromised, and the RFC itself says a token should be time-stamped again later. The record stores the chain and revocation evidence current at anchoring, renewal follows RFC 4998, and the Bitcoin anchor shows independently that the token existed while its certificate was valid. Each anchor covers the other's weak point.

### Why the authority must be eIDAS-qualified

RFC 3161 is a protocol, not a trust status. Anyone can run an authority, and the token alone says nothing about who stands behind the clock. The decision is therefore "RFC 3161 from a qualified trust service provider", and a token from a non-qualified authority does not satisfy it.

- **Only a qualified time stamp carries a legal presumption.** Under eIDAS Article 41(2) it is presumed accurate as to date and time, and the data it is bound to is presumed intact. A non-qualified time stamp has only Article 41(1): it may not be refused as evidence solely because it is electronic or not qualified, and its weight must be argued. That is the first gap in the Bitcoin anchor, and a non-qualified authority would leave it open.
- **One token is recognized in every Member State** (Article 41(3)). One contract serves institutions across the EU.
- **The trust root is not chosen by Authentic Memory.** Qualified status is published on the national trusted lists (Article 22). A verifier confirms the authority against a public, state-maintained list instead of a root that Authentic Memory tells it to trust.
- **The authority is supervised and answerable.** A qualified provider is audited by a conformity assessment body at least every 24 months, must use an accurate time source linked to UTC (Article 42), is liable for damage with fault presumed (Article 13), and must keep a termination plan (Article 24). These are the continuity and accountability properties the volunteer calendars lack.
- **Legal effect cannot be added afterwards.** A qualified token requested later proves existence only from the day it is made. Every batch anchored without one never gains a qualified time for its original date.
- **The price of qualification is small**: eg. €39.17 a year at one batch a day.

### **eIDAS (Regulation (EU) No 910/2014, as amended by Regulation (EU) 2024/1183)**

- With a qualified token, the record carries a presumption of the time and of the integrity of the stamped data, in every Member State. The presumption is rebuttable: the party that disputes the time must disprove it.
- The presumption attaches to the data that was stamped, which is the batch root. The link from a file to that root is the Merkle path in the record. It can be recomputed by anyone, but it lies outside the wording of Article 41, so a court weighs it as ordinary evidence. The scope of the presumption for a batch root is an open point for legal advice.
- The Bitcoin anchor has at most Article 41(1): it cannot be refused solely for its form, and its weight is argued case by case.
- National procedural law still decides admissibility and weight, and the presumption says nothing about authorship or content.
- The presumption lasts only as long as the token can be validated, which is why the record stores chain, revocation and trusted-list evidence and why renewal is planned.


## Alternatives Considered

- ***Non-qualified RFC 3161 time-stamps*** certificate authorities' public endpoints. Same integration as the decision, so supporting them costs nothing extra. Not chosen because they carry no legal presumption in the EU and use roots that a verifier must be told to trust.
  - DigiStamp is an accountable US operator since 1998 at $10 for 30 stamps. No EU qualification was confirmed. It is the fallback if no qualified source can be contracted in time, and it would add a trust root outside the EU.
  - FreeTSA is free and works, but names no legal entity, states no clock accuracy and makes no availability commitment. Usable as an extra token only.
    - It would repeat the first anchor's weaknesses. Three of the gaps listed above stay open: no legal effect, volunteer infrastructure, and no sovereign alternative. FreeTSA is one unnamed operator funded by donations, which is a weaker footing than the calendars it would sit beside.
    - The saving is small. A qualified EU-native authority costs €39.17 a year at one batch a day and €116.67 at three. FreeTSA's own dedicated instance costs €500 a year and adds no legal standing.
    - Legal effect cannot be added afterwards. A qualified token requested later proves existence only from the day it is made, so every batch anchored with FreeTSA alone would never gain a qualified time for its original date.
    - Its time cannot be assessed. RFC 3161 requires an authority to use a trustworthy source of time. FreeTSA states no clock source, publishes no audit, and the accuracy field of a test token was empty.
    - Its root is self-issued and appears in no trust store or trusted list. A verifier would trust it because Authentic Memory says so, which weakens the requirement that a proof stays verifiable without Authentic Memory.
    - Nobody is answerable for a key compromise or a closure. Revocation notices appear on the website only, there is no termination plan, and the treatment of tokens issued under the 2016–2026 certificate is not confirmed.
    - Use is permitted but not assured. There is no service commitment and no guarantee of restoration, the limit is one request a second, and the terms can change without notice.
    - EU-native status is not established. No legal entity or jurisdiction is stated, and the site names RackNerd as its hosting provider.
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
  - **A second OpenTimestamps proof or calendar**, **Let's Seal**, **Project Timestamper**, and the **Bitcoin leg of OriginStamp**. The same anchor under another name. Project Timestamper is also not a service that accepts hashes. However, its header-only Bitcoin verifier is worth using.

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
    - Not a candidate now. 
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


