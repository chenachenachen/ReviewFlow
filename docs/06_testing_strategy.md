
# ReviewFlow — Testing Strategy

**Document Version:** 0.1
**Status:** Initial Design

## 1. Purpose

This document defines the testing strategy,
verification methods, test scenarios, and acceptance
criteria for ReviewFlow.

The objective is to verify that the system:

- Satisfies its functional requirements.
- Enforces business rules consistently.
- Maintains valid domain state.
- Preserves data integrity and historical information.
- Handles invalid operations and unexpected failures.
- Supports a reliable end-to-end review workflow.

Testing shall cover both successful operations
and failure scenarios.

This document defines planned tests rather than
completed test results.

## 2. Testing Objectives

### 2.1 Functional Correctness

Verify that implemented functionality satisfies
the requirements specification.

### 2.2 Business Rule Compliance

Verify that invalid workflow operations are rejected,
including operations that bypass frontend restrictions.

### 2.3 Data Integrity

Verify that requirement versions, issue states,
effective version references, and review events
remain consistent.

### 2.4 Reliability

Verify that failed operations do not leave the
system in a partially updated or invalid state.

### 2.5 Usability

Evaluate whether the review interface supports
efficient information inspection, issue resolution,
and decision-making.

### 2.6 Extensibility

Verify that core workflow behavior remains independent
of a particular AI provider implementation.

## 3. Testing Principles

The testing strategy follows these principles:

- Tests shall be derived from requirements and
  accepted design decisions.
- Core business rules shall be independently testable.
- Tests shall cover valid and invalid operations.
- Boundary conditions shall be considered.
- Test data shall be reproducible.
- Automated tests shall not depend on external
  AI services during the initial MVP.
- Test failures shall provide meaningful information.
- Implementation changes shall not invalidate
  existing business rules without explicit review.

## 4. Testing Levels

### 4.1 Unit Testing

Unit tests verify individual business rules,
domain operations, and utility functions.

Primary targets include:

- Approval eligibility
- Issue resolution progress
- Valid review state transitions
- Version indicators
- Export eligibility
- Source reference validation

Unit tests should execute independently of
HTTP interfaces, external AI services,
and persistent databases.

Tools:

- pytest for backend logic
- Vitest for frontend logic

### 4.2 Integration Testing

Integration tests verify interactions between
application services, repositories, and databases.

Primary targets include:

- Requirement creation and persistence
- Version creation
- Issue resolution
- Approval and release
- Review event recording
- Transaction rollback
- Effective requirement export

Integration tests shall use an isolated test database.

### 4.3 API Testing

API tests verify the behavior of backend endpoints.

Primary targets include:

- Request validation
- Response structures
- Resource retrieval
- Invalid business operations
- Missing resources
- Error responses

Tests shall verify that protected workflow operations
cannot be bypassed through direct API requests.

FastAPI TestClient may be used for API testing.

### 4.4 Frontend Testing

Frontend tests verify component behavior,
state management, and user interaction.

Primary targets include:

- Requirement selection
- Source evidence highlighting
- Issue resolution feedback
- Review action availability
- Version history presentation
- Draft and server state separation
- Handling failed submissions

React Testing Library and Vitest may be used
for component and interaction testing.

### 4.5 End-to-End Testing

End-to-end tests verify the complete workflow
across the frontend, backend, and database.

The primary scenario covers:

1. Provide a sample source document.
2. Run mock requirement extraction.
3. Inspect extracted requirements and evidence.
4. Resolve identified issues.
5. Approve and release requirements.
6. Create and review a new version.
7. Export effective requirements.

The initial MVP requires at least one successful
manual end-to-end validation.

Automated browser testing may be introduced
using Playwright when appropriate.

### 4.6 Usability Evaluation

Usability evaluation assesses whether the
system addresses the intended user problems.

Potential evaluation metrics include:

- Task completion time
- Number of interaction steps
- Number of context switches
- Requirement review errors
- Subjective workload
- Perceived interface usability

Quantitative usability claims shall only be made
after conducting an appropriate evaluation.

## 5. Test Case Structure

Each test case shall contain:

- Test Case ID
- Related Requirements
- Related Design Decisions
- Preconditions
- Action
- Expected Result
- Test Level
- Implementation Status

Test cases may follow the Given-When-Then structure:

- Given: the initial system state
- When: the operation being performed
- Then: the expected system behavior

## 6. Core Test Cases

### TC-001 — Mock Requirement Extraction

Related: FR-001, FR-002, AC-001, ADR-010

Given a supported sample source document,

When mock extraction is executed,

Then the system creates the expected structured
requirements, issues, and source references.

Test Level: Integration / API
Scope: MVP

### TC-002 — Source Evidence Synchronization

Related: FR-004, AC-001, ADR-009

Given a requirement associated with source evidence,

When the user selects the requirement,

Then the correct source passages are highlighted
in the document viewer.

Test Level: Frontend
Scope: MVP

### TC-003 — Independent Issue Resolution

Related: FR-003, BR-001, BR-002, AC-002,
ADR-001, ADR-002

Given a requirement version containing two open
issues of the same type,

When the reviewer resolves one issue,

Then only the selected issue becomes resolved.

The other issue remains open.

Test Level: Unit / Integration
Scope: MVP

### TC-004 — Reject Invalid Normal Approval

Related: FR-005, BR-003, AC-003,
ADR-003, ADR-007

Given a pending requirement version containing
at least one unresolved issue,

When normal approval is requested,

Then the operation is rejected.

The review status, effective version reference,
and approval history remain unchanged.

Test Level: Unit / API
Scope: MVP

### TC-005 — Successful Approval and Release

Related: FR-005, FR-007, FR-008, BR-008,
AC-004, ADR-008

Given the latest pending requirement version
with all issues resolved,

When approval is requested,

Then:

- The version becomes approved.
- The effective version reference is updated.
- Approval and release events are recorded.

Test Level: Integration / API
Scope: MVP

### TC-006 — Invalid Review State Transition

Related: FR-005, BR-008, ADR-007

Given an approved or rejected requirement version,

When a new review decision is requested
for the same terminal version,

Then the invalid state transition is rejected.

Test Level: Unit / API
Scope: MVP

### TC-007 — Requirement Version Creation

Related: FR-006, BR-005, BR-006,
AC-005, ADR-005

Given an approved requirement version,

When its content is modified,

Then:

- A new version is created.
- The new version begins in the pending state.
- The version number increases.
- Relevant issues are reassessed.
- The previous content and review records
  remain unchanged.

Test Level: Integration
Scope: MVP

### TC-008 — Historical Version Preservation

Related: FR-006, BR-006, AC-005, ADR-005

Given a requirement containing multiple versions,

When a historical version is retrieved,

Then its original content and historical
review information remain available.

A direct attempt to overwrite historical
version content shall be rejected.

Test Level: Integration / API
Scope: MVP

### TC-009 — Effective Version Continuity

Related: FR-007, BR-007, AC-006, ADR-004

Given Version 2 is approved and effective,

When Version 3 is created,

Then:

- Version 3 becomes the latest version.
- Version 3 requires human review.
- Version 2 remains the effective version.
- Downstream export continues to use Version 2.

Test Level: Integration
Scope: MVP

### TC-010 — Effective Version Replacement

Related: FR-007, BR-008, AC-007,
ADR-004, ADR-008

Given an effective Version 2 and a pending
Version 3 that satisfies approval conditions,

When Version 3 is approved and released,

Then:

- Version 3 becomes effective.
- Version 2 is no longer effective.
- Version 2 retains its historical approval.
- Version 2 is excluded from subsequent exports.

Test Level: Integration / API
Scope: MVP

### TC-011 — Rejection of a New Version

Related: FR-005, FR-007, BR-007,
AC-008, ADR-004

Given an effective Version 2 and
a pending Version 3,

When Version 3 is rejected,

Then:

- Version 3 becomes rejected.
- Version 2 remains effective.
- Downstream export continues to use Version 2.

Test Level: Integration
Scope: MVP

### TC-012 — Controlled Data Export

Related: FR-009, BR-011, AC-009, ADR-007

Given requirements with different review
and release states,

When an export is requested,

Then:

- Only eligible effective versions are exported.
- Requirements without effective versions
  are excluded.
- Superseded versions are excluded.
- Pending and rejected versions are excluded.
- Requirement and version identifiers are preserved.

Test Level: Unit / Integration / API
Scope: MVP

### TC-013 — Transaction Rollback

Related: NFR-002, FR-007, FR-008, ADR-008

Given an approval and release operation,

When a failure occurs after an intermediate
database update but before transaction commit,

Then all related changes are rolled back.

The previous effective version, review status,
and review history remain unchanged.

Test Level: Integration
Scope: MVP

### TC-014 — Data Persistence

Related: NFR-008, AC-010

