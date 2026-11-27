# IHM SOLUTIONS Firestore Security Specification

## 1. Data Invariants
1. A `requests/{refId}` document cannot be created without atomically creating its corresponding non-PII `requestStatus/{refId}` and `leadPreviews/{refId}` documents in the same batch (`existsAfter`).
2. `requests/{refId}` and `workers/{workerUid}` contain PII (`fullName`, `phone`, `email`) and are never readable via blanket `isSignedIn()` reads or public queries.
3. Only a verified admin (`request.auth.token.email == 'djadjahosseyn@gmail.com' && request.auth.token.email_verified == true`) or the active worker whose UID matches `resource.data.claimedByWorkerUid` can read `requests/{refId}`.
4. A worker can only claim an unclaimed lead (`existing().claimedByWorkerUid == ''`) when their `workers/{uid}` record has `status == 'active'`, and must atomically update `requests/{refId}`, `leadPreviews/{refId}`, and `requestStatus/{refId}`.
5. Once a request reaches terminal status `'completed'`, non-admin updates are strictly blocked.
6. Every document ID variable passes `isValidId()` (`^[a-zA-Z0-9_\\-]+$`, max 128 chars), every string checks `.size()`, and every `createdAt` / `updatedAt` timestamp equals `request.time`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated PII Read**: Unauthenticated `get` or `list` on `/requests/{refId}`.
2. **Cross-Worker PII Read**: Authenticated Worker B attempting `get` on `/requests/{refId}` claimed by Worker A (`claimedByWorkerUid == 'workerA'`).
3. **Orphaned Request Write**: Creating `/requests/{refId}` without atomically creating `/requestStatus/{refId}` and `/leadPreviews/{refId}`.
4. **Shadow / Ghost Field Injection**: Creating `/requests/{refId}` or `/reviews/{id}` with an extra field `isVerified: true`.
5. **Email Spoofing Admin Bypass**: Authenticated user with `email: 'djadjahosseyn@gmail.com'` and `email_verified: false` attempting admin `list` on `/requests`.
6. **Self-Assigned Suspended Override**: Worker updating their own `/workers/{uid}` document to change `status` from `'suspended'` to `'active'`.
7. **Worker Hijacking Claimed Lead**: Active Worker B attempting to overwrite `claimedByWorkerUid` on `/requests/{refId}` already claimed by Worker A.
8. **Suspended Worker Claiming Lead**: Suspended worker (`workers/{uid}.status == 'suspended'`) attempting to claim an unclaimed lead.
9. **Terminal State Mutation**: Non-admin attempting to update `/requests/{refId}` or `/requestStatus/{refId}` when `existing().status == 'completed'`.
10. **ID Poisoning**: Creating `/reviews/{1500_char_id}` or `/requests/invalid$id`.
11. **Timestamp Forgery**: Creating `/reviews/{id}` or `/visits/{id}` with a backdated `createdAt` not equal to `request.time`.
12. **Public List Scraping on Status / Visits**: Unauthenticated user calling `list` on `/requestStatus` or `/visits` or `/workers`.
