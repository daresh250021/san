# CivicRTO Security Specification (Payload-First TDD)

## 1. Data Invariants
1. Every document in `/vehicles/{regKey}` MUST have `registrationNumber == regKey`, matching `^[A-Z0-9-]+$`, and `visibility == 'public'`.
2. Creating a vehicle requires an authenticated, email-verified user (`request.auth.token.email_verified == true`), `createdByUid == request.auth.uid`, `transferCount == 0`, `status == 'Active'`, and `createdAt == request.time`.
3. `registrationNumber`, `createdByUid`, `createdAt`, `visibility`, and `isSeededDemo` are immutable after creation.
4. Executing an ownership transfer MUST atomically increment `transferCount` by `1` on `/vehicles/{regKey}` AND create the matching sequential `/vehicles/{regKey}/transfers/tx_<N>` ledger entry in the same batch/transaction (`existsAfter` / `getAfter` guarantee).
5. Ownership transfer ledger documents (`/vehicles/{regKey}/transfers/{transferId}`) and `/auditLogs/{logId}` are strictly append-only (no `update` or `delete`).
6. Sensitive PII (`ownerPhone`, `ownerEmail`, `ownerAddress`, `chassisNumber`, `engineNumber`) is isolated under `/vehicles/{regKey}/private/officerDetails` and readable/writable ONLY by the registering officer or a Super Admin.
7. Super Admin privileges (`isSuperAdmin()`) are verified exclusively via the bootstrapped runtime email (`daresh.250021@aiml.ritchennai.edu.in`) or a trusted `/admins/{uid}` document with `role == 'super_admin'`.

## 2. Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Vehicle Creation**: Anonymous request creating `/vehicles/TN-09-AA-1111`.
2. **Identity Spoofing on Create**: Verified user setting `createdByUid: "other-officer-uid"`.
3. **Shadow Field Injection**: Vehicle payload containing extra undocumented key `isAdminApproved: true`.
4. **Path/Key Mismatch**: Creating `/vehicles/TN-09-AA-1111` with `registrationNumber: "KA-01-BB-2222"`.
5. **Resource Poisoning (1MB ID)**: Document ID exceeding 20 chars or containing invalid symbols.
6. **Client Timestamp Forgery**: Setting `createdAt` or `updatedAt` to a backdated timestamp instead of `request.time`.
7. **Orphaned Transfer (No Atomic Parent Increment)**: Creating `/vehicles/TN-09-AA-1111/transfers/tx_1` without updating parent `transferCount` in the same batch.
8. **Transfer Count Skipping**: Updating `transferCount` from `0` to `5` directly.
9. **Immutable Field Mutation**: Updating `createdByUid` or `registrationNumber` on an existing vehicle.
10. **Transfer Ledger Tampering**: Attempting `update` or `delete` on `/vehicles/TN-09-AA-1111/transfers/tx_1`.
11. **PII Blanket Read**: Non-owner, non-Super-Admin signed-in user reading `/vehicles/TN-09-AA-1111/private/officerDetails`.
12. **Self-Assigned Super Admin**: Signed-in non-Super-Admin writing `/admins/{uid}` with `role: "super_admin"` or reading `/auditLogs`.
