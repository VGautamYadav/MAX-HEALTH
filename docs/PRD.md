# PRD: MAX HEALTH Online Patient Management System

Source: Hospital_Portal_Report.docx. Items marked **Proposed** are additions that are not in the report.

## 1. Problem
Patients need to book appointments, view medical reports and receive consultation details. The system must protect patient information and avoid scheduling conflicts.

## 2. Users
| User | Main need |
| --- | --- |
| Patient | Book visits and privately see own reports and details |
| Doctor | Accurate schedule |
| Reception staff | Same slot list as online booking |
| Privacy staff | Review access history |
| Product Owner | Approve, hold or stop each release |

Other stakeholders (nurses, laboratory, records, IT, security, caregivers, help desk) are listed in Phase 1 of the report.

## 3. Scope
**In:** online and staff-assisted booking, reports, consultation details, account recovery, access history, staged rollout.
**Out:** payments, billing, new medical services.
**Note:** the report also excludes writing the software. Building it is an extension of that exercise.

## 4. Functional requirements
| ID | Priority | Requirement | Acceptance check |
| --- | --- | --- | --- |
| FR-01 | Must | Sign-in for private reads and booking; access ends on sign-out | Old session gets no data and makes no booking |
| FR-02 | Must | Patients access only their own records | Direct requests by another patient are denied |
| FR-03 | Must | List open slots; recheck on submission | Stale or blocked selection is rejected |
| FR-04 | Must | Save once, then confirm reference, doctor, date, start | One matching record; failed save shows no success |
| FR-05 | Must | No overlapping visits for a doctor on any channel | Racing requests give one success |
| FR-06 | Must | Show own released reports with type and date | Unreleased report is hidden and denied |
| FR-07 | Must | Show doctor, date, time, location or joining instructions, status | Matches source after a change |
| FR-08 | Should | Owner cancels before start | Reject at or after start; reopen only if unblocked |
| FR-09 | Should | Doctor blocks own unbooked slots | Booked and other doctors' slots are unchanged |
| FR-10 | Must | Reception books with the same clash checks | Staff versus online race gives one success |
| FR-11 | Must | Log views and attempts on reports and details | Only privacy staff can read the log |
| FR-12 | Must | Verified account recovery with owner notice | Bad proof fails; old sessions end |
| FR-13 (**Proposed**) | Must | Create a patient account only after identity is verified, and link it to exactly one patient record | Valid proof links the right record; wrong or expired proof, duplicate accounts and unclear matches are refused and sent to records staff |
| FR-14 (**Proposed**) | Must | List the signed-in patient's own appointments with reference, doctor, date, start time and status | A new or staff-made booking appears once after refresh; other patients cannot see it |
| FR-15 (**Proposed**) | Must | Authorized scheduling staff add and remove blocked times in the shared schedule; existing bookings are preserved | A blocked slot is hidden and rejected on submission; blocking a booked slot and unauthorized edits are refused |

## 5. Quality requirements (sample targets to be confirmed by a hospital)
| ID | Target |
| --- | --- |
| NFR-01 | Reject protected requests at or after 15 minutes of inactivity |
| NFR-02 | Zero disclosures in 1,000 unauthorized attempts per release |
| NFR-03 | 95% of each view usable within 2 s at 100 concurrent users |
| NFR-04 | 99.9% monthly uptime, including maintenance |
| NFR-05 | Zero overlapping confirmed visits in 1,000 trials of 10 requests |
| NFR-06 | 1,000 of 1,000 confirmations match one saved appointment |

## 6. User stories
US-01 book, US-02 same-slot race, US-03 view report, US-04 block other patient, US-05 doctor blocks slot, US-06 consultation details, US-07 cancel, US-08 reception booking, US-09 access history, US-10 account recovery. Full Given/When/Then text is in Phase 5 of the report.

**Proposed new stories**
- **US-11 (FR-13):** Given a patient with one hospital record and no account, when they pass identity verification, then an account is linked to that record only.
- **US-12 (FR-14):** Given a signed-in patient with a booking, when they open their appointments, then only their own visits appear, each once.
- **US-13 (FR-15):** Given authorized scheduling staff and an open slot, when they block it, then no channel can book it.

## 7. Release plan
| Stage | Release |
| --- | --- |
| 0 | Readiness with synthetic data |
| 1 | Account creation, consultation details, sign-in, recovery, access history |
| 2 | Booking pilot (online and reception), appointment list, staff blocking |
| 3 | Reports pilot |
| 4 | General release of all thirteen Must requirements, clinic by clinic |
| 5 | Cancellation and doctor blocking, if approved |

**Stop rule:** any data leak or confirmed double booking stops the rollout.
**Rollback:** within 60 minutes with no confirmed appointment lost. Existing booking stays until 30 stable days.

## 8. Conflict check

### FR-01 and FR-04
**No direct contradiction.** FR-01 controls who may book; FR-04 controls how a booking is saved and confirmed. There is an unstated edge case between them.

| Case | Proposed handling |
| --- | --- |
| Session expires or user signs out before the save | Reject; save nothing |
| Session ends after the save but before confirmation arrives | Keep the booking; show it only after signing in again |
| User retries after a lost response | **Proposed:** send a request ID so the retry returns the same booking |

### Three gaps now fixed (pending approval)
| Gap | Fix |
| --- | --- |
| No account creation or record linking | FR-13 |
| Appointment list undefined | FR-14, used by FR-02 and FR-04 |
| No required source for blocked times | FR-15; FR-09 stays optional doctor self-service |

### Remaining gaps
| # | Gap | Proposed fix |
| --- | --- | --- |
| 1 | Staff and doctor roles are used but not defined | Add a role and permission table |
| 2 | The 2 to 3 go rule checks report access before reports are live | Say this check runs in the test environment |
| 3 | Rooms and equipment may cause clashes but have no FR | Confirm whether they are needed |

These need approval before being treated as requirements.

### Added checks and risk
- NFR-02 attempts include account creation and the appointment list. NFR-03 and NFR-04 include the appointment list view.
- **R12, wrong account linking** (P 2, I 5, exposure 10): verify identity and refuse unclear matches. Any disclosure triggers STOP.

| Workflow | FR | NFR | Story | Stage | Risk |
| --- | --- | --- | --- | --- | --- |
| Account creation | FR-13 | NFR-02 | US-11 | 1 | R12, R1 |
| Appointment list | FR-14, FR-02 | NFR-02, 03, 04 | US-12 | 2 | R1, R5 |
| Staff blocking | FR-15, FR-03 | NFR-05 | US-13 | 2 | R2, R8, R9 |

## 9. Open decisions
- Proof accepted for account creation (FR-13).
- Who may block times, and whether the existing system also supplies blocks (FR-15).
- One patient per doctor at a time, time zone, booking channels.
- Report date field and source of consultation details.
- Identity checks for recovery; who reads access history and for how long.
- Named Product Owner and final targets.

**Status: HOLD live rollout** until test evidence and approvals exist.
