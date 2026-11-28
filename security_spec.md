# Security Specification & Payload-First TDD

## 1. Data Invariants
- Every document in `/users/{userId}` must belong strictly to the authenticated, email-verified user whose `request.auth.uid == userId`.
- `uid` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
- No PII (email, phone, address) is stored in `/users/{userId}`.
- Numeric counters (`gamesPlayed`, `wins`, `defusesUsed`, `avatarId`) must be non-negative integers within bounded ranges (`wins <= gamesPlayed`, `avatarId >= 0 && avatarId <= 9`).
- `displayName` must be a string with length `1..20`.
- `list` queries on `/users` are denied; only single-document `get` by owner is permitted.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated `get` on `/users/u1` -> `PERMISSION_DENIED`
2. Unauthenticated `create` on `/users/u1` -> `PERMISSION_DENIED`
3. Authenticated user `u2` reading `/users/u1` -> `PERMISSION_DENIED`
4. Authenticated user `u1` with `email_verified == false` writing `/users/u1` -> `PERMISSION_DENIED`
5. Shadow field injection on create (`{ ..., isAdmin: true }`) -> `PERMISSION_DENIED`
6. Identity spoofing on create (`uid: 'u2'` inside `/users/u1`) -> `PERMISSION_DENIED`
7. Client-forged timestamp on create (`createdAt: '2020-01-01'`) -> `PERMISSION_DENIED`
8. Oversized `displayName` (> 20 chars) -> `PERMISSION_DENIED`
9. Negative `wins` or `wins > gamesPlayed` -> `PERMISSION_DENIED`
10. Invalid `avatarId` (`100` or `'cat'`) -> `PERMISSION_DENIED`
11. Modifying immutable `uid` or `createdAt` on update -> `PERMISSION_DENIED`
12. Collection `list` scraping on `/users` -> `PERMISSION_DENIED`
