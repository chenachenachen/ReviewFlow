import { useEffect, useState } from "react";
import { loadWorkspace, type Workspace } from "../api/workspace";
import { useReviewWorkflow } from "../hooks/useReviewWorkflow";
import AuditHistory from "../components/AuditHistory";
import RequirementList from "../components/RequirementList";
import DocumentViewer from "../components/DocumentViewer";
import RequirementEditor from "../components/RequirementEditor";
import IssuePanel from "../components/IssuePanel";
import ReviewActions from "../components/ReviewActions";
import EffectiveVersion from "../components/EffectiveVersion";
import VersionHistory from "../components/VersionHistory";

export default function ReviewWorkspace() {
  const [data, setData] = useState<Workspace>();
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    loadWorkspace(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, []);
  if (!data)
    return (
      <main className="panel">
        {error ? (
          <div role="alert">
            {error} <button onClick={() => location.reload()}>Retry</button>
          </div>
        ) : (
          <p>Loading workspace…</p>
        )}
      </main>
    );
  return <LoadedWorkspace initial={data} />;
}

function LoadedWorkspace({ initial }: { initial: Workspace }) {
  const {
    busy,
    error,
    conflict,
    reload,
    savedDraft,
    dismissDraft,
    select,
    requirements,
    requirementVersions,
    selectedId,
    sampleDocument,
    sourceReferences,
    selectedReferenceIds,
    selectedRequirement,
    selectedVersion,
    draft,
    startEditing,
    updateDraft,
    cancelEditing,
    saveNewVersion,
    selectedIssues,
    resolutionDrafts,
    updateResolutionDraft,
    resolveIssue,
    openIssues,
    isEditing,
    changeReviewStatus,
    effectiveVersion,
    releaseVersion,
    auditHistory,
    versionHistory,
    issues,
    canSaveVersion,
    canResolveIssues,
    canReview,
    canResume,
    canApprove,
    canRelease,
  } = useReviewWorkflow(initial);

  return (
    <div className="workspace">
      <header className="workspace-header">
        <h1>ReviewFlow</h1>
        <span>Requirements Review Workspace</span>
      </header>

      {(busy || error || conflict) && (
        <div
          className="panel"
          style={{ position: "sticky", top: 0, zIndex: 1 }}
          role="alert"
        >
          {busy ? "Updating workspace…" : error}
          {conflict && !busy && (
            <button onClick={reload}>
              Load latest and keep draft for comparison
            </button>
          )}
        </div>
      )}
      <main className="workspace-body" inert={busy || conflict}>
        <RequirementList
          requirements={requirements}
          requirementVersions={requirementVersions}
          selectedId={selectedId}
          onSelect={select}
        />
        <DocumentViewer
          title={sampleDocument.title}
          sourceReferences={sourceReferences}
          selectedReferenceIds={selectedReferenceIds}
        />
        <section className="panel">
          <h2>Review Details</h2>
          <h3>{selectedRequirement.id}</h3>

          {savedDraft && (
            <aside>
              <h3>Previous draft · compare before editing</h3>
              <textarea
                aria-label="Previous draft"
                value={savedDraft}
                readOnly
              />
              <button onClick={dismissDraft}>Dismiss draft</button>
            </aside>
          )}
          <RequirementEditor
            selectedVersion={selectedVersion}
            draft={draft}
            canSaveVersion={canSaveVersion}
            onEdit={startEditing}
            onDraftChange={updateDraft}
            onCancel={cancelEditing}
            onSave={saveNewVersion}
          />
          <IssuePanel
            selectedIssues={selectedIssues}
            resolutionDrafts={resolutionDrafts}
            canResolveIssues={canResolveIssues}
            onDraftChange={updateResolutionDraft}
            onResolve={resolveIssue}
          />
          <ReviewActions
            status={selectedVersion?.reviewStatus}
            openIssueCount={openIssues.length}
            canApprove={canApprove}
            canReview={canReview}
            canResume={canResume}
            isEditing={isEditing}
            onReview={changeReviewStatus}
          />

          <EffectiveVersion
            effectiveVersion={effectiveVersion}
            canRelease={canRelease}
            releaseVersion={releaseVersion}
          />

          <AuditHistory events={auditHistory} />

          <VersionHistory
            versionHistory={versionHistory}
            selectedRequirement={selectedRequirement}
            issues={issues}
          />
        </section>
      </main>
    </div>
  );
}
