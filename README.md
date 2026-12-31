# MAX HEALTH

Synthetic training build only. Keep it private. Demo identities, passwords and proof codes are intentionally public. Never enter real patient data.

Use Node 24. Run `npm ci` then `npm start` and visit http://localhost:3000. The server creates portal.db on first use. Set PORTAL_DB to a new filename for a fresh fixture. Slots span the next 21 UTC days from initialization. Use a separate browser profile for each simultaneous role.

Expand **Demo accounts**, choose an account, then sign in. Maya and Sam are patients. Reception books for a selected record. Scheduling manages open times. Privacy reviews access attempts. Email addresses use the first name or role followed by @example.test. The starting password is Garden!2026.

For registration, open /register and use a fictional full name, a new email address and a matching password and confirmation. No code is required. Each registration creates a separate patient profile. Existing hospital records cannot be claimed through this page. For recovery use maya@example.test with 726104. Choose a password of eight or more characters. This synthetic recovery code expires after 24 hours from database creation and works once. Recovery invalidates sessions and creates an owner notice shown at next login. No external delivery, live proof service or hospital integration is configured.

## Implementation and evidence

React, Express and Node SQLite. A single deployment uses BEGIN IMMEDIATE to serialize changes across all doctors, fixed half-hour slots, unique slot and request constraints, and an overlap trigger. The suggested PostgreSQL architecture would need independent validation before a distributed rollout. Consultations read current visit and doctor rows. Report dates come from synthetic lab records.

- npm test runs isolated Supertest checks.
- npm run stress includes 1,000 groups of ten HTTP submissions plus privacy and confirmation checks.
- npm run browser builds and runs Playwright with /usr/bin/chromium.
- npm run readiness runs local API timing and a migration rollback exercise on a disposable database.

Read docs/REPORT.md for results and limitations. The three Markdown files have updated branding in docs. No live rollout authorized.

Run `node signin-load.js` for the separate concurrent login test. The two-second target remains unmet for sign-in.

## Interface

The patient Overview shows the next upcoming visit and recent released reports. Use Appointments for the full list and Reports for every released result. Reception and Scheduling counts reflect the selected doctor and day. Privacy counts reflect the entries loaded on screen. The portal honors the device's reduced-motion preference.

The weekly calendar starts on the current UTC day. Select a visit time for consultation details. Use the arrow buttons to browse weeks or Today to return. The login carousel advances manually. Motion is disabled when the device requests reduced motion.

### Additional browser checks

- `node account-test.js` uses a disposable database for registration and password reset. It checks password confirmation, code-free signup, first booking and recovery codes, signs in with the resulting credentials and signs out.
- `node preview-test.js` checks the running local demo at port 3000 with the original synthetic accounts and a seeded appointment in the next week. It creates session and audit entries, but leaves bookings and identity records unchanged. Use only on this synthetic demo.

The sign-in and appointment panels use the original hospital illustration in public/hospital.svg.

### Embedded preview login

The hosted preview and embedded demo use a Secure, HttpOnly, partitioned cookie to maintain sessions inside cross-site frames. Regular direct visits use a same-site HttpOnly cookie. When the browser or proxy rejects cookies, the login form retries once with a per-tab server-issued session identifier in the X-Portal-Session header. The same server session table, role, ownership and inactivity checks apply to all transports.

Tab sessions use sessionStorage. If the browser disables that storage too, the session remains in memory and refreshing requires signing in again. Tab credentials are accessible to same-origin scripts. Keep this synthetic demo separate from production medical systems.

Run `node embedded-test.js` against the running local demo to exercise all five accounts inside a cross-site frame with third-party cookies restricted. This test expects the initial demo passwords. It checks reload, sign-out and patient navigation without saving a booking.

## Consultation fees

The requested payment extension uses simulated payments only. The sample fee schedule in server.js uses Indian rupees. General medicine is ₹500, cardiology ₹1,200 and dermatology ₹800. These prices cover only the consultation. The server saves the price when the slot is booked and assigns sample fees to existing synthetic bookings on upgrade.

After booking, choose Simulate payment or Pay later. Patients can reopen an appointment to pay or see its receipt. Reception can simulate a payment for its own bookings. Payment status never cancels a reservation. No card details, UPI identifiers, payment gateway or real transfers are involved. This extension supersedes the original exclusion of payment screens for this demo only.
