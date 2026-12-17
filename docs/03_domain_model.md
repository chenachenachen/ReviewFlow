
# ReviewFlow — Domain Model

**Document Version:** 0.1  
**Status:** Initial Design

## 1. Purpose

This document defines the core domain entities, their attributes, relationships, lifecycle states and consistency rules.

The domain model provides a common foundation for frontend data structures, backend validation,
API contracts, and database design.

It describes business concepts independently of specific implementation technologies.

## 2. Modeling Principles

The domain model follows these principles:

- Separation of independent business concerns
- Stable identities for requirements
- Preservation of historical versions
- Explicit workflow state management
- Traceability between information and decisions
- Avoidance of redundant derived data
- Consistency across related domain entities

## 3. Core Domain Entities

### 3.1 Document

A Document represents the original source of technical requirements.

The original content is preserved to support verification and source evidence tracing.

| Attribute | Type | Description |
|---|---|---|
| id | String | Unique document identifier |
| title | String | Document title |
| content | String | Original document content |
| createdAt | DateTime | Document creation timestamp |

Relationships:

- One Document may contain multiple Requirements.
- One Document may be referenced by multiple SourceReferences.

Constraints:

- Original document content shall not be silently modified.
- Extracted requirements shall remain traceable to their source.
- Document revision management is outside the initial MVP.

### 3.2 Requirement

A Requirement represents a logical business or technical requirement with a stable identity.

Its identity remains unchanged throughout
content revisions.

| Attribute | Type | Description |
|---|---|---|
| id | String | Unique requirement identifier |
| documentId | String | Associated source document |
| latestVersionId | String | Most recently created version |
| effectiveVersionId | String or null | Currently released version |

Relationships:

- A Requirement belongs to one Document in the MVP.
- A Requirement contains one or more RequirementVersions.
- The latest and effective versions belong to the same Requirement.

Design rationale:

Separating requirement identity from version-specific content allows the system to preserve historical information while supporting continuous revisions.

The latest version and the effective version may refer to different RequirementVersions.

### 3.3 RequirementVersion

A RequirementVersion represents the content and review information of a requirement at a particular revision.

| Attribute | Type | Description |
|---|---|---|
| id | String | Unique version identifier |
| requirementId | String | Parent requirement identifier |
| versionNumber | Integer | Sequential version number |
| content | String | Structured requirement content |
| category | RequirementCategory | Requirement classification |
| reviewStatus | ReviewStatus | Current review state |
| createdAt | DateTime | Version creation timestamp |

Relationships:

- A RequirementVersion belongs to one Requirement.
- A RequirementVersion may contain multiple Issues.
- A RequirementVersion may reference multiple SourceReferences.
- A RequirementVersion may have multiple ReviewEvents.

Constraints:

- Version numbers shall increase within a Requirement.
- Each content modification shall create a new version.
- Existing version content shall not be overwritten.
- A newly created version shall require human review.
- Historical review decisions shall remain available.
- Approved or rejected versions shall not be silently edited.

Related business rules:

- BR-005 — Version Creation
- BR-006 — Historical Data Preservation
- BR-007 — Business Continuity
- BR-008 — Controlled Version Release

### 3.4 Issue

An Issue represents a specific problem identified during requirement analysis or human review.

A single requirement version may contain multiple independent issues.

| Attribute | Type | Description |
|---|---|---|
| id | String | Unique issue identifier |
| requirementVersionId | String | Associated requirement version |
| type | IssueType | Classification of the problem |
| description | String | Explanation of the problem |
| status | IssueStatus | Current resolution state |
| resolution | String or null | Explanation of the resolution |
| createdAt | DateTime | Issue creation timestamp |

Relationships:

- An Issue belongs to one RequirementVersion.
- An Issue may reference multiple SourceReferences.

Constraints:

- Each issue shall be managed independently.
- Resolving one issue shall not automatically resolve others.
- A resolved issue shall contain a resolution explanation.
- Unresolved issues shall prevent normal approval.
- Issue history associated with previous versions shall be preserved.

When a new requirement version is created, relevant issues shall be reassessed against the modified content.

Previous issue resolutions shall not automatically guarantee the validity of the new version.

Related business rules:

