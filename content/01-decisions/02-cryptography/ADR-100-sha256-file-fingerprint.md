---
version: 1.0
modified: 2026-12-01
---
# SHA-256 file fingerprint
Architectural Decision Record (ADR) **100**, version 2

## Description

Use SHA-256, computed locally or reused from existing fixity records, as the file fingerprint algorithm for Authentic Memory proof records. 

## Status

Approved

## Context / Requirement Reference

An Authentic Memory proof must identify one exact file without the file ever leaving institutional custody. Collections reach the petabyte range, so the fingerprint must be fast to compute and, where possible, reuse work institutions have already done.

The file fingerprint therefore has to:

- be calculated locally, without changing source files;
- reuse trustworthy existing digests;
- allow preparation to be resumed;
- stay trustworthy for the evidentiary lifetime of the proof, which is decades, or be replaceable before it stops being trustworthy.

### November 2026 re-evaluation
-  Omer Goldzweig published two different messages that give the same hash under SHA-256 reduced to 38 of its 64 steps, starting from the standard initial value ([blog post](https://medium.com/@omer_72679/finding-the-first-38-step-sha-256-collision-with-ai-agents-5abff3b360d9), [ePrint 2026/2913](https://eprint.iacr.org/2026/2913)). 

The points that are relevant to this ADR 100:

- **Full SHA-256 is not broken.** The result covers 38 of 64 steps. No collision, pre-image or second-pre-image attack on the full function is known.
- **The result is cheap.** The stated expected cost is about 2^55 compression-function calls: roughly 440 GPU-hours, or about 770 US dollars, per 38-step collision. The whole 38-step project is reported at about 5,900 US dollars and one month.
- **The pace has changed.** The practical record stood at 28 steps from 2013 to 2024, reached [31 steps in 2024](https://eprint.iacr.org/2024/349), and moved to 35, 36, 37 and 38 steps within 2026 ([ePrint 2026/1080](https://eprint.iacr.org/2026/1080), [2026/232](https://eprint.iacr.org/2026/232), [2026/1120](https://eprint.iacr.org/2026/1120)).
- **Theory became practice in about two months.** The best 38-step attack in September 2026 was theoretical, at about 2^104 ([ePrint 2026/1120](https://eprint.iacr.org/2026/1120)). The November result brought it to 2^55.
- **AI agents did most of the research.** The author reports that a director agent and researcher subagents did the mathematics and engineering, with a second model used for checking. This lowers the cost and skill needed for cryptanalysis of this kind.

**Limits of the source.** The paper is a preprint and has not been peer reviewed. The author states that an earlier agent-reported 39-step attack could not be verified and was set aside. A collision pair can be checked by anyone with a short program. The pairs printed in the saved copy of the article are cut off, so they were not re-checked for this ADR.

## Decision

Continue to fingerprint every file with **SHA-256 (FIPS 180-4)**. 

- **Local computation.** The hash is computed inside the institution's infrastructure, by Authentic Memory Hash or by the institution's own systems.
- **Fixity reuse.** Where a digital collections or preservation system already holds SHA-256 fixity values (for example Archivematica, Preservica), those values may be reused instead of rehashing.
- **Other uses.** SHA-256 is also used to hash OPRs for anchoring and in public verification, where the file is hashed in the reader's browser.

## Rationale

- **Suitable properties.** SHA-256 offers determinism, the avalanche effect, pre-image resistance and collision resistance. All four still hold for the full function.
- **The proof depends mainly on second-pre-image resistance.** To replace a file that an institution already holds with a different file of the same hash, an attacker needs a second pre-image. The new result is a collision attack, in which the attacker chooses both files. The two are far apart: MD5 collisions have been practical since 2004 and were [used in the Flame malware](https://eprint.iacr.org/2013/358), yet no practical MD5 pre-image attack exists.
- **Standards bodies have not moved.** The [NIST hash function policy](https://csrc.nist.gov/projects/hash-functions/nist-policy-on-hash-functions) (page updated September 2026) still approves SHA-2 for all applications and states there is no need to move from SHA-2 to SHA-3. The [draft SP 800-131A Rev. 3](https://csrc.nist.gov/pubs/sp/800/131/a/r3/ipd) proposes retiring SHA-1 and the 224-bit functions, not SHA-256. These statements predate the November 2026 result.
- **Ecosystem alignment.** The same function is used by OpenTimestamps, Bitcoin, Archivematica and Preservica, so existing fixity hashes can be reused and the OPR digest feeds OpenTimestamps directly. [C2PA guidance](https://c2pa.org/specifications/specifications/1.4/guidance/Guidance.html) recommends SHA-256 for hard bindings.
- **Quantum search.** Grover's algorithm leaves about 128-bit security against pre-image search. For collisions, the best known quantum algorithm needs fewer queries, but [no known quantum attack beats classical collision search](https://blog.cr.yp.to/20171017-collisions.html) once hardware cost is counted.
- **Throughput.** About 500 MB/s per CPU core, or roughly 1 PB hashed in about three days on one 8-core server. Processors with SHA instructions are faster.


## Assumptions

- **Full SHA-256 stays secure until the next renewal.** Attacks on 38 steps do not extend to 64 steps within one renewal cycle of 3 to 5 years. Difficulty has so far grown steeply with each added step, but this assumption is weaker than in version 1, because the record moved 10 steps in two years after standing still for eleven.
- **Warning time may be short.** Version 1 assumed a weakness would be announced early enough to re-anchor. For SHA-1 the gap between the first theoretical attack (2005) and the [first real collision (2017)](https://csrc.nist.gov/news/2017/research-results-on-sha-1-collisions) was twelve years. For 38-step SHA-256 the same gap was about two months. Planning should assume months, not years.


## Alternatives Considered

- **Replace SHA-256 with SHA3-256 as the primary fingerprint.** Gives a wider margin against this line of attack. Rejected for now: it ends fixity reuse, breaks the direct feed into OpenTimestamps, and no standards body calls for it. It becomes the preferred option if a renewal trigger fires.
- **SHA-512 or SHA-384 as primary or second digest.** Longer output, and faster than SHA-256 on 64-bit processors without SHA instructions. Rejected because it shares the SHA-2 design, so it adds little protection against the same attacks.
- **BLAKE3.** [Faster than SHA-256 on most hardware](https://arxiv.org/abs/2407.08284). Rejected because it is not a NIST or ISO standard, is not held as fixity by the surveyed preservation systems, and has a smaller safety margin by design.
- **SHA3-256 as a second digest beside SHA-256.** Recommended, to be pursued for future implementation.
- **Perceptual fingerprinting.** Described as a future extension for matching re-encoded or cropped derivatives. It would complement exact-byte hashing, not replace it.

