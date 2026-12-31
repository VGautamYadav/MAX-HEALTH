# Build Instructions: MAX HEALTH Portal

Read PRD.md first. The tech stack and structure here are **proposals**; the report does not choose any.

## Rules
1. Build only FR-01 to FR-15. Build the Must items first.
2. Use synthetic data only. Never use real patient records.
3. Check permissions on the server for every request.
4. Finish and test one workflow before starting the next.
5. Ask before adding features or changing a requirement.

## Stack
- Frontend: React
- Backend: Node.js with Express
- Database: PostgreSQL
- Tests: Jest and Supertest, k6 for load

## Folder structure
```
hospital-portal/
  client/
  server/
    auth/  registration/  schedule/  appointments/  reports/  consultations/  audit/
  db/migrations/
  tests/
  docs/        PRD.md, REPORT_FORMAT.md, INSTRUCTIONS.md
```

## Data tables
users, patients, doctors, appointments, doctor_blocks, consultations, reports, access_log, recovery_requests, registration_requests

Make `users.patient_id` unique so one patient record has only one account (FR-13).

## Double-booking protection (FR-05)
```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE appointments ADD CONSTRAINT no_overlap
EXCLUDE USING gist (
  doctor_id WITH =,
  tstzrange(starts_at, ends_at, '[)') WITH &&
) WHERE (status = 'confirmed');
```
The `[)` range allows 10:30 to follow a visit ending at 10:30.

This does not cover blocked times. Booking and staff or doctor blocking (FR-15, FR-09) must each lock the same doctor row in a transaction, then check before saving.

## Booking flow (FR-01, FR-03, FR-04)
1. Check the session and role.
2. Look up the request ID; if this user already used it, return that booking.
3. Start a transaction and lock the doctor row.
4. Check that the slot is open and not blocked.
5. Save the appointment with a unique reference and request ID.
6. Commit, then send the confirmation.
7. On any failure, show no success message.

## Build order
| Step | Build | Requirements |
| --- | --- | --- |
| 1 | Database, roles, test data | Setup |
| 2 | Sign-in, sign-out, recovery, access log | FR-01, 02, 11, 12 |
| 3 | Account creation, consultation details | FR-13, 07 |
| 4 | Staff blocking, slots, booking, reception booking, appointment list | FR-15, 03, 04, 05, 10, 14 |
| 5 | Reports | FR-06 |
| 6 | Full testing and rollback rehearsal | NFR-01 to 06 |
| 7 | Cancellation and doctor self-blocking, if approved | FR-08, 09 |

## Done means
- The acceptance check for the requirement passes.
- Denied cases are tested as well as allowed ones.
- Earlier tests still pass.
- Results are recorded with tester and date.

## Stop conditions
A data leak or double booking stops the release. Disable the affected function, keep confirmed appointments, fix the cause and retest.
