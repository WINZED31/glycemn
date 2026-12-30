# GlucoSafe Security Specification (Phase 0)

## Data Invariants
1. **Default Deny**: Every unmatched path is denied read and write access.
2. **Identity Isolation**: Users may only read, create, update, or delete their own `/users/{userId}` document, `/users/{userId}/private/info`, `/users/{userId}/state/current`, and personal subcollections (`readings`, `meals`, `medications`).
3. **Immutable Role & Ownership**: Once a user creates `/users/{userId}` with `role` (`patient` or `doctor`), `uid`, `role`, and `createdAt` cannot be modified.
4. **Verified Users Only**: Every write requires `request.auth != null && request.auth.token.email_verified == true`.
5. **PII Split**: `email`, `phone`, and `emergencyContact` live strictly inside `/users/{userId}/private/info` accessible only to `request.auth.uid == userId`.
6. **Clinic Link Scoping**: `/clinicLinks/{linkId}` may only be created, updated, listed, or deleted by the authenticated `doctorId == request.auth.uid` whose `/users/{doctorId}` document has `role == 'doctor'`.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read of `/users/userA`. -> DENIED
2. Authenticated `userB` reading `/users/userA/private/info`. -> DENIED
3. Authenticated `userA` updating `/users/userA` to change `role` from `patient` to `doctor`. -> DENIED
4. Shadow field write: creating `/users/userA` with extra `isAdmin: true`. -> DENIED
5. Forged ownerId: `userA` creating `/users/userA/readings/r1` with `ownerId: "userB"`. -> DENIED
6. Unverified email spoof: `userA` writing with `email_verified: false`. -> DENIED
7. Invalid ID poisoning: document ID containing spaces or 200+ characters. -> DENIED
8. Oversized string: `doctorDirective` > 500 chars or `note` > 240 chars. -> DENIED
9. Out-of-range glucose value: `value: 9999` or `value: -50` or string `"120"`. -> DENIED
10. Unbounded array: `symptoms` with > 10 entries or non-string first element. -> DENIED
11. Client timestamp spoofing: `createdAt` not equal to `request.time`. -> DENIED
12. Unauthorized clinic link listing: listing `/clinicLinks` without scoping to own `doctorId`. -> DENIED
