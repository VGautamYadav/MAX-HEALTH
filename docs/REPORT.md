# MAX HEALTH: Online Patient Management System

Name, roll number and department are unassigned.  
SDLC phase — Planning and requirements · Healthcare

**HOLD for live rollout.** Patients need private records and reliable booking across channels.

Included | Not included
---|---
Synthetic portal, staff workflow, local tests | Billing, new services, live data, optional changes without approval

The team delivers a local app, reproducible checks and this report. Production identity, infrastructure and release decisions remain open.

Phase | Deliverable | Main question
---|---|---
 1 | Stakeholders |Whose work changes?
 2 | Functional requirements |What must each role be able to do?
 3 | Non-functional requirements |Which measurements determine readiness?
 4 | Requirements review |Where do requirements conflict?
 5 | User stories |How will users know each task worked?
 6 | Process model and rollout |How can a clinic roll back safely?
 7 | Release decisions |Who can authorize a release?
 8 | Risk register |Which failures stop rollout?
 9 | Traceability |Does each workflow have a test?

## 1. Stakeholders

Stakeholder | Need | Fear
---|---|---
Patients and caregivers | Private, understandable visits | Wrong record
Doctors and nurses | Accurate times | Clashes
Reception and scheduling | Shared availability | Lost booking
Laboratory and records | Controlled release and linking | Premature disclosure
Privacy, security and IT | Audit and recovery | Undetected misuse
Help desk | Reliable proof checks | Impersonation
Product Owner | Evidence | Unsafe launch

Who issues proof? Which system owns availability? Who approves restart?

## 2. Functional requirements

Assumptions for the demo include UTC, half-hour visits, distinct staff roles and simulated one-time proof.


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


## 3. Non-functional requirements

Sample targets only.

ID | Area and target | Verification
---|---|---
| NFR-01 | Reject protected requests at or after 15 minutes of inactivity | Expire session at boundary |
| NFR-02 | Zero disclosures in 1,000 unauthorized attempts per release | Inspect denied responses |
| NFR-03 | 95% of each view usable within 2 s at 100 concurrent users | Measure browser usability under load |
| NFR-04 | 99.9% monthly uptime, including maintenance | Monitor all downtime monthly |
| NFR-05 | Zero overlapping confirmed visits in 1,000 trials of 10 requests | Race ten submissions per slot |
| NFR-06 | 1,000 of 1,000 confirmations match one saved appointment | Compare responses with database |

## 4. Requirements review

Requirement | Problem | Fix | Why | Decision
---|---|---|---|---
FR-13 | Missing enrollment | Verify and link once | Prevent mislinking | Proposed
FR-14 | No list | Owner-filtered visits | Find staff bookings | Proposed
FR-15 | Missing closures | Scheduling controls | Maintain availability | Proposed
FR-05 | Concurrent writes | Client-only check | Stale reads | Rejected
FR-04 | Lost response | Request ID | Safe retry | Adopted locally

## 5. User stories

**US-01** As a patient, I want to reserve an open time so that I can plan a visit. Given a valid session, when I confirm, then one reference appears.

**US-02** As a receptionist, I want to avoid clashes so that the schedule stays reliable. Given one slot, when two channels race, then one succeeds.

**US-03** As a patient, I want to read a released report so that I can see my results. Given a released result, when I open it, then its content appears.

**US-04** As a patient, I want to keep records private so that others cannot read them. Given another account, when it requests my visit, then access is denied.

**US-05** As a doctor, I want to block my time so that I can manage availability. Given an open slot of mine, when I block it, then other schedules stay unchanged.

**US-06** As a patient, I want to check visit details so that I arrive prepared. Given a changed room, when I reopen the visit, then the new room appears.

**US-07** As a patient, I want to cancel before start so that another patient can book. Given a future visit, when I cancel, then only unblocked time reopens.

**US-08** As a receptionist, I want to book for a patient so that they can book offline. Given a patient record, when I reserve time, then their list updates.

**US-09** As a privacy officer, I want to review access so that I can investigate. Given a denied read, when I inspect history, then the attempt appears.

**US-10** As a patient, I want to recover access so that I can sign in again. Given valid proof, when I reset my password, then sessions end and a notice appears.

**US-11** As a patient, I want to create an account so that I reach my record. Given one match, when I prove identity, then one link is created.

**US-12** As a patient, I want to list my appointments so that I can check plans. Given a staff booking, when I refresh, then it appears once.

**US-13** As a scheduler, I want to close a slot so that unavailable times stay closed. Given an open time, when I block it, then both channels refuse booking.


## 6. Process model and rollout

Agile pilots allow feedback before wider exposure. A single Waterfall handoff delays that feedback.

Stage | Access | Release | Evidence
---|---|---|---
0 | Test team | Synthetic fixtures | Isolation
1 | Limited accounts | Identity including FR-13, consultation, audit | Proof and denial tests
2 | Pilot clinic | Booking, FR-14 and FR-15 | Race checks and test-environment report privacy
3 | Pilot patients | Reports | Release filtering
4 | Clinic by clinic | All 13 Must items | All targets and approval
5 | Approved users | FR-08 and FR-09 | Separate approval and tests

Pause on missing evidence. For disclosure or duplicate booking disable the affected workflow, preserve confirmed visits, revert the application within 60 minutes and reconcile references. Retain existing booking for 30 stable days.

## 7. Release decisions

Transition | Go | Stop
---|---|---
0 → 1 | Verified linking and identity | Wrong link
1 → 2 | Session and access checks | Disclosure
2 → 3 | Shared scheduling and report tests | Clash or disclosure
3 → 4 | All Must checks, uptime and rollback evidence | Any critical failure
4 → 5 | Explicit approval and optional checks | Unsafe change

Require Product Owner sign-off at every transition. The approver remains unnamed.


```mermaid
flowchart TD
  A[Finish current stage] --> B{Leak or double booking?}
  B -- Yes --> S[STOP, contain and fix]
  B -- No --> C{All checks and evidence pass?}
  C -- No --> H[HOLD]
  C -- Yes --> D{Product Owner approves?}
  D -- No --> H
  D -- Yes --> E[Move to next stage]
  S --> R[Retest and Product Owner authorizes restart]
  R --> A
  H --> A
```


## 8. Risk register

Illustrative likelihood and impact scores range from 1 to 5. Exposure is their product. R1–R11 are working assumptions because the source report was absent.

Risk | P | I | Exposure | Mitigate | Monitor | Manage
---|---|---|---|---|---|---
R1 Clash|3|5|15|Serialize writes|Conflict counts|Stop booking
R2 Disclosure|2|5|10|Owner checks|Audit|Contain
R3 Stale session|2|4|8|Timeout|Expired reads|Revoke
R4 Wrong details|3|3|9|Live joins|Source comparisons|Correct
R5 Premature report|2|5|10|Release filter|Denied reads|Stop reports
R6 Lost confirmation|3|3|9|Request IDs|Retries|Reconcile
R7 Recovery misuse|2|5|10|Proof|Notices|Revoke
R8 Bad block|3|4|12|Staff checks|Edit history|Restore
R9 Outage|2|5|10|Rehearse rollback|Uptime|Revert
R10 Slow views|3|3|9|Load testing|Latency|Hold
R11 Incomplete audit|2|4|8|Transactional logging|Missing events|Investigate
R12 Wrong account linking|2|5|10|Unique link|Referrals|Stop enrollment

Restart only after containment, correction, retesting and Product Owner approval.

## 9. Traceability

Workflow | FR | NFR | Story | Stage | Risk
---|---|---|---|---|---
reserve an open time|FR-01, FR-03, FR-04|NFR-01, NFR-03, NFR-06|US-01|2|R6
avoid clashes|FR-05|NFR-05|US-02|2|R1
read a released report|FR-06|NFR-02, NFR-03|US-03|3|R5
keep records private|FR-02|NFR-02|US-04|1|R2
block my time|FR-09|NFR-05|US-05|5|R8
check visit details|FR-07|NFR-02, NFR-03|US-06|1|R4
cancel before start|FR-08|NFR-05|US-07|5|R1
book for a patient|FR-10|NFR-05, NFR-06|US-08|2|R1
review access|FR-11|NFR-02|US-09|1|R11
recover access|FR-12|NFR-01, NFR-02|US-10|1|R7
create an account|FR-13|NFR-02|US-11|1|R12
list my appointments|FR-14|NFR-02, NFR-03, NFR-04|US-12|2|R10
close a slot|FR-15|NFR-05|US-13|2|R8

