# Firestore Security Specification

## 1. Data Invariants
1. Every document in `/users/{userId}` MUST belong to an authenticated, email-verified user (`uid == userId == request.auth.uid`) on creation.
2. Only `yntopupstore@gmail.com` (with `email_verified == true`) can be granted `admin` role or create `/admins/{adminId}` entries.
3. Non-admin users MUST NOT set `role: 'admin'` or `banned: true` on creation, and MUST NOT modify `role`, `banned`, `uid`, `email`, `registeredDate`, or `createdAt` on update.
4. Banned users (`existing().banned == true`) cannot update their profile.
5. All `createdAt` and `updatedAt` timestamps MUST equal `request.time`.
6. Document IDs MUST match `^[a-zA-Z0-9_-]+$` and be <= 128 characters.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read or write on `/users/{userId}`.
2. User creating `/users/{otherUid}` where `userId != request.auth.uid`.
3. User creating `/users/{uid}` with `role: 'admin'` (self-assigned privilege escalation).
4. User creating `/users/{uid}` with `email_verified: false` (email spoofing).
5. User creating `/users/{uid}` with an extra shadow field `isSuperAdmin: true`.
6. User creating `/users/{uid}` with a spoofed `email` that differs from `request.auth.token.email`.
7. User creating `/users/{uid}` with invalid `whatsapp` (e.g., `"abc"` or > 20 chars).
8. User creating `/users/{uid}` with client-forged `createdAt` not equal to `request.time`.
9. User updating `/users/{uid}` to change `role` from `'user'` to `'admin'` or `banned` from `true` to `false`.
10. Non-admin user reading (`get`) or listing (`list`) another user's `/users/{otherUid}` document (PII isolation).
11. Banned user updating their `whatsapp` or `displayName` on `/users/{uid}`.
12. Path ID poisoning on `/users/{1500_char_id}` or invalid characters in document ID.
