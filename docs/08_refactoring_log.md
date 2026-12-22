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
| REF-001 | Extract audit history | `AuditHistory.tsx` | Extracted |
| REF-002 | Extract requirement list | `RequirementList.tsx` | Extracted |
| REF-003 | Extract source document viewer | `DocumentViewer.tsx` | Extracted |
| REF-004 | Extract remaining review UI | Editor, issue panel, review actions, effective version, version history | Integrated |
| REF-005 | Extract workflow rules and operations | `workflow.ts` | Completed |
| REF-006 | Consolidate workflow state and coordination | `useReviewWorkflow.ts` | Completed |
| REF-007 | Run regression checks and review architecture | Frontend workflow | Completed |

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

The event list has one job: display a filtered history. The parent still selects and orders events. Start here because a read-only list has no writes to coordinate. Check that switching requirements changes the history and each action adds exactly one record.

### REF-002 — Extract RequirementList

The list displays latest versions and emits a selected ID through `onSelect`. Selection stays in the parent because the document and review area both depend on it. This introduces a single user action before tackling multi-step edits.

### REF-003 — Extract DocumentViewer

The parent converts the selected version into reference IDs. The viewer receives the title, references and selected IDs. Separating it after the list makes the complete selection → highlight path easy to check.

### REF-004 — Extract remaining review UI

The extraction order below is a recommendation based on how many other parts each change can affect. The page keeps its original display order.

| Step | Boundary | Why here |
|---|---|---|
| 1. VersionHistory | Version records, latest/effective IDs, related issues | Check the difference between latest and effective without changing either. Use the original Requirement field types for both IDs. |
| 2. EffectiveVersion | Optional effective version, release permission, release callback | Adds one action. VersionHistory makes the effect visible. |
| 3. ReviewActions | Status, issue count, eligibility flags and decision callback | Several buttons share one status transition handler. Keep permission checks in the parent. |
| 4. RequirementEditor | Display, edit, save and cancel a version draft | A save affects versions, issues and events. Keep those updates together in the parent. |
| 5. IssuePanel | Per-issue drafts and resolution | Multiple inputs need independent IDs. Submit the ID and input value to the parent so approval and history see the same data. |

Keep the page header and selected ID inline. They have no separate behavior. Keep the existing editing restrictions and button behavior unchanged for this refactor.

**Integration basis:** The replacement page was reconstructed from the uploaded pre-refactor workspace, the uploaded VersionHistory and the component interfaces shown during extraction. Check local changes before overwriting. The first three components remain in place.

**Validation so far:** Local progress reported through REF-003 and the initial VersionHistory extraction. The packaged page and five REF-004 components passed strict TypeScript compilation and a React smoke test with substitute types, data and three earlier component interfaces. This does not certify the local build.

**Local checks before committing REF-001–004**
- [x] Switch requirements. Check selection, highlights, issues and audit records.
- [x] Resolve a single issue. Confirm approval stays blocked until all open issues are resolved.
- [x] Request clarification, resume, approve and release. Verify release cannot repeat.
- [x] Cancel an edit. Confirm no version or event was added.
- [x] Save an edit. Confirm the new version is pending, copied issues reopen and the old effective version remains active.
- [x] Reject a pending version. Check that its issues are locked and history is retained.
- [x] Run `npm run build` and `npm run lint` in frontend. Review the staged diff.

**Commit:** Verified locally, uncommitted. Suggested message: `refactor: extract review workspace UI components`.

### REF-005 — Extract workflow rules and operations

Extracted approval first and tested pending with zero and one open issue, rejected and missing versions. The pure permissions and applyOperation functions now share eligibility rules. Each accepted operation returns updated collections with one audit event. Invalid operations return the original state. The caller supplies random IDs and times. Version IDs retain the deterministic requirement and version number format.

### REF-006 — Consolidate workflow state

useReviewWorkflow owns selection, drafts, derived histories and handlers. A single functional state update applies each domain operation against the latest snapshot. ReviewWorkspace arranges the existing components. Editing still blocks status transitions in the handler independently of approval eligibility.

### REF-007 — Regression and architecture review

- Passed in frontend with Node 23.1.0: `npm run build`, `npm run lint`, `node --experimental-strip-types --test tests/*.mjs` (3 tests). Coverage includes independent resolution with two issues, terminal locks, editing guards, release, version copying and audit linkage.
- A temporary component harness ran the checklist against 8e2b987 and the working tree. All 16 snapshots matched for headings, highlighted excerpts, button state, textarea values and audit summaries. It invoked component callbacks with simulated React state. Headless Chrome produced no usable output, so browser rendering and native event handling remain unverified.
- Reviewed staged changes. Existing trailing whitespace in DocumentViewer, EffectiveVersion and VersionHistory remains staged. No workflow differences observed. The page no longer coordinates writes, and the domain has no React, clock or mock dependency. Persistence and transactional enforcement remain backend work.

## 7. Known Limitations and Follow-up Work

- Workflow state is currently in memory; persistence and transactional updates are deferred to backend development.
- The reviewer identity is simulated.
- Source highlighting currently uses the sample paragraph references rather than general offset-based highlighting.
- The review status handler blocks actions during editing, but some action buttons do not reflect that restriction. Track this as a separate UI consistency fix.
- Comprehensive automated regression tests are not yet in place.

Functional changes and bug fixes should be documented separately from behavior-preserving refactoring. Each refactoring record should be updated with the actual change, validation result, and commit reference after completion.