- BR-001 — Multiple Issues
- BR-002 — Independent Issue Resolution
- BR-003 — Normal Approval Eligibility

### 3.5 SourceReference

A SourceReference identifies a specific passage within an original source document.

It supports evidence verification and synchronized highlighting in the review interface.

| Attribute | Type | Description |
|---|---|---|
| id | String | Unique reference identifier |
| documentId | String | Referenced source document |
| startOffset | Integer | Inclusive start position |
| endOffset | Integer | Exclusive end position |
| excerpt | String | Referenced source text |

Constraints:

- Source references shall point to existing documents.
- Reference positions shall remain within document bounds.
- The excerpt shall match the referenced document passage.
- Offsets shall use Unicode code-point positions.
- One requirement version may reference multiple passages.
- Source references shall not be treated as proof that
  an AI-generated interpretation is correct.

Human corrections may introduce information obtained during clarification that is not present in the original document.

Such information shall not be represented as fabricated source evidence.

### 3.6 ReviewEvent

A ReviewEvent represents a recorded operation performed during the review workflow.

Review events support decision traceability and historical inspection.

| Attribute | Type | Description |
|---|---|---|
| id | String | Unique event identifier |
| requirementId | String | Affected requirement |
| versionId | String | Affected version |
| action | ReviewAction | Operation performed |
| actor | String | Actor identifier or label |
| timestamp | DateTime | Time of the operation |
| details | Object or null | Additional operation information |

Constraints:

- Review events shall be recorded chronologically.
- Existing review events shall not be silently overwritten.
- Events shall reference valid requirements and versions.
- Important business operations shall generate review events.

For the initial single-user MVP, the actor may be represented by a predefined reviewer identifier.

Authenticated user identities and authorization are planned as future extensions.

## 4. Domain Enumerations

### 4.1 RequirementCategory

- functional
- performance
- interface
- operational
- other

Categories describe the nature of the requirement and do not determine its review status.

### 4.2 IssueType

- ambiguous
- conflicting

Additional issue types may be introduced in future versions.

### 4.3 IssueStatus

- open
- resolved

IssueStatus describes whether a specific identified problem has been addressed.

### 4.4 ReviewStatus

- pending
- needs_clarification
- approved
- rejected

ReviewStatus describes the review state of an individual RequirementVersion.

It is independent of IssueStatus and release status.

### 4.5 ReviewAction

- requirement_created
- version_created
- issue_resolved
- clarification_requested
- review_resumed
- approved
- rejected
- released

Additional actions, including exceptional approval, may be introduced in future extensions.

## 5. Entity Relationships

```mermaid
erDiagram
    DOCUMENT ||--o{ REQUIREMENT : contains
    REQUIREMENT ||--|{ REQUIREMENT_VERSION : has
    REQUIREMENT_VERSION ||--o{ ISSUE : contains
    REQUIREMENT_VERSION }o--o{ SOURCE_REFERENCE : references
    ISSUE }o--o{ SOURCE_REFERENCE : references
    DOCUMENT ||--o{ SOURCE_REFERENCE : provides
    REQUIREMENT_VERSION ||--o{ REVIEW_EVENT : records
```

## 6. Review Lifecycle

A newly created requirement version begins in the pending state.

```mermaid
stateDiagram-v2
    [*] --> Pending

    Pending --> NeedsClarification
    NeedsClarification --> Pending

    Pending --> Approved
    Pending --> Rejected

    NeedsClarification --> Rejected

    Approved --> [*]
    Rejected --> [*]
```

Normal approval is permitted only when:

- The version is the latest version.
- The review status is pending.
- No unresolved issues remain.

A version requiring clarification must return to
pending before normal approval.

Approved and rejected are terminal review states
for an individual version.

Further content modifications shall create a new
pending version rather than resetting the review
status of the historical version.

Exceptional approval is outside the initial MVP.

## 7. Version and Release Management

### 7.1 Latest Version

The latest version represents the most recently created version of a requirement.

It may be pending, approved, rejected, or undergoing clarification.

### 7.2 Effective Version

The effective version represents the requirement version currently available for downstream use.

A requirement may have no effective version before its first successful approval and release.

