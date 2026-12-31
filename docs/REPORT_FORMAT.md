# Document Format: MAX HEALTH Report

## Cover
- Name:
- Roll No:
- Department:
- Title: MAX HEALTH: Online Patient Management System
- SDLC phase: Planning and requirements
- Industry: Healthcare

## Front matter
1. Problem statement
2. Scope (table: Included | Not included)
3. Constraints
4. Team deliverables
5. Overview (table: Phase | Deliverable | Main question)

## Main sections
| Phase | Heading | Content | Table columns |
| --- | --- | --- | --- |
| 1 | Stakeholders | Core, often forgotten, three questions | Stakeholder, Need, Fear |
| 2 | Functional requirements | FR-01 to FR-15 (13 Must, 2 Should), priority and assumptions | ID, Priority, Requirement, Acceptance test |
| 3 | Non-functional requirements | Measurable targets | ID, Area and target, Verification |
| 4 | Requirements review | Accepted and rejected fixes | Requirement, Problem, Fix, Why, Decision |
| 5 | User stories | US-01 to US-13: As a / I want / so that; Given, When, Then | None |
| 6 | Process model and rollout | Agile vs Waterfall, stages, rollback, pause rule | Stage, Access, Release, Evidence |
| 7 | Release decisions | Approver, checklist, flow chart | Transition, Go, Stop |
| 8 | Risk register | R1 to R12, scoring, restart rule | Risk, P, I, Exposure, Mitigate, Monitor, Manage |
| 9 | Traceability | Coverage and open decisions | Workflow, FR, NFR, Story, Stage, Risk |

## End matter
- Test record (Test | Pass condition | Result | Tester and date)
- Outcome (one big launch vs staged rollout)
- What students learn

## Decision flow (for Phase 7)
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

## Updates to include in the report
- Phase 4: record the three gaps fixed by FR-13, FR-14 and FR-15 as proposed until approved.
- Phase 6 and 7: FR-13 joins Stage 1; FR-14 and FR-15 join Stage 2. General release needs all 13 Must requirements.
- Phase 9: add traceability rows for account creation, appointment list and staff blocking.
- Test record: add acceptance tests for FR-13 to FR-15, marked Not run.

## Writing rules
- Number every requirement, story and risk, and keep the IDs unchanged.
- Label assumptions and sample targets.
- Mark tests "Not run" until real evidence exists.
- Use synthetic patient data only.
