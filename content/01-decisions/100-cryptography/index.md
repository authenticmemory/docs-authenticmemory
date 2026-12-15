# Cryptography

A proof record ties an archival file to the institution that vouches for it. This section explains the cryptography behind that: a SHA-256 fingerprint to identify the file (ADR-100), an Ed25519 signature to show which institution stands behind it (ADR-110), hardware security keys so only the institution can sign (ADR-120), and a public identity on the institution's own domain so anyone can check the validity of the signature (ADR-130).
