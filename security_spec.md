# Firestore Security Specification — SMK Muhammadiyah 04 Bangsri

## 1. Data Invariants
1. **Default Deny**: Every unmatched path is denied read and write access.
2. **PII Isolation (`ppdb`)**: Student registration records contain names, phone numbers, parent names, and home addresses. Unauthenticated or non-staff users can NEVER `get`, `list`, `update`, or `delete` `/ppdb/{registrationId}`.
3. **Controlled Public Intake (`ppdb` create)**: Unauthenticated users may only `create` a `/ppdb/{registrationId}` document if:
   - Required fields exist and NO unexpected shadow fields are supplied (`hasAll` + `hasOnly`).
   - `status == 'Menunggu Verifikasi'` and `source == 'Online'` and `notes == ''`.
   - `majorChoice` is strictly in `['TKR', 'TSM', 'TITL', 'DKV']`.
   - `track` is strictly in `['Reguler', 'Prestasi']`.
   - If `track == 'Prestasi'`, `achievementTitle` (>= 3 chars) and `achievementLevel` (valid enum) are required.
   - `createdAt == request.time` and `updatedAt == request.time`.
4. **Public Editorial Isolation (`berita`)**: Public users can only `get` or `list` articles where `isPublished == true && status == 'tayang'`. Only verified `admin` or `staff` can read drafts/review queue or mutate articles. Only `admin` can delete articles.
5. **Single Public Config (`config/ppdb`)**: Public users can only `get` `config/ppdb` (no `list`, no write). Only `admin` can write/update.
6. **Admin RBAC (`admins/{adminUid}`)**: Role checks NEVER trust client-sent role fields or custom claims. Bootstrap admin is the verified runtime owner email (`thelejendofujang@gmail.com` with `email_verified == true`), and delegated staff/admins are looked up from `/admins/{uid}` with `active == true`.
7. **Append-Only Audit Logs (`audit_logs`)**: Staff/admins can read and append logs with `actorUid == request.auth.uid` and `createdAt == request.time`; nobody can update or delete logs.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. Public `create` on `/ppdb/bad1` with `status: "Diterima"` (state shortcutting).
2. Public `create` on `/ppdb/bad2` with `source: "Offline"` (source spoofing).
3. Public `create` on `/ppdb/bad3` with shadow field `isVerified: true` (shadow update / mass assignment).
4. Public `get` or `list` on `/ppdb` (PII scraping).
5. Public `create` on `/ppdb/bad5` with `track: "Beasiswa"` (invalid track enum).
6. Public `create` on `/ppdb/bad6` with `track: "Prestasi"` and empty `achievementTitle: ""` (missing conditional proof).
7. Public `create` on `/ppdb/bad7` with forged `createdAt: "2020-01-01T00:00:00Z"` (timestamp spoofing).
8. Public `create` on `/ppdb/bad8` with oversized ID (> 128 chars or special chars) (ID poisoning).
9. Non-admin `update` on `/config/ppdb` setting `ppdbOpen: false` (unauthorized config hijack).
10. Unverified email matching bootstrap admin accessing `/ppdb` (email spoofing attack with `email_verified: false`).
11. Public `list` on `/berita` without filtering `isPublished == true && status == 'tayang'` (draft leak).
12. Authenticated staff trying to `update` their own `/admins/{uid}` document to `role: "admin"` (privilege escalation).
