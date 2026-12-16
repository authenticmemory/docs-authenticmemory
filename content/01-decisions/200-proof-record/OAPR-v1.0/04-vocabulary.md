---
version: 1.0
modified: 2026-12-15
---
# OAPR v1 vocabulary

The meaning of every term in the `oapr:` namespace, 69 in all, used by the Open Archival Proof Record ([ADR-120](../ADR-120-OAPR.md)).

| | |
|---|---|
| Namespace | `https://authenticmemory.org/ns/oapr#` |
| Address of a term | The namespace followed by its name, such as `https://authenticmemory.org/ns/oapr#fileHash` |
| Licence | Apache-2.0 |

This page explains what the terms mean. The [JSON Schema](./01-schema.md) sets the exact rules, and applies if the two differ. Terms from other vocabularies, such as `premis:fixity`, are defined by their own publishers and listed by prefix on the [context page](./02-context.md#vocabularies).

A term is a *class* (a type of thing, used in `@type`), a *property* (the name of a member) or a *value* (one of the fixed values of a property).

This page is the source for the vocabulary page at `https://authenticmemory.org/ns/oapr`. The website reads the headings, introductions and entries below, so keep their layout. Published records point to these terms: never rename or remove one.

## Documents

The three kinds of document the v1 schema describes.

### `oapr:ProofRecord`

A record in which a custodian attests to the hash of one file and signs that statement. It can also carry timestamps.

- **Kind:** Class
- **Used on:** The top level of a document

### `oapr:AnchorSet`

A document that anchors one value, such as the Merkle root of a batch, with one or more timestamps.

- **Kind:** Class
- **Used on:** The top level of a document

### `oapr:Disclosure`

A document that reveals withheld content of one proof record to a chosen reader. It is not signed: its authority is the commitment in the signed record.

- **Kind:** Class
- **Used on:** The top level of a document

## The file and its origin

What a proof record says about the file it covers.

### `oapr:subject`

The file that the proof record is about.

- **Kind:** Property
- **Used on:** `oapr:ProofRecord`
- **Value:** An object describing the file

### `oapr:fileHash`

The SHA-256 hash of the file. It must equal the SHA-256 value in `premis:fixity`.

- **Kind:** Property
- **Used on:** The `oapr:subject` of a record
- **Value:** `sha256:` followed by 64 lowercase hexadecimal digits

### `oapr:declaredMetadata`

The institution's own metadata about the file, carried unchanged and not interpreted.

- **Kind:** Property
- **Used on:** The `oapr:subject` of a record
- **Value:** A JSON object

### `oapr:levelOfDescription`

The archival level of the collection that the file belongs to, such as series.

- **Kind:** Property
- **Used on:** The collection a file belongs to (`dcterms:isPartOf`)
- **Value:** Text

### `oapr:sourcePath`

The path of the source file that the information was taken from.

- **Kind:** Property
- **Used on:** A source record, such as `dcterms:provenance`
- **Value:** Text

### `oapr:identifierOrigin`

Where an identifier comes from.

- **Kind:** Property
- **Used on:** An entry in `premis:identifier`
- **Value:** `oapr:FromSourceSystem` or `oapr:GeneratedOnImport`

### `oapr:FromSourceSystem`

The identifier was taken over from the source system.

- **Kind:** Value
- **Used on:** `oapr:identifierOrigin`

### `oapr:GeneratedOnImport`

The identifier was created when the data was imported.

- **Kind:** Value
- **Used on:** `oapr:identifierOrigin`

### `oapr:sha3-256`

A digest computed with SHA3-256. The other digest types come from the Library of Congress list of cryptographic hash functions, for example `hashfn:sha256`.

- **Kind:** Class
- **Used on:** The `@type` of a digest

### `oapr:digest`

The digest of the document that the entry refers to.

- **Kind:** Property
- **Used on:** `oapr:trustedListSnapshot` and entries in `oapr:revocationEvidence`
- **Value:** A digest: its type and hexadecimal value

## Descriptions and withheld content

A description block is public (it has content), encrypted (a commitment and ciphertext) or withheld (a commitment only).

### `oapr:description`

Descriptions of the file, such as a catalogue entry or a transcript. Each block is public, encrypted or withheld.

- **Kind:** Property
- **Used on:** The `oapr:subject` of a record
- **Value:** A set of description blocks

### `oapr:content`

The content itself, kept as plain JSON. A description block has either content or a commitment, never both.

- **Kind:** Property
- **Used on:** A description block, `oapr:Disclosure` or an entry in `oapr:disclosedMember`
- **Value:** Any JSON value

### `oapr:contentCommitment`

A value that fixes the content of a block without revealing it. Content disclosed later can be checked against it.

- **Kind:** Property
- **Used on:** A description block or `oapr:Disclosure`
- **Value:** An object with the method, the canonicalization and the resulting value

### `oapr:commitmentMethod`

How the commitment is computed: over the whole content with one salt, or as a Merkle tree with one leaf per top-level member, so that members can be disclosed one at a time.

- **Kind:** Property
- **Used on:** `oapr:contentCommitment`
- **Value:** `hmac-sha256` or `merkle-hmac-sha256`

### `oapr:canonicalization`

The form of the content that the commitment covers: its RFC 8785 (JCS) form, or its exact bytes.

- **Kind:** Property
- **Used on:** `oapr:contentCommitment`
- **Value:** `jcs` or `bytes`

### `oapr:leafCount`

The number of leaves in the commitment tree.

- **Kind:** Property
- **Used on:** `oapr:contentCommitment` with the method `merkle-hmac-sha256`
- **Value:** A whole number, 1 or more

### `oapr:contentEncrypted`

The committed content, encrypted for one or more recipients and bound to the `@id` of the record.

- **Kind:** Property
- **Used on:** A description block that has `oapr:contentCommitment`
- **Value:** A JWE in the general JSON serialization (RFC 7516)

### `oapr:discloses`

The record whose withheld content is revealed.

- **Kind:** Property
- **Used on:** `oapr:Disclosure`
- **Value:** The `@id` of a proof record

### `oapr:disclosedMember`

The top-level members revealed from a block, each with the salt and Merkle path needed to check it.

- **Kind:** Property
- **Used on:** `oapr:Disclosure`, for the method `merkle-hmac-sha256`
- **Value:** A set of members

### `oapr:memberName`

The name of the disclosed member.

- **Kind:** Property
- **Used on:** An entry in `oapr:disclosedMember`
- **Value:** Text

### `oapr:salt`

The key for the HMAC-SHA-256 in the commitment. A salt appears only in a disclosure, never in a record.

- **Kind:** Property
- **Used on:** `oapr:Disclosure` or an entry in `oapr:disclosedMember`
- **Value:** 32 random bytes in base64

## Signature

How the custodian signs a record. The exact signed form is set out in the comments of the JSON Schema.

### `oapr:AttestationProof`

The custodian's Ed25519 signature on the record, made through WebAuthn, with the data needed to check it.

- **Kind:** Class
- **Used on:** The `sec:proof` of a record

### `oapr:publicKeyHex`

The Ed25519 public key that checks the signature.

- **Kind:** Property
- **Used on:** `oapr:AttestationProof`
- **Value:** 64 lowercase hexadecimal digits

### `oapr:signature`

The Ed25519 signature over the authenticator data followed by the SHA-256 of the client data.

- **Kind:** Property
- **Used on:** `oapr:AttestationProof`
- **Value:** `ed25519:` followed by 128 lowercase hexadecimal digits

### `oapr:authenticatorData`

The WebAuthn authenticator data that the signature covers.

- **Kind:** Property
- **Used on:** `oapr:AttestationProof`
- **Value:** Base64

### `oapr:clientDataJSON`

The WebAuthn client data. Its challenge is the Merkle root of the signing tree, or the signing leaf when no tree is stated.

- **Kind:** Property
- **Used on:** `oapr:AttestationProof`
- **Value:** Base64

### `oapr:batchId`

The batch of records that were signed together with one touch.

- **Kind:** Property
- **Used on:** `oapr:AttestationProof`
- **Value:** A `urn:uuid:` identifier

## Commitment and Merkle trees

What is timestamped, and how one value can stand for many records. A tree is stated whole or not at all.

### `oapr:commitment`

What is timestamped. The anchored value is the Merkle root, or the document digest when no tree is stated.

- **Kind:** Property
- **Used on:** `oapr:ProofRecord`
- **Value:** An object with the document digest and, optionally, a Merkle tree

### `oapr:documentDigest`

The SHA-256 of the RFC 8785 (JCS) form of the whole record, signature included, without the top-level `oapr:commitment` and `oapr:timestamp`.

- **Kind:** Property
- **Used on:** `oapr:commitment`
- **Value:** A digest

### `oapr:treeAlgorithm`

The hash function of the Merkle tree.

- **Kind:** Property
- **Used on:** `oapr:AttestationProof` or `oapr:commitment`
- **Value:** `hashfn:sha256`

### `oapr:merkleRoot`

The root of the Merkle tree, reached by folding the leaf along `oapr:merklePath`.

- **Kind:** Property
- **Used on:** `oapr:AttestationProof` or `oapr:commitment`
- **Value:** 64 lowercase hexadecimal digits

### `oapr:merklePath`

The steps from a leaf to the root. Each step gives a sibling and its side. Trees inside a content commitment hash their nodes differently from signing and timestamping trees; the JSON Schema gives both rules.

- **Kind:** Property
- **Used on:** `oapr:AttestationProof`, `oapr:commitment` or an entry in `oapr:disclosedMember`
- **Value:** An ordered list of steps

### `oapr:siblingDigest`

The value that is hashed together with the current one.

- **Kind:** Property
- **Used on:** A step in `oapr:merklePath`
- **Value:** 64 lowercase hexadecimal digits

### `oapr:position`

The side the sibling is on.

- **Kind:** Property
- **Used on:** A step in `oapr:merklePath`
- **Value:** `left` or `right`

### `oapr:anchoredValue`

The value that the timestamps in the set cover.

- **Kind:** Property
- **Used on:** `oapr:AnchorSet`
- **Value:** 64 lowercase hexadecimal digits

## Timestamps

Evidence that the anchored value existed at a certain time.

### `oapr:timestamp`

The timestamps on the anchored value. In a proof record they require `oapr:commitment`.

- **Kind:** Property
- **Used on:** `oapr:ProofRecord` or `oapr:AnchorSet`
- **Value:** A set of timestamps

### `oapr:OpenTimestampsProof`

A timestamp made with OpenTimestamps, which rests on a public blockchain.

- **Kind:** Class
- **Used on:** An entry in `oapr:timestamp`

### `oapr:Rfc3161TimeStampToken`

A timestamp issued by a time-stamping authority under RFC 3161.

- **Kind:** Class
- **Used on:** An entry in `oapr:timestamp`

### `oapr:anchorStatus`

Whether the timestamp is finished.

- **Kind:** Property
- **Used on:** Any timestamp
- **Value:** `oapr:Pending` or `oapr:Complete`

### `oapr:Pending`

The timestamp was submitted but is not yet complete.

- **Kind:** Value
- **Used on:** `oapr:anchorStatus`

### `oapr:Complete`

The timestamp is complete. For an RFC 3161 timestamp, the token and the attested time are then required.

- **Kind:** Value
- **Used on:** `oapr:anchorStatus`

### `oapr:attestedTime`

The time that the timestamp attests.

- **Kind:** Property
- **Used on:** Any timestamp
- **Value:** A UTC date and time

### `oapr:accuracy`

The stated precision of the attested time, such as `PT1S` for a token or `PT2H` for Bitcoin.

- **Kind:** Property
- **Used on:** Any timestamp
- **Value:** An XML Schema duration

### `oapr:calendar`

The OpenTimestamps calendar servers used.

- **Kind:** Property
- **Used on:** `oapr:OpenTimestampsProof`
- **Value:** A set of URLs

### `oapr:otsProof`

The OpenTimestamps proof. The value inside it must equal the anchored value.

- **Kind:** Property
- **Used on:** `oapr:OpenTimestampsProof`
- **Value:** Base64

### `oapr:messageImprint`

The digest that the time-stamping authority stamped. It must equal the anchored value.

- **Kind:** Property
- **Used on:** `oapr:Rfc3161TimeStampToken`
- **Value:** A digest

### `oapr:timeStampToken`

The RFC 3161 token returned by the authority.

- **Kind:** Property
- **Used on:** `oapr:Rfc3161TimeStampToken`
- **Value:** Base64

## Trust and validation

What a timestamp depends on, and the evidence kept for checking it later.

### `oapr:trustBasis`

The kind of trust that the timestamp rests on.

- **Kind:** Property
- **Used on:** Any timestamp
- **Value:** `oapr:PublicBlockchain`, `oapr:TrustedThirdParty` or `oapr:QualifiedTrustService`

### `oapr:PublicBlockchain`

The timestamp rests on a public blockchain. Every OpenTimestamps proof has this basis.

- **Kind:** Value
- **Used on:** `oapr:trustBasis`

### `oapr:TrustedThirdParty`

The timestamp rests on a time-stamping authority that is not stated to be a qualified trust service.

- **Kind:** Value
- **Used on:** `oapr:trustBasis`

### `oapr:QualifiedTrustService`

The timestamp rests on a trust service that is qualified under eIDAS.

- **Kind:** Value
- **Used on:** `oapr:trustBasis`

### `oapr:reliesOn`

What must hold for the timestamp to count. Use only values defined in this vocabulary: `oapr:Bitcoin`, `oapr:X509Pki` and `oapr:EuTrustedList`. The schema does not check this.

- **Kind:** Property
- **Used on:** Any timestamp
- **Value:** A set of terms from this namespace

### `oapr:Bitcoin`

The Bitcoin blockchain.

- **Kind:** Value
- **Used on:** `oapr:reliesOn`

### `oapr:X509Pki`

The X.509 public key infrastructure: certificates and the authorities that issue them.

- **Kind:** Value
- **Used on:** `oapr:reliesOn`

### `oapr:EuTrustedList`

The EU trusted lists of trust service providers.

- **Kind:** Value
- **Used on:** `oapr:reliesOn`

### `oapr:policyOid`

The policy under which the authority issued the timestamp.

- **Kind:** Property
- **Used on:** The time-stamping authority (`prov:wasAttributedTo`)
- **Value:** An object identifier in dotted form

### `oapr:qualifiedClaim`

Whether the authority claims that its timestamp is qualified. A verifier checks the claim against the EU trusted lists.

- **Kind:** Property
- **Used on:** The time-stamping authority (`prov:wasAttributedTo`)
- **Value:** `true` or `false`

### `oapr:trustedListSnapshot`

The edition of the trusted list that was consulted.

- **Kind:** Property
- **Used on:** The time-stamping authority (`prov:wasAttributedTo`)
- **Value:** An object with the URL, the digest, the time checked and, optionally, the sequence number

### `oapr:sequenceNumber`

The sequence number of that edition of the trusted list.

- **Kind:** Property
- **Used on:** `oapr:trustedListSnapshot`
- **Value:** A whole number, 0 or more

### `oapr:checkedAt`

When the trusted list was consulted.

- **Kind:** Property
- **Used on:** `oapr:trustedListSnapshot`
- **Value:** A UTC date and time

### `oapr:validationData`

Material kept with the timestamp so that its token can be validated later.

- **Kind:** Property
- **Used on:** `oapr:Rfc3161TimeStampToken`
- **Value:** An object with certificates and revocation evidence

### `oapr:certificate`

The certificates needed to validate the token.

- **Kind:** Property
- **Used on:** `oapr:validationData`
- **Value:** An ordered list in base64

### `oapr:revocationEvidence`

Evidence of whether the certificates had been revoked.

- **Kind:** Property
- **Used on:** `oapr:validationData`
- **Value:** A set of `oapr:Crl` and `oapr:OcspResponse` entries

### `oapr:Crl`

A certificate revocation list.

- **Kind:** Class
- **Used on:** An entry in `oapr:revocationEvidence`

### `oapr:OcspResponse`

A response from an Online Certificate Status Protocol (OCSP) service.

- **Kind:** Class
- **Used on:** An entry in `oapr:revocationEvidence`

### `oapr:issuedAt`

When the revocation list or response was issued.

- **Kind:** Property
- **Used on:** An entry in `oapr:revocationEvidence`
- **Value:** A UTC date and time
