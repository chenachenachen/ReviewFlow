

# ReviewFlow — Design Decisions

**Document Version:** 0.1
**Status:** Initial Design

## 1. Purpose

This document records the key design decisions
behind ReviewFlow, including their context,
alternative approaches, rationale, trade-offs,
and validation strategies.

The objective is to preserve not only what the
system is designed to do, but also why particular
solutions were selected.

These decisions provide traceability between
business requirements, domain modeling,
system architecture, implementation, and testing.

## 2. Decision Record Conventions

Each decision is assigned a unique identifier.

Each record contains:

- Context: the problem requiring a decision
- Alternatives: possible approaches
- Decision: the selected approach
- Rationale: reasons for the selection
- Consequences: benefits and trade-offs
- Validation: expected verification methods

Decision status and implementation status
are tracked separately.

An accepted design decision does not imply
that the corresponding functionality has
already been implemented.

---

## ADR-001 — Separate Issue Status from Review Status

**Decision Status:** Accepted
**Implementation Status:** Planned
**Scope:** MVP
**Related:** FR-003, BR-001, BR-002, AC-002

### Context

A requirement may contain ambiguous or conflicting
information while simultaneously undergoing
human review.

Using a single status field would combine
different dimensions of business information.

### Alternatives

1. Combine issue and review information into
   a single status field.
2. Represent issue classification, issue resolution,
   and requirement review status independently.

### Decision

Adopt the second approach.

The system distinguishes:

- IssueType
- IssueStatus
- ReviewStatus

### Rationale

Issue information describes problems within
a requirement, while review status describes
its position in the review workflow.

These dimensions may change independently.

### Consequences

Benefits:

- Clearer domain semantics
- More flexible issue management
- Preservation of problem information

Trade-offs:

- Additional state relationships
- Explicit validation of approval eligibility

### Validation

Verify that resolving an individual issue does not
automatically change unrelated issues or approve
the requirement.

---

## ADR-002 — Represent Issues as Independent Entities

**Decision Status:** Accepted
**Implementation Status:** Planned
**Scope:** MVP
**Related:** FR-003, BR-001, BR-002, AC-002

### Context

A single requirement may contain multiple
independent problems.

Several problems may also belong to the same
issue category.

A list of issue types alone cannot distinguish
their descriptions or resolution states.

### Alternatives

1. Store a single issue type.
2. Store a list of issue types.
3. Represent each issue as an independent entity.

### Decision

Adopt the third approach.

Each issue has its own identity, classification,
description, resolution status, and resolution
information.

A requirement version may contain multiple issues.

### Rationale

Independent issue entities allow reviewers to
resolve individual problems without affecting
unrelated issues.

This approach also supports detailed evidence
linking and historical inspection.

### Consequences

Benefits:

- Granular issue management
- Independent resolution tracking
- Improved traceability

Trade-offs:

- Additional data relationships
- More detailed interface and persistence logic

### Validation

Verify that multiple issues of the same type can
coexist and be resolved independently.

---

## ADR-003 — Strict Approval with Controlled Exceptions

**Decision Status:** Accepted
**Implementation Status:** Planned
**Scope:** MVP and Future Extension
**Related:** FR-005, FR-010, BR-003, BR-004

### Context

Requirements containing unresolved issues
may introduce uncertainty into downstream
development processes.

However, real business situations may require
exceptions to standard approval rules.

### Alternatives

1. Allow approval regardless of unresolved issues.
2. Prohibit approval whenever unresolved issues exist.
3. Enforce strict normal approval while supporting
   a controlled exceptional approval mechanism.

### Decision

Adopt the third approach as the target design.

The MVP implements strict normal approval.

Exceptional approval is reserved for a future
extension and shall require:

- Appropriate authorization
- Documented justification
- Explicit risk acknowledgment
- A traceable approval record

### Rationale

The system should prevent accidental acceptance
of unresolved problems without eliminating
legitimate business flexibility.

Exceptions must be controlled rather than
treated as unrestricted rule bypasses.

### Consequences

Benefits:

- Reduced risk of invalid approval
- Explicit accountability
- Support for exceptional business situations

Trade-offs:

- Additional approval complexity
- Future authorization requirements
- Increased testing requirements

### Validation

MVP:

