# Timestamp anchoring

A proof record shows that a file existed, exactly as it is now, by a certain date. That claim is only as good as the timestamp behind it. This section explains how we anchor records in time: on the Bitcoin blockchain (ADR-010), using OpenTimestamps to cover many records at once (ADR-020), along with a second RFC 3161 anchor that doesn't rely on Bitcoin (ADR-030).