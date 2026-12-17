# 08 — Refactoring Log

## 1. Baseline

- Baseline tag: `v0.1.0-pre-refactor`
- Baseline commit: `8e2b987`
- Working branch: `refactor/review-workspace`
- Primary file: `frontend/src/pages/ReviewWorkspace.tsx`

The initial frontend workflow supports requirement selection, source highlighting, issue resolution, review decisions, version creation, controlled release, version history, and audit history.

The baseline source contains approximately 637 lines, seven state declarations, and eight operation/helper functions in a single component.

Baseline validation: build and lint passed before the baseline commit, as reported locally. Full regression tests have not yet been documented.

## 2. Problems Identified

- **Mixed responsibilities:** UI rendering, state management, derived data, and workflow operations are implemented in the same component.
- **Limited testability:** workflow rules and data updates are coupled to React state setters and event handlers.
- **Cross-entity updates:** creating a version changes requirements, versions, issues, and audit events through separate state updates.
- **Backend integration:** the current workflow is tied to in-memory mock data and needs a clearer boundary for future API integration.

## 3. Refactoring Objectives

- Separate UI presentation from workflow logic.
- Keep shared state in a clearly defined owner.
- Extract business rules and data transformations into independently testable functions.
- Reduce coupling between UI components and data storage.
- Preserve existing behavior and version/audit history.

## 4. Refactoring Plan

| ID | Task | Target | Status |
|---|---|---|---|
| REF-001 | Extract audit history | `AuditHistory.tsx` | Planned |
| REF-002 | Extract requirement list | `RequirementList.tsx` | Planned |
| REF-003 | Extract source document viewer | `DocumentViewer.tsx` | Planned |
| REF-004 | Extract remaining review UI | Editor, issue panel, review actions, effective version, version history | Planned |
| REF-005 | Extract workflow rules and operations | `workflow.ts` | Planned |
| REF-006 | Consolidate workflow state and coordination | `useReviewWorkflow.ts` | Planned |
| REF-007 | Run regression checks and review architecture | Frontend workflow | Planned |

The proposed file names are provisional and may be refined during implementation.

## 5. Behavior to Preserve

- Requirement selection and source highlighting remain synchronized.
- Issues can be resolved independently; terminal versions cannot be modified directly.
- Approval is blocked while unresolved issues remain.
- Saving edited content creates a new pending version without overwriting history.
- An existing effective version remains effective until a newer approved version is released.
- Audit events remain associated with the correct requirement and version.
- Cancelling an edit does not create a new version or audit event.

## 6. Refactoring Records

### REF-001 — Extract AuditHistory

**Problem:** Audit history rendering is embedded in `ReviewWorkspace.tsx`.

**Decision:** Move the audit history JSX into `components/AuditHistory.tsx`. Keep event state and requirement-specific filtering in the parent and pass filtered events through props.

**Expected outcome:** The child component renders audit events without owning or modifying workflow state.

**Validation:**
- [ ] Existing audit records display correctly.
- [ ] Switching requirements updates the displayed events.
- [ ] New review actions appear in the audit history.
- [ ] Build passes.
- [ ] Lint passes.

**Status:** Planned.

**Commit:** Pending.

## 7. Known Limitations and Follow-up Work

- Workflow state is currently in memory; persistence and transactional updates are deferred to backend development.
- The reviewer identity is simulated.
- Source highlighting currently uses the sample paragraph references rather than general offset-based highlighting.
- The review status handler blocks actions during editing, but some action buttons do not reflect that restriction. Track this as a separate UI consistency fix.
- Comprehensive automated regression tests are not yet in place.

Functional changes and bug fixes should be documented separately from behavior-preserving refactoring. Each refactoring record should be updated with the actual change, validation result, and commit reference after completion.