Given completed review operations,

When the backend application is restarted
and reconnects to the database,

Then all persisted requirement versions,
issue states, effective version references,
and review events remain available.

Test Level: Integration
Scope: MVP

### TC-015 — Invalid AI Provider Output

Related: FR-002, NFR-006, ADR-010

Given an AI provider returns malformed data,

When the extraction service validates the result,

Then invalid output is rejected.

No invalid requirement or incomplete extraction
result shall be persisted.

Test Level: Unit / Integration
Scope: MVP

### TC-016 — Invalid Source Reference

Related: FR-002, NFR-004, ADR-009

Given a source reference containing invalid
offsets or an incorrect excerpt,

When the reference is validated,

Then the invalid reference is rejected.

Valid Unicode code-point offsets shall also
be tested against the frontend representation.

Test Level: Unit / Frontend
Scope: MVP

### TC-017 — Draft State Isolation

Related: FR-004, NFR-002, ADR-012

Given a requirement displayed in the workspace,

When the user modifies its draft content
without submitting it,

Then the confirmed business data remains unchanged.

Test Level: Frontend
Scope: MVP

### TC-018 — Failed Submission Recovery

Related: FR-004, NFR-003, ADR-012

Given a user has entered unsaved modifications,

When the backend rejects the submission
or a network failure occurs,

Then:

- Confirmed server state remains unchanged.
- The draft remains available.
- An understandable error message is displayed.

Test Level: Frontend / Integration
Scope: MVP

### TC-019 — Review Event Traceability

Related: FR-008, BR-006, NFR-004

Given a requirement undergoes multiple review
and modification operations,

When its review history is retrieved,

Then the relevant actions, actors, timestamps,
requirement IDs, and version IDs are available.

Existing review events remain unchanged.

Test Level: Integration
Scope: MVP

### TC-020 — End-to-End Review Workflow

Related: FR-001 through FR-009

Given a supported sample requirements document,

When the reviewer completes the workflow
from extraction to approval and export,

Then the exported data contains the correct
effective requirements.

Test Level: End-to-End
Scope: MVP

### TC-021 — Clarification and Review Resumption

Related: FR-004, FR-005, ADR-007

Given a pending requirement version,

When clarification is requested,

Then the version enters needs_clarification.

Normal approval shall remain unavailable until
the version returns to pending and satisfies
all approval conditions.

Test Level: Unit / API
Scope: MVP

## 7. Boundary and Failure Scenarios

The following additional scenarios shall be
considered during implementation.

| Scenario | Expected Behavior |
|---|---|
| Empty document | Reject invalid input |
| Unsupported mock input | Report unsupported document |
| No identified issues | Permit otherwise eligible approval |
| Multiple unresolved issues | Block normal approval |
| Empty resolution explanation | Reject issue resolution |
| Empty requirement content | Reject invalid modification |
| Unknown requirement ID | Return resource-not-found error |
| Unknown version ID | Return resource-not-found error |
| Approval of outdated version | Reject operation |
| Repeated approval request | Reject without duplicate approval events |
| Requirement without effective version | Exclude from export |
| Cross-requirement version reference | Reject invalid reference |
| Invalid source offsets | Reject invalid reference |
| Database operation failure | Roll back related changes |
| Failed API request | Preserve unsaved draft |

Boundary scenarios shall be linked to detailed
test cases during implementation.

## 8. Future Extension Tests

### TC-022 — Concurrent Modification Detection

Related: FR-011, BR-009, BR-010,
AC-011, ADR-006

Given two users editing the same revision,

When the first user successfully submits a change
and the second user submits an outdated change,

Then the second submission is rejected
with a conflict response.

The latest persistent data and the second user's
draft remain available.

Test Level: Integration / API / Frontend
Scope: Extension

### TC-023 — Controlled Exceptional Approval

Related: FR-010, BR-004, AC-012, ADR-003

Given a requirement with unresolved issues,

When an authorized reviewer provides
a justification and acknowledges the risks,

Then exceptional approval is permitted
and the decision is recorded.

Unauthorized or incomplete requests
shall be rejected.

Test Level: Integration / API
Scope: Extension

## 9. AI Evaluation Strategy

Real AI evaluation is outside the initial MVP.

After integrating a real LLM provider,
a reference dataset shall be created.

The dataset should contain:

- Clear functional requirements
- Ambiguous requirements
- Incomplete requirements
- Conflicting specifications
- Multiple requirements in one passage
- Irrelevant source information
- Requirements with multiple evidence passages

