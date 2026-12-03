# Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Admin-Only Mutations:** Only an authenticated, email-verified league administrator (`ov3rdozze@gmail.com` or an existing `/admins/{uid}` record) may create, update, or delete records in `teams`, `matches`, `news`, `mvpAwards`, `leagueConfig`, or `admins`.
2. **Public Read-Only Portal Data:** Unauthenticated and authenticated portal visitors may read (`get`, `list`) non-PII public league collections (`teams`, `matches`, `news`, `mvpAwards`, `leagueConfig/settings`, `leagueConfig/finalFour`). Personal PII (`email`, `phone`, `address`) is never stored in public collections.
3. **Referential Integrity:** Every `Match` document created must reference two distinct valid team IDs (`homeTeamId != awayTeamId`) that exist in `/teams/`. Every `RoundMvpAward` must reference an existing team ID in `/teams/`.
4. **Strict Field Allowlisting & Boundary Caps:** Every collection enforces `keys().hasAll(...)` and `keys().hasOnly(...)` on create, strict `affectedKeys().hasOnly(...)` on update, immutable `id` fields, type checks, and explicit `.size()` bounds on all strings and bounded arrays (`galleryImages.size() <= 4`, `qualifiedTeamIds.size() <= 4`, `manualOrder.size() <= 20`).
5. **Path Variable Hardening:** All document IDs (`teamId`, `matchId`, `newsId`, `awardId`, `uid`) must match `^[a-zA-Z0-9_-]+$` and `size() <= 128`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Write:** Anonymous visitor attempts `setDoc(/matches/m99, {...})` -> `PERMISSION_DENIED`.
2. **Non-Admin Signed-In User Write:** Random Google user attempts `updateDoc(/teams/kozyri, { name: "HACKED" })` -> `PERMISSION_DENIED`.
3. **Email Spoofing (`email_verified: false`):** Token has `email: "ov3rdozze@gmail.com"` with `email_verified: false` -> `PERMISSION_DENIED`.
4. **Privilege Self-Escalation:** Non-admin authenticated user attempts `setDoc(/admins/attackerUid, { uid: "attackerUid", role: "admin" })` -> `PERMISSION_DENIED`.
5. **PII / Admin Registry Scraping:** Non-admin attempts `getDocs(/admins)` -> `PERMISSION_DENIED`.
6. **Shadow/Ghost Field Injection:** Admin attempts `setDoc(/teams/t1, { ...validTeam, isVerified: true })` -> `PERMISSION_DENIED`.
7. **Path Poisoning (Oversized / Malformed Doc ID):** Attempt `getDoc(/teams/../../secret)` or 200-char ID -> `PERMISSION_DENIED`.
8. **Immutable ID Mutation:** Admin attempts `updateDoc(/matches/m1, { id: "m999" })` -> `PERMISSION_DENIED`.
9. **Orphan Match / Same-Team Match:** Admin creates match with `homeTeamId: "kozyri", awayTeamId: "kozyri"` or nonexistent team ID -> `PERMISSION_DENIED`.
10. **Oversized Payload / DoW Attack:** Admin creates `news` doc with `content` > 20,000 chars or `galleryImages` array > 4 items -> `PERMISSION_DENIED`.
11. **Invalid Enum / Value Poisoning:** Admin updates match `status` to `"hacked"` or `homeScore` to a string `"99"` -> `PERMISSION_DENIED`.
12. **PII Injection on Public Teams:** Attempt to include `contactEmail` or `contactPhone` inside `/teams/{teamId}` -> `PERMISSION_DENIED`.