Open decisions include proof issuance, role assignments, time zone, retention, source systems, targets and approver. See PRD section 9.

## Test record

Test | Pass condition | Result | Tester and date
---|---|---|---
 FR-01 | Old session gets no data and makes no booking |Passed locally with synthetic fixtures|Codex · 2026-12-30 UTC
 FR-02 | Direct requests by another patient are denied |Passed locally with synthetic fixtures|Codex · 2026-12-30 UTC
 FR-03 | Stale or blocked selection is rejected |Passed locally with synthetic fixtures|Codex · 2026-12-30 UTC
 FR-04 | One matching record; failed save shows no success |Passed locally with synthetic fixtures|Codex · 2026-12-30 UTC
 FR-05 | Racing requests give one success |Passed locally with synthetic fixtures|Codex · 2026-12-30 UTC
 FR-06 | Unreleased report is hidden and denied |Passed locally with synthetic fixtures|Codex · 2026-12-30 UTC
 FR-07 | Matches source after a change |Passed locally with synthetic fixtures|Codex · 2026-12-30 UTC
 FR-08 | Reject at or after start; reopen only if unblocked |Not run, approval pending|—
 FR-09 | Booked and other doctors' slots are unchanged |Not run, approval pending|—
 FR-10 | Staff versus online race gives one success |Passed locally with synthetic fixtures|Codex · 2026-12-30 UTC
 FR-11 | Only privacy staff can read the log |Passed locally with synthetic fixtures|Codex · 2026-12-30 UTC
 FR-12 | Bad proof fails; old sessions end |Passed locally with synthetic fixtures|Codex · 2026-12-30 UTC
 FR-13 (**Proposed**) | Valid proof links the right record; wrong or expired proof, duplicate accounts and unclear matches are refused and sent to records staff |Passed locally with synthetic fixtures|Codex · 2026-12-30 UTC
 FR-14 (**Proposed**) | A new or staff-made booking appears once after refresh; other patients cannot see it |Passed locally with synthetic fixtures|Codex · 2026-12-30 UTC
 FR-15 (**Proposed**) | A blocked slot is hidden and rejected on submission; blocking a booked slot and unauthorized edits are refused |Passed locally with synthetic fixtures|Codex · 2026-12-30 UTC

NFR-01 | Reject expired session | Passed | Codex · 2026-12-30 UTC
NFR-02 | 1,000 unauthorized attempts without data | Passed | Codex · 2026-12-30 UTC
NFR-03 | Browser usability at 100 users | Not run, API only | —
NFR-04 | Monthly uptime | Not run | —
NFR-05 | 1,000 ten-way races | Passed | Codex · 2026-12-30 UTC
NFR-06 | 1,000 matching saved confirmations | Passed | Codex · 2026-12-30 UTC

FR-13 through FR-15 were initially marked Not run. Local results above reflect automated evidence. Hospital acceptance remains untested. The local migration rehearsal does not establish full production rollback capability.

## Outcome

Keep live rollout on hold. Staged release limits exposure while proof, monitoring and rollback decisions are pending.

## What students learn

A visible slot can become stale. Checking availability again inside the write transaction protects both channels. A successful local check establishes only the behavior exercised.

## Local verification notes

Codex ran the synthetic tests on 2026-12-30 UTC. Playwright completed patient booking, consultation and report viewing, scheduling edits, reception booking, privacy history and sign-out. The failure-injection test rejected a failed visit insert with no saved booking. The local schema rollback and database reopen took 56 ms and preserved both existing visits.

The first mixed load run encountered a connection reset. Another run reproduced it with established sessions. The final API test kept idle connections open for 120 seconds and used 100 pre-established sessions for one synthetic identity per role. The audit API now fetches 50 entries per page. These timings exclude browser rendering and initial authentication.

API | 95th percentile in milliseconds
---|---:
Session | 1573
Appointments | 903
Consultation | 717
Reports | 659
Report detail | 535
Available times | 1634
Audit | 695
Patient selector | 1043

All 100 concurrent sign-ins completed after changing login verification to asynchronous scrypt. The 95th percentile was 3,868 ms, above the two-second sample target. Hold release pending capacity testing, production proof and notification channels, and full end-to-end validation.
