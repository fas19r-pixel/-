# Security Specification — Personal Daily Expense Tracker

## 1. Data Invariants
1. **Strict Ownership**: Every `UserProfile` document (`/users/{userId}`) and every `Transaction` document (`/transactions/{transactionId}`) is strictly owned by a single authenticated user (`request.auth.uid`). No cross-user read, list, create, update, or delete is permitted.
2. **Verified Email Mandate**: All write operations require `request.auth != null && request.auth.token.email_verified == true`.
3. **Positive Bounded Amounts**: Every transaction `amount` must be a finite number strictly greater than `0` and at most `1,000,000,000`.
4. **Immutable Ownership & Creation Time**: `userId` / `uid` and `createdAt` are immutable after document creation.
5. **Server Timestamp Integrity**: `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
6. **Strict Schema Enforcement**: Shadow fields and unknown keys are rejected via `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Identity Spoofing on Create**: Creating `/transactions/tx1` with `userId: "other_user_uid"`.
2. **Unverified Email Write**: Creating `/transactions/tx2` when `request.auth.token.email_verified == false`.
3. **Shadow Field Injection**: Creating `/transactions/tx3` with extra field `isAdmin: true`.
4. **Negative / Zero Amount**: Creating `/transactions/tx4` with `amount: -500` or `amount: 0`.
5. **Invalid Transaction Type**: Creating `/transactions/tx5` with `type: "transfer"`.
6. **ID Poisoning**: Creating `/transactions/invalid$$id` or a 200-char document ID.
7. **Oversized Note (Denial of Wallet)**: Creating `/transactions/tx6` with a 1,000-character `note` string (>300 max).
8. **Malformed Timestamp String**: Creating `/transactions/tx7` with `occurredAt: "not-a-date"`.
9. **Client-Spoofed Server Timestamp**: Creating `/transactions/tx8` with a past `createdAt` instead of `request.time`.
10. **Cross-User Query Scraping**: Listing `/transactions` without `where("userId", "==", request.auth.uid)`.
11. **Ownership Hijack on Update**: Updating `/transactions/tx1` to change `userId` to another UID.
12. **User Profile Privilege Escalation**: Creating or updating `/users/{uid}` with an unallowed `role: "admin"` field.