- Reject normal approval when unresolved issues exist.
- Permit normal approval when all eligibility
  conditions are satisfied.

Future extension:

- Reject unauthorized exceptional approval.
- Require justification and risk acknowledgment.
- Preserve unresolved issues in the audit record.

---

## ADR-004 — Separate Latest and Effective Versions

**Decision Status:** Accepted
**Implementation Status:** Planned
**Scope:** MVP
**Related:** FR-006, FR-007, BR-007, BR-008,
AC-006, AC-007, AC-008

### Context

A customer may modify a requirement after its
previous version has already been approved
and released.

The development team may still depend on the
existing effective version while the proposed
revision undergoes review.

Immediately replacing the previous version
could expose downstream users to unapproved
information or interrupt ongoing work.

### Alternatives

1. Replace the effective version immediately
   when a new revision is created.
2. Suspend downstream use until the new version
   is approved.
3. Maintain separate latest and effective versions.

### Decision

Adopt the third approach.

Each requirement maintains:

- latestVersionId
- effectiveVersionId

The latest version represents the most recently
created version.

The effective version represents the currently
released version available for downstream use.

Creating or rejecting a new version shall not
invalidate the existing effective version.

### Rationale

Separating review and release allows requirement
analysis and downstream development to proceed
without unnecessary interruption.

It also prevents unapproved revisions from
becoming authoritative business information.

### Consequences

Benefits:

- Business continuity
- Controlled requirement release
- Clear separation of review and operational use

Trade-offs:

- Additional version references
- More complex consistency rules
- Additional interface indicators

### Validation

Given an effective Version 2:

- Creating Version 3 shall preserve Version 2
  as the effective version.
- Rejecting Version 3 shall preserve Version 2.
- Approving and releasing Version 3 shall replace
  Version 2 as the effective version.

---

## ADR-005 — Preserve Historical Requirement Versions

**Decision Status:** Accepted
**Implementation Status:** Planned
**Scope:** MVP
**Related:** FR-006, BR-005, BR-006, AC-005

### Context

Requirement content may change after a review
decision has been made.

Overwriting existing content would destroy
historical information and could associate
previous approval decisions with modified content.

### Alternatives

1. Overwrite existing requirement content.
2. Store only the latest content and a change log.
3. Preserve separate requirement versions.

### Decision

Adopt the third approach.

A Requirement maintains a stable identity,
while RequirementVersion represents its
version-specific content and review information.

Content modifications create new pending versions.

Historical version content and previous review
decisions shall be preserved.

A previously released version becomes superseded
when another version replaces it as the effective
version.

### Rationale

Approval applies to specific content rather than
to the requirement identity in general.

Version preservation supports historical
inspection and decision traceability.

### Consequences

Benefits:

- Historical transparency
- Reliable approval traceability
- Protection against unintended overwriting

Trade-offs:

- Increased storage requirements
- Additional version management logic
- Reassessment of issues after content changes

### Validation

Verify that modifying approved content creates
a new pending version without changing the
previous version or its review history.

---

## ADR-006 — Optimistic Concurrency Control

**Decision Status:** Accepted
**Implementation Status:** Planned Extension
**Scope:** Future Extension
**Related:** FR-011, BR-009, BR-010, AC-011

### Context

Multiple users may independently edit the
same requirement.

If one user submits changes after another
user has already updated the requirement,
the later submission may overwrite newer
information.

### Alternatives

1. Accept the most recent submission
   without conflict detection.
2. Lock the requirement while a user edits it.
3. Detect concurrent changes when modifications
   are submitted.

### Decision

Adopt optimistic concurrency control as a
future extension.

Modification requests include information
about their original editing state, such as:

- baseVersionId
- expectedRevision

The backend compares these values with the
current persistent state.

Outdated submissions shall be rejected.

The user's draft shall remain available
for comparison and revision.

### Rationale

Optimistic concurrency control allows users
to work independently without unnecessary
editing locks.

It prevents silent overwriting while
preserving user effort.

### Consequences

Benefits:

- Reduced editing restrictions
- Protection against lost updates
- Explicit conflict recovery

Trade-offs:

- Additional revision management
- Conflict-handling interface complexity
- Atomic database update requirements

### Validation

Simulate two users editing the same revision.

After the first successful submission,
verify that the second outdated submission:

