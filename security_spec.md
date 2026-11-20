# Soniclet Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Admin-Only Mutations**: Only verified administrators (`request.auth != null && request.auth.token.email_verified == true` AND either bootstrapped owner `kexorastudio@gmail.com` or active record in `/admins/{uid}`) may create, update, or delete any document in `/themes`, `/songs`, or `/admins`.
2. **PII Isolation**: `/admins/{adminUid}` contains administrator email addresses and is strictly unreadable and unwritable by non-admins.
3. **Blocked Content Isolation**: Any theme or song with `isBlocked == true` is unreadable (both `get` and `list`) by public/non-admin clients. Public clients must query with `where('isBlocked', '==', false)`.
4. **Relational Integrity (Master Gate)**: A song in `/songs/{songId}` cannot be created or moved to a `themeId` that does not exist in `/themes/{themeId}`.
5. **Immutable Provenance & Temporal Integrity**: `id`, `createdBy`, and `createdAt` are strictly immutable after creation, and `createdAt`/`updatedAt` must always equal `request.time`.
6. **Zero Shadow Fields & Bounded Strings/Arrays**: Every document write is gated by `hasAll` + `hasOnly`, strict type checks, `.size()` bounds on every string/array, regex validation on all IDs/colors, and `affectedKeys().hasOnly(...)` on every update.
7. **Zero-PII Ephemeral Presence**: `/livePresence/{sessionId}` stores only random `sessionId`, `themeId`, `isActive`, `isPlaying`, and `updatedAt == request.time`. Public listeners cannot inject shadow fields, poison IDs, or delete other listeners' presence records.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Be Rejected)
1. **Unauthenticated Song Injection**: Anonymous user tries `create` on `/songs/hack-song`.
2. **Non-Admin Authenticated User Song Injection**: Signed-in normal user (`attacker@gmail.com`) tries `create` on `/songs/hack-song`.
3. **Unverified Admin Email Spoof**: User with `email: "kexorastudio@gmail.com"` and `email_verified: false` tries `create` on `/themes/spoof`.
4. **Privilege Escalation (Self-Admin)**: Signed-in user tries `create` on `/admins/{ownUid}` with `role: "superadmin"`.
5. **PII Blanket Read on `/admins`**: Regular authenticated user tries `get` or `list` on `/admins`.
6. **Blocked Song Leak**: Public user tries `get` on a song with `isBlocked: true`, or runs unfiltered `list` on `/songs`.
7. **Shadow Field Injection on Song Update**: Admin tries `update` on `/songs/s1` adding ghost field `isFeatured: true`.
8. **Orphaned Song Creation**: Admin tries `create` on `/songs/orphan1` referencing non-existent `themeId: "non-existent-theme"`.
9. **Immutable Field Tampering**: Admin tries `update` on `/songs/s1` modifying `createdBy` or `createdAt`.
10. **Client Timestamp Forgery**: Admin tries `create` on `/themes/new-theme` with client-forged `createdAt` instead of `request.time`.
11. **Value / Resource Poisoning**: Admin tries `update` on `/songs/s1` with 2000-character `title` or invalid `accentColor: "red"` on `/themes/raju-mistri`.
12. **Presence Payload Poisoning**: Public client tries `create` on `/livePresence/../../../bad` or injects `email: "leak@test.com"` into `/livePresence/valid-session-id-1234`.
