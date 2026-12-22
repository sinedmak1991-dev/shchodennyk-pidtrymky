# Security Specification & Payload-First TDD — Журнал асистента вчителя

## 1. Data Invariants
1. **Role Isolation**: Only `admin` (bootstrapped admin email with `email_verified == true` or `/admins/{uid}` entry) can list all assistants and all students.
2. **Assistant Ownership**: An `assistant` can only read/write their own `/assistants/{uid}` workspace (`annualPlan`, `selfEducation`) and `/students/{studentId}` documents (and subcollections) where `student.assistantId == request.auth.uid`.
3. **Parent Read-Only & Strict Privacy**: A `parent` linked via `student.parentUid == request.auth.uid` can ONLY `read` `/students/{studentId}` and the 8 parent-visible subcollections (`correctionalClasses`, `schedule`, `attendance`, `diary`, `dynamics`, `socialEmotional`, `parentWork`). Parents receive `PERMISSION_DENIED` on all writes and on `annualPlan`, `selfEducation`, `supportTeam`, `teamMeetings`, and `notes`.
4. **Master Gate**: Every student subcollection verifies parent `/students/{studentId}` via `get()` so revoking `parentUid` or reassigning `assistantId` synchronously revokes subcollection access.
5. **Anti-Privilege Escalation**: Users cannot create or update their own `/users/{uid}` document with `role: 'admin'`, nor change their `role` field after creation unless performed by an admin.
6. **Strict Schema & Bounds**: Every string enforces `.size()`, every document ID enforces `isValidId()`, every write enforces `hasAll` + `hasOnly` (create) or `affectedKeys().hasOnly(...)` (update), and timestamps enforce `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Admin Registration**: `POST /users/{uid}` with `{ role: "admin" }` by non-admin -> DENIED.
2. **Role Escalation Update**: `PATCH /users/{uid}` changing `role` from `"parent"` to `"assistant"` -> DENIED.
3. **Parent Reading Private Notes**: `GET /students/{studentId}/notes/{noteId}` as linked `parent` -> DENIED.
4. **Parent Reading Assistant Annual Plan**: `GET /assistants/{assistantId}/annualPlan/{itemId}` as `parent` -> DENIED.
5. **Parent Writing Diary Entry**: `SET /students/{studentId}/diary/2026-10-12` as linked `parent` -> DENIED.
6. **Cross-Assistant Student Access**: `GET /students/{otherStudentId}` by another `assistant` -> DENIED.
7. **Shadow Field Injection**: `CREATE /students/{studentId}` with ghost key `isApproved: true` -> DENIED.
8. **ID Poisoning**: `CREATE /students/../../../bad$id` with invalid characters -> DENIED.
9. **Resource Exhaustion (1MB string)**: `CREATE /students/{studentId}/notes/{noteId}` with 6000+ char `content` -> DENIED.
10. **Timestamp Forgery**: `CREATE /students/{studentId}` with client-forged `createdAt` != `request.time` -> DENIED.
11. **Unverified Admin Email Spoof**: Request with admin email but `email_verified: false` -> DENIED.
12. **PII Scraping List Query**: Unfiltered `LIST /users` by non-admin -> DENIED.