- Is rejected with a conflict response.
- Does not overwrite newer information.
- Preserves the user's unsubmitted draft.

---

## ADR-007 — Enforce Business Rules at the Backend

**Decision Status:** Accepted
**Implementation Status:** Planned
**Scope:** MVP
**Related:** BR-003, BR-008, BR-011, NFR-001

### Context

Frontend restrictions improve usability
but can be bypassed through direct API requests.

Critical workflow rules must remain valid
regardless of how an operation is requested.

### Alternatives

1. Enforce business rules only in the frontend.
2. Allow the frontend to modify workflow
   state directly through generic update APIs.
3. Enforce authoritative rules in the backend
   through explicit business operations.

### Decision

Adopt the third approach.

The frontend provides interaction guidance
and preliminary validation.

The backend independently validates all
authoritative workflow operations.

Protected state transitions are exposed
through explicit business operations,
such as approval, rejection, and release.

### Rationale

Business integrity must not depend on
the behavior of a particular user interface.

Explicit operations make workflow behavior
easier to understand, maintain, and test.

### Consequences

Benefits:

- Consistent business rule enforcement
- Protection against invalid state transitions
- Independent backend testing

Trade-offs:

- Some validation logic may also be needed
  in the frontend for usability.
- Additional communication between frontend
  and backend is required.

### Validation

Submit invalid operations directly to the API.

Verify that the backend rejects them even
when frontend restrictions are bypassed.

---

## ADR-008 — Atomic Approval and Release

**Decision Status:** Accepted
**Implementation Status:** Planned
**Scope:** MVP
**Related:** FR-007, FR-008, BR-008, NFR-002

### Context

Approving and releasing a requirement involves
several related state changes:

- Updating the version review status
- Updating the effective version reference
- Recording approval and release events

Partial completion may produce inconsistent data.

### Alternatives

1. Persist each state change independently.
2. Coordinate all related changes within
   a single database transaction.

### Decision

Adopt the second approach.

For the MVP, approval and release are treated
as one business operation.

Eligibility validation and related data updates
shall be coordinated within an appropriate
transaction boundary.

If a required step fails, the transaction
shall be rolled back.

### Rationale

The review status, effective version reference,
and review history represent related business
information.

They must remain consistent.

### Consequences

Benefits:

- Atomic state transitions
- Reliable review records
- Reduced risk of partial updates

Trade-offs:

- Explicit transaction management
- More detailed failure-handling tests
- Coordination across persistence operations

### Validation

Simulate a failure after the approval status
has been updated but before the transaction
has been committed.

Verify that all related changes are rolled back
and the previous effective version is preserved.

---

## ADR-009 — Link Requirements to Source Evidence

**Decision Status:** Accepted
**Implementation Status:** Planned
**Scope:** MVP
**Related:** FR-002, FR-004, NFR-003, NFR-004

### Context

Reviewers must verify whether extracted
requirements accurately represent the
original source document.

Repeatedly searching through source documents
creates unnecessary cognitive effort.

### Alternatives

1. Present extracted requirements without
   direct source references.
2. Display the complete source document
   alongside extracted requirements.
3. Associate extracted requirements with
   specific source passages and synchronize
   their presentation.

### Decision

Adopt the third approach.

SourceReference objects identify relevant
passages within source documents.

Selecting a requirement shall allow the
reviewer to inspect and highlight its
corresponding source evidence.

### Rationale

Direct evidence linking supports human
verification and reduces unnecessary
information searching and context switching.

This approach applies human-centered design
principles to the review workflow.

### Consequences

Benefits:

- Improved evidence accessibility
- Greater decision traceability
- Reduced information-searching effort

Trade-offs:

- Additional source reference management
- Frontend synchronization requirements
- Validation of source offsets and excerpts

Source evidence shall not be treated as proof
that an AI interpretation is correct.

Human corrections shall not be associated
with fabricated source evidence.

### Validation

Verify that selecting a requirement highlights
the correct source passages.

Validate source reference boundaries,
including documents containing Unicode characters.

Future usability evaluation may compare
review completion time, interaction steps,
and review errors against a baseline workflow.

---

## ADR-010 — Replaceable AI Provider

**Decision Status:** Accepted
**Implementation Status:** Planned
**Scope:** MVP and Future Extension
**Related:** FR-002, FR-012, NFR-005, NFR-006