AI outputs shall be evaluated against
human-annotated reference results.

Potential evaluation metrics include:

- Requirement extraction precision
- Requirement extraction recall
- Issue detection precision and recall
- Source evidence correctness
- Structured output validity
- Unsupported information rate
- Human correction effort

Evaluation shall distinguish between:

- AI interpretation quality
- Structured output validity
- Workflow correctness

The system shall not treat valid JSON output
as evidence of correct AI reasoning.

## 10. Test Data Management

Test data shall be deterministic and reproducible.

The initial dataset uses an equipment monitoring
system as its primary application scenario.

It shall include:

- Clear and valid requirements
- Ambiguous descriptions
- Conflicting specifications
- Requirements containing multiple issues
- Approved and rejected versions
- Latest and effective version differences
- Invalid source references
- Malformed mock provider outputs

Test fixtures shall be reusable across
related test cases where appropriate.

Each automated test shall establish its required
initial state independently.

Production credentials and confidential customer
documents shall not be included in test datasets.

## 11. Requirements Traceability Matrix

| Acceptance Criteria | Design Decisions | Test Cases |
|---|---|---|
| AC-001 | ADR-009, ADR-010 | TC-001, TC-002 |
| AC-002 | ADR-001, ADR-002 | TC-003 |
| AC-003 | ADR-003, ADR-007 | TC-004 |
| AC-004 | ADR-007, ADR-008 | TC-005 |
| AC-005 | ADR-005 | TC-007, TC-008 |
| AC-006 | ADR-004 | TC-009 |
| AC-007 | ADR-004, ADR-008 | TC-010 |
| AC-008 | ADR-004 | TC-011 |
| AC-009 | ADR-007 | TC-012 |
| AC-010 | N/A | TC-014 |
| AC-011 | ADR-006 | TC-022 |
| AC-012 | ADR-003 | TC-023 |

Additional quality and architectural coverage:

| Requirement or Decision | Test Cases |
|---|---|
| NFR-001 — Reliability | TC-004, TC-006 |
| NFR-002 — Data Consistency | TC-013, TC-017 |
| NFR-003 — Usability | TC-002, TC-018 |
| NFR-004 — Traceability | TC-016, TC-019 |
| NFR-006 — Extensibility | TC-015 |
| ADR-007 — State Validation | TC-006, TC-021 |
| ADR-008 — Atomicity | TC-013 |
| ADR-012 — State Separation | TC-017, TC-018 |
| Complete MVP Workflow | TC-020 |

The traceability matrix shall be updated as
test cases are implemented and requirements evolve.

## 12. Test Implementation Structure

Proposed backend test organization:

backend/tests/
    conftest.py
    test_domain_rules.py
    test_review.py
    test_versioning.py
    test_export.py
    test_persistence.py
    test_ai_provider.py
    test_api.py

Proposed frontend test organization:

frontend/src/tests/
    reviewWorkspace.test.tsx
    sourceEvidence.test.tsx
    reviewActions.test.tsx
    draftState.test.tsx
    derivedState.test.ts

Test files shall be introduced incrementally
alongside the corresponding implementation modules.

## 13. Continuous Integration

GitHub Actions shall execute automated quality
checks when configured repository events occur.

Planned checks include:

- TypeScript compilation
- Frontend linting
- Frontend automated tests
- Backend automated tests
- Frontend production build

External AI credentials shall not be required
for the initial automated test suite.

Failed checks shall remain visible and be
resolved before a release is considered ready.

## 14. MVP Acceptance Criteria

The initial MVP is considered ready for
demonstration when:

- The complete review workflow can be executed.
- Required MVP acceptance criteria are satisfied.
- Critical business rules have automated test coverage.
- Invalid approvals are rejected by the backend.
- Historical requirement versions are preserved.
- Unapproved versions do not replace effective versions.
- Failed transactions do not corrupt persistent state.
- Effective requirements can be exported correctly.
- No known critical defects remain.
- The project can be reproduced using documented
  setup instructions.

Future extension tests are not required
for the initial MVP release.

## 15. Test Results and Maintenance

Each implemented test case shall eventually
record an execution status.

Possible statuses include:

- Planned
- Passed
- Failed
- Blocked
- Not Applicable

Test results shall be based on actual execution.

A passed test demonstrates correctness under
the tested conditions, rather than proving
the complete absence of defects.

Testing documentation shall evolve together
with requirements, design decisions, and code.