### 7.3 Historical and Superseded Versions

Historical versions are retained for inspection and traceability.

A previously released version becomes superseded when another version replaces it as the effective version.

Its historical approval status shall be preserved.

Not every historical version has necessarily been released.

### 7.4 Version Transition Example

| Version | Content | Review Status |
|---|---|---|
| V1 | Refresh every 5 seconds | Approved |
| V2 | Refresh every 2 seconds | Approved |
| V3 | Refresh every 1 second | Pending |

Current requirement references:

- latestVersionId: V3
- effectiveVersionId: V2

After successful approval and release of V3:

- latestVersionId: V3
- effectiveVersionId: V3

Version 2 remains historically approved but is
no longer effective.

If Version 3 is rejected instead, Version 2
remains effective.

### 7.5 Approval and Release

For the initial MVP, successful approval and release are treated as one business operation.

The operation shall:

1. Validate approval eligibility.
2. Update the version review status.
3. Update the effective version reference.
4. Record the approval and release events.

These related changes shall be persisted atomically.

Separate approval and release operations may be introduced in future extensions.

## 8. Derived State

Derived state represents information that can be calculated from existing domain data.

Such information should not be stored redundantly unless there is a specific implementation need.

Examples include:

### 8.1 Issue Resolution Progress

Resolved issues divided by the total number of issues.

A version with no issues is considered to have no outstanding issue-resolution work.

### 8.2 Normal Approval Eligibility

The version is eligible for normal approval when:

- It is the latest version.
- Its review status is pending.
- All associated issues are resolved.

### 8.3 Version Indicators

- Latest: version ID equals latestVersionId.
- Effective: version ID equals effectiveVersionId.
- Historical: version is neither latest nor effective.
- Superseded: previously released version replaced
  by another effective version.

Superseded status can be determined from release history and the current effective version reference.

The latest and effective indicators may both apply to the same version.

### 8.4 Review Progress

The system may calculate review progress from the number of latest versions in each review state.

Release coverage shall be calculated separately from review progress.

## 9. Domain Invariants

Domain invariants are conditions that must remain valid throughout the system lifecycle.

The following invariants apply to ReviewFlow:

- INV-001: Every requirement has at least one version.
- INV-002: Every version belongs to a valid requirement.
- INV-003: The latest version reference is always valid.
- INV-004: The effective version is either null or an
  approved version of the same requirement.
- INV-005: Normal approval requires zero unresolved issues.
- INV-006: Historical version content remains unchanged.
- INV-007: New unapproved versions do not replace
  existing effective versions.
- INV-008: Only eligible effective versions are exported.
- INV-009: Review events reference valid domain entities.
- INV-010: Version numbers are unique within a requirement.
- INV-011: Only the latest version may receive a new
  approval decision in the MVP.

These invariants shall be enforced by backend business logic and persistence constraints where
appropriate.

## 10. Future Extensions

### 10.1 Concurrent Modification Control

Future versions may introduce an independent revision field to detect changes that do not
create a new content version.

Examples include issue resolution and review status changes.

A modification request may include:

- baseVersionId
- expectedRevision

If the submitted values do not match the current server state, the operation shall be rejected
as a modification conflict.

The user's draft shall remain available for comparison and revision.

Related requirements:

- FR-011
- BR-009
- BR-010

### 10.2 Exceptional Approval

Future versions may introduce:

- Approval type
- Override justification
- Risk acknowledgment
- Authorized reviewer identity

Exceptional approval shall preserve the record of unresolved issues and accepted risks.

### 10.3 AI Processing Metadata

Future AI integration may introduce:

- AI processing run identifier
- Model identifier
- Extraction timestamp
- Prompt or skill version
- Evaluation results

AI processing metadata shall remain separate from final human review decisions.

## 11. Implementation Mapping

The domain model will be represented in multiple technical layers.

| Layer | Representation |
|---|---|
| Frontend | TypeScript interfaces and union types |
| Backend | Python domain and validation models |
| API | Structured JSON request and response schemas |
| Persistence | SQLite relational tables |
| Testing | Domain invariant and workflow tests |

Implementation-specific details will be defined in the system architecture document.

The domain model shall remain the shared reference for all implementation layers.
