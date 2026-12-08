# CHOTU

A one-time link-sharing tool: a long link is stored behind a short code that can be opened once and expires after 10 minutes.

## Language

**Code**:
A six-character identifier drawn from A–Z and 0–9 that stands in for a **Link**.
_Avoid_: PIN, key, slug, token

**Short link**:
The site origin followed by a **Code**, for example `/ABC123`.
_Avoid_: short URL, tiny link

**Link**:
The destination URL that a **Code** resolves to.
_Avoid_: long URL, target, destination

**Resolution**:
The act of exchanging a **Code** for its **Link**, either from the site's form or by opening the **Short link**.
_Avoid_: lookup, fetch, redirect

**Burn**:
Permanent removal of a **Code** on its first successful **Resolution**, so it can never resolve again.
_Avoid_: delete, use, consume

**Expiry**:
The fixed ten-minute lifetime after which a **Code** stops resolving even if it was never burned.
_Avoid_: timeout, TTL, lifetime