### Context

AI providers may differ in their interfaces,
output structures, costs, and reliability.

Directly integrating provider-specific logic
into the review workflow would increase
dependency on a particular implementation.

### Alternatives

1. Integrate AI processing directly into
   the workflow service.
2. Depend on a separate AI microservice
   from the beginning.
3. Define a replaceable provider interface
   within the modular backend.

### Decision

Adopt the third approach.

The workflow uses a common AI provider contract.

The initial MVP implements a MockAIProvider
for supported sample documents.

Future LLM providers may implement the same
contract.

### Rationale

The core business workflow should remain
independent of a particular AI implementation.

A mock provider also enables reproducible
development and testing without external
API dependencies.

### Consequences

Benefits:

- Replaceable AI implementations
- Reduced external dependencies during development
- Independent workflow testing

Trade-offs:

- Additional interface design
- Provider output adaptation and validation
- Future integration and evaluation requirements

The mock provider does not perform general
natural language understanding.

### Validation

Verify that the workflow can consume provider
outputs through a consistent interface.

Reject malformed provider outputs without
creating invalid domain data.

A future LLM provider shall be validated
against the same application-level contract.

---

## ADR-011 — Modular Monolithic Architecture

**Decision Status:** Accepted
**Implementation Status:** Planned
**Scope:** MVP
**Related:** NFR-002, NFR-005, NFR-007

### Context

ReviewFlow requires several distinct technical
responsibilities, including review management,
versioning, AI integration, and persistence.

The initial project does not require independent
deployment or scaling of these responsibilities.

### Alternatives

1. Implement all backend logic in a single module.
2. Deploy each major responsibility as a microservice.
3. Organize a single backend application into
   independent logical modules.

### Decision

Adopt a modular monolithic backend.

The backend separates API handling, application
services, domain rules, AI integration,
and data persistence.

These modules remain part of a single
deployable backend application during the MVP.

### Rationale

The architecture provides logical separation
without introducing unnecessary distributed
system complexity.

Related business operations can be coordinated
within a local database transaction.

### Consequences

Benefits:

- Clear module responsibilities
- Simplified development and deployment
- Reduced operational complexity

Trade-offs:

- Modules cannot be scaled independently.
- Architectural boundaries must be maintained
  through disciplined code organization.

### Validation

Verify that core domain rules can be tested
independently of HTTP handling and AI providers.

Verify that changing a provider implementation
does not require modifications to unrelated
workflow rules.

---

## ADR-012 — Separate Server, UI, and Draft State

**Decision Status:** Accepted
**Implementation Status:** Planned
**Scope:** MVP
**Related:** FR-004, FR-006, NFR-002, NFR-003

### Context

An interactive review workspace contains
persistent business information, temporary
interface state, and unsubmitted user changes.

Combining these different types of state
may result in unintended data modifications
and inconsistent interface behavior.

### Alternatives

1. Directly modify displayed server data
   during user editing.
2. Maintain separate copies of business
   data in every interface component.
3. Separate confirmed server data, shared
   UI state, and unsubmitted drafts.

### Decision

Adopt the third approach.

The frontend distinguishes:

- Server State: confirmed business information
- UI State: temporary interaction information
- Draft State: unsubmitted user modifications

Confirmed server state is updated after
successful backend operations.

Derived interface information is calculated
from existing state where practical.

### Rationale

Editing a requirement should not immediately
modify authoritative business information.

Separating state responsibilities supports
predictable interaction behavior and
future conflict recovery.

### Consequences

Benefits:

- Reduced risk of accidental modification
- Predictable component synchronization
- Preservation of unsaved user input

Trade-offs:

- Additional state coordination
- Explicit synchronization after API responses
- Handling of unsaved changes

### Validation

Verify that editing a draft does not modify
confirmed business data.

Verify that successful operations update
the relevant interface components.

Verify that failed submissions preserve
the user's draft.

---

## 3. Decision Maintenance

Design decisions shall be reviewed whenever:

- Business requirements change.
- Implementation reveals new constraints.
- Testing identifies unexpected behavior.
- Alternative solutions become more appropriate.

Superseded decisions shall remain available
for historical reference.

New decisions shall explicitly reference
the decisions they replace.

Implementation status shall be updated only
after the corresponding functionality
has been implemented and verified.
