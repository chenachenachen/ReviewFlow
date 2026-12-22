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

import {
  sampleDocument,
  requirements,
  requirementVersions,
  sourceReferences,
  issues,
  reviewEvents,
} from "../mocks/mockData";


const preview: Workspace = {
  sampleDocument,
  requirements: requirements.map((r) => ({ ...r, revision: "0" })),
  requirementVersions,
  sourceReferences,
  issues,
  reviewEvents,
};

export default function ReviewWorkspace() {
  const [data, setData] = useState<Workspace>();
  const [selection, setSelection] = useState("REQ-005");
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const timers: number[] = [];
    const deadline = Date.now() + 95000;
    async function connect() {
      try {
        const result = await loadWorkspace(
          AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]),
        );
        if (!controller.signal.aborted) setData(result);
      } catch {
        if (controller.signal.aborted) return;
        if (Date.now() + 7000 < deadline)
          timers.push(window.setTimeout(connect, 7000));
        else setFailed(true);
      }
    }
    void connect();
    return () => {
      controller.abort();
      timers.forEach((t) => clearTimeout(t));
    };
  }, [attempt]);
  return (
    <LoadedWorkspace
      key={data ? "live" : "preview"}
      initial={data ?? preview}
      readOnly={!data}
      selection={selection}
      remember={setSelection}
      failed={failed}
      retry={() => {
        setFailed(false);
        setAttempt((n) => n + 1);
      }}
    />
  );
}

function LoadedWorkspace({
  initial,
  readOnly,
  selection,
  remember,
  failed,
  retry,
}: {
  initial: Workspace;
  readOnly: boolean;
  selection: string;
  remember: (id: string) => void;
  failed: boolean;
  retry: () => void;
}) {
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
  } = useReviewWorkflow(initial, selection);

  const linked = sourceReferences.filter((ref) =>
    selectedReferenceIds.includes(ref.id),
  );
  const latest = requirements.map((r) =>
    requirementVersions.find((v) => v.id === r.latestVersionId),
  );
  const reviewed = latest.filter(
    (v) => v?.reviewStatus === "approved" || v?.reviewStatus === "rejected",
  ).length;
  return (
    <div className="workspace">
      <header className="workspace-header">
        <h1>ReviewFlow</h1>
        <span className="path">{sampleDocument.title}</span>
        <div className="progress">
          <span>
            {reviewed} of {requirements.length} reviewed
          </span>
          <progress value={reviewed} max={requirements.length} />
        </div>
      </header>

      {readOnly && (
        <div className="preview-notice" role="status">
          <strong>Read-only preview</strong>
          <span>
            Compare requirements with their sources and spot conflicts.
          </span>
          {failed ? (
            <button onClick={retry}>Connection failed · Retry</button>
          ) : (
            <span>
              Connecting to the live demo… This can take about a minute.
            </span>
          )}
        </div>
      )}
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
          issues={issues}
          onSelect={(id) => {
            select(id);
            remember(id);
          }}
        />
        <section key={selectedId} className="panel review">
          <div className="review-content">
            <section
              className="summary"
              aria-label="Requirement and source evidence"
            >
              <div className="primary">
                {" "}
                <div className="review-top">
                  <span className="code">{selectedId}</span>{" "}
                  <div className="meta">
                    <span className={"status " + selectedVersion?.reviewStatus}>
                      {selectedVersion?.reviewStatus.replaceAll("_", " ")}
                    </span>
                    Version {selectedVersion?.versionNumber} ·{" "}
                    {selectedVersion?.category}
                  </div>
                </div>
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
                {readOnly ? (
                  <div className="requirement-editor">
                    <p>{selectedVersion?.content}</p>
                  </div>
                ) : (
                  <RequirementEditor
                    selectedVersion={selectedVersion}
                    draft={draft}
                    canSaveVersion={canSaveVersion}
                    onEdit={startEditing}
                    onDraftChange={updateDraft}
                    onCancel={cancelEditing}
                    onSave={saveNewVersion}
                  />
                )}
              </div>
              <DocumentViewer
                document={sampleDocument}
                linked={linked}
                issues={selectedIssues}
              />
            </section>{" "}
            {readOnly ? (
              <div className="preview-help">
                {selectedIssues.map((i) => (
                  <p key={i.id}>{i.description}</p>
                ))}
                <p>
                  Once connected, you can resolve issues, approve requirements
                  and release versions.
                </p>
              </div>
            ) : (
              <>
                <IssuePanel
                  selectedIssues={selectedIssues}
                  resolutionDrafts={resolutionDrafts}
                  canResolveIssues={canResolveIssues}
                  onDraftChange={updateResolutionDraft}
                  onResolve={resolveIssue}
                />
                {(effectiveVersion || canRelease) && (
                  <>
                    {" "}
                    <EffectiveVersion
                      latestId={selectedVersion?.id}
                      effectiveVersion={effectiveVersion}
                      canRelease={canRelease}
                      releaseVersion={releaseVersion}
                    />
                  </>
                )}
                {selectedVersion?.reviewStatus === "rejected" && !isEditing && (
                  <p className="closed">
                    Rejected · Edit the requirement to submit a new version.
                  </p>
                )}
                <ReviewActions
                  status={selectedVersion?.reviewStatus}
                  openIssueCount={openIssues.length}
                  canApprove={canApprove}
                  canReview={canReview}
                  canResume={canResume}
                  isEditing={isEditing}
                  onReview={changeReviewStatus}
                />
              </>
            )}
          </div>
          <div className="records">
            <details>
              <summary>Audit history · {auditHistory.length}</summary>
              <AuditHistory events={auditHistory} />
            </details>
            <details>
              <summary>Version history · {versionHistory.length}</summary>

              <VersionHistory
                versionHistory={versionHistory}
                selectedRequirement={selectedRequirement}
                issues={issues}
              />
            </details>
          </div>
        </section>
      </main>
    </div>
  );
}
