# Security Specification — Friends Forever

## 1. Data Invariants
1. **No PII in public collections**: `photos`, `messages`, `quizQuestions`, and `quizScores` contain only display names and opaque UIDs. Personal email addresses live strictly in `/users/{userId}` with owner-only `get`, `create`, and `update` access (`list` denied).
2. **Author identity integrity**: Every document written to `photos`, `messages`, `quizQuestions`, and `quizScores` must match `request.auth.uid` on its author/player ID field and require `request.auth.token.email_verified == true`.
3. **Immutable ownership & timestamps**: `authorId`, `playerId`, `userId`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
4. **Atomic like synchronization**: Creating or deleting `/photos/{photoId}/likes/{userId}` requires atomically incrementing or decrementing `/photos/{photoId}.likesCount` by exactly 1 in the same write batch (`getAfter`).
5. **Bounded payloads & valid IDs**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (length ≤ 128). Every string and array enforces strict min/max size bounds.

## 2. The "Dirty Dozen" Attack Payloads
1. **Spoofed authorId on Photo create**: `{ authorId: "someone_else", title: "Fake", isPublic: true }` → `PERMISSION_DENIED`
2. **Shadow field injection on Message create**: `{ title: "Hi", body: "Yo", isVerified: true, isPublic: true }` → `PERMISSION_DENIED`
3. **Oversized imageSource poisoning**: `{ imageSource: "<900KB string>" }` → `PERMISSION_DENIED`
4. **Unverified admin email spoof**: `auth: { email: "spapuni3@gmail.com", email_verified: false }` deleting another user's message → `PERMISSION_DENIED`
5. **Blanket list query on `/users`**: `getDocs(collection(db, 'users'))` → `PERMISSION_DENIED`
6. **Non-atomic photo like increment**: Updating `/photos/{id}.likesCount` without creating `/likes/{uid}` → `PERMISSION_DENIED`
7. **Mutating `authorId` on Photo update**: Changing `authorId` from owner to another UID → `PERMISSION_DENIED`
8. **Invalid category enum on Photo create**: `{ category: "Hacked" }` → `PERMISSION_DENIED`
9. **Client-forged `createdAt` timestamp**: `{ createdAt: new Date("2099-01-01") }` → `PERMISSION_DENIED`
10. **Quiz score tampering**: Calling `updateDoc` on `/quizScores/{scoreId}` → `PERMISSION_DENIED`
11. **Quiz question options array overflow**: `options: ["a","b","c","d","e"]` (length > 4) → `PERMISSION_DENIED`
12. **Blanket list query without `isPublic == true`**: `getDocs(collection(db, 'photos'))` with no `where` clause → `PERMISSION_DENIED`
