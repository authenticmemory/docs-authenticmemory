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

**Qualified RFC 3161 time-stamp from one authority under contract, with a standby authority** 

** Anchor every batch a second time with an RFC 3161 time-stamp token from one eIDAS-qualified time-stamping authority, with a second standby authority identified.**

## Rationale

**What the anchor proves:**

- **Existence, not authenticity.** A token proves that the batch root existed at the attested time. It says nothing about who created a file, whether its content is true, or its integrity before anchoring. This is the same limit ADR-010 records for the Bitcoin anchor.
- **The legal presumption attaches to the root, not to the file.** Article 41 presumes the accuracy of the time and the integrity of "the data to which the date and time are bound". That data is the 32-byte batch root. The link from a file to the root (the file hash, the record's document hash and the Merkle path) is not covered by the presumption and has to be shown by technical evidence. Guidance for institutions and the verifier's wording should say so, and legal advice should confirm it. 
- **The presumption runs from the stamping date.** For records issued before this decision takes effect, the token proves existence only from the day it is made.

## Alternatives Considered

Details and sources for each listed option are in the knowledge-base file named.

**Ranked below the decision**

- **Non-qualified RFC 3161 time-stamps** certificate authorities' public endpoints. Same integration as the decision, so supporting them costs nothing extra. Not chosen because they carry no legal presumption in the EU and use roots that a verifier must be told to trust.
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

**Rejected because they rely on Bitcoin**

- **A second OpenTimestamps proof or calendar**, **Let's Seal**, **Project Timestamper**, and the **Bitcoin leg of OriginStamp**. The same anchor under another name. Project Timestamper is also not a service that accepts hashes. However, its header-only Bitcoin verifier is worth using

**Rejected because they are not time sources**

- **C2PA**  It stores RFC 3161 tokens and does not issue time. As of OPR v2 a manifest holds only one time-stamp, which the OPR should not copy.
- **IdentityTrusts** Signed consent records with no time attestation.

**Rejected as immature, unspecified or not independently verifiable**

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
