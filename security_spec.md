# Security Specification: Vanguard Ops Player Database

## 1. Data Invariants
1. A player profile at `/users/{userId}` can ONLY be read, created, or updated by the authenticated, email-verified user whose `request.auth.uid == userId`.
2. New profiles MUST initialize with `credits == 0` and `cashPoints == 0` (zero starting currency).
3. `uid` and `createdAt` are immutable after creation; `updatedAt` must always equal `request.time`.
4. All array fields (`unlockedOperatorIds`, `unlockedSkinIds`, `claimedMissionIds`) are strictly size-bounded and element-type guarded.
5. Users cannot bypass character unlocks by equipping an operator ID not present in `unlockedOperatorIds`, nor inject arbitrary currency amounts outside bounded action branches.
6. No unauthenticated or cross-user list/get access is permitted on `/users/{userId}`.

## 2. "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/users/user_abc`.
2. Authenticated User A reading User B's `/users/user_b` profile.
3. Unauthenticated `list` query on `/users`.
4. Authenticated User A running a collection-wide `list` query on `/users`.
5. Creating a `/users/{uid}` profile with `credits: 999999` instead of `0`.
6. Creating a `/users/{uid}` profile with `cashPoints: 5000` instead of `0`.
7. Creating a profile with spoofed `uid: "other_user"`.
8. Shadow field injection (`isAdmin: true` or `vip: true`) during create or update.
9. Updating `createdAt` or `uid` after profile creation.
10. Equipping a locked character (`selectedOperatorId: "silvester_jais"`) not in `unlockedOperatorIds`.
11. Resource exhaustion / Denial-of-Wallet attack (`displayName` > 64 chars or `unlockedOperatorIds` > 60 items).
12. Client-forged timestamp (`updatedAt: "2020-01-01T00:00:00Z"` instead of server `request.time`).
