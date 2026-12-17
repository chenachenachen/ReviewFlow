
import { useState } from "react";

import {
  sampleDocument,
  requirements as initialRequirements,
  requirementVersions as initialRequirementVersions,
  issues as initialIssues,
  sourceReferences,
  reviewEvents as initialReviewEvents,
} from "../mocks/mockData";

import type {
  ReviewStatus,
  ReviewEvent,
  ReviewAction,
} from "../types/requirement";

export default function ReviewWorkspace() {
  const [requirements, setRequirements] = useState(initialRequirements);

  const [selectedId, setSelectedId] = useState(requirements[0].id)

  const [issues, setIssues] = useState(initialIssues);

  const [resolutionDrafts, setResolutionDrafts] =
    useState<Record<string, string>>({});

  const [requirementVersions, setRequirementVersions] =
    useState(initialRequirementVersions);

  const [versionDrafts, setVersionDrafts] =
    useState<Record<string, string | undefined>>({});

  const [reviewEvents, setReviewEvents] =
    useState(initialReviewEvents);

  const selectedRequirement = requirements.find(
    (requirements) => requirements.id === selectedId
  )!;

  const selectedVersion = requirementVersions.find(
    (version) =>
      version.id === selectedRequirement.latestVersionId
  );

  const effectiveVersion = requirementVersions.find(
    (version) =>
      version.id === selectedRequirement.effectiveVersionId
  );

  const versionHistory = requirementVersions
    .filter(
      (version) =>
        version.requirementId === selectedRequirement.id
    )
    .sort(
      (a, b) => b.versionNumber - a.versionNumber
    );

  const draft = selectedVersion
    ? versionDrafts[selectedVersion.id]
    : undefined;

  const isEditing = draft !== undefined;

  const canSaveVersion =
    selectedVersion !== undefined &&
    draft !== undefined &&
    draft.trim() !== "" &&
    draft.trim() !== selectedVersion.content.trim();

    const selectedIssues = issues.filter(
      (issue) =>
        issue.requirementVersionId === selectedVersion?.id
    );

  const openIssues = selectedIssues.filter(
    (issue) => issue.status === "open"
  );

  const canApprove = 
    selectedVersion?.reviewStatus === "pending" &&
    openIssues.length === 0;

  const canReview =
  selectedVersion?.reviewStatus === "pending";

  const canResume =
    selectedVersion?.reviewStatus === "needs_clarification";

  const canResolveIssues = canReview || canResume;

  const canRelease =
    selectedVersion !== undefined &&
    selectedVersion.reviewStatus === "approved" &&
    selectedVersion.id !== selectedRequirement.effectiveVersionId &&
    !isEditing;

  const selectedReferenceIds =
  selectedVersion?.sourceReferenceIds ?? [];

  const auditHistory = reviewEvents
    .filter(
      (event) =>
        event.requirementId === selectedRequirement.id
    )
    .reverse();

  function resolveIssue(issueId: string) {
    if (!canResolveIssues || !selectedVersion) return;

    const issue = selectedIssues.find(
      (item) => item.id === issueId
    );

    const resolution = resolutionDrafts[issueId]?.trim();

    if (!issue || issue.status !== "open" || !resolution)
      return;

    setIssues((previousIssues) =>
      previousIssues.map((item) =>
        item.id === issueId
          ? {
              ...item,
              status: "resolved",
              resolution,
            }
          : item
      )
    );

    appendReviewEvent(
      selectedRequirement.id,
      selectedVersion.id,
      "issue_resolved",
      {
        issueId,
        resolution,
      }
    );
  }

  function changeReviewStatus(nextStatus: ReviewStatus) {
    if (!selectedVersion) return;
    if (isEditing) return;

    const allowed =
      (canApprove && nextStatus === "approved") ||
      (canReview && nextStatus === "rejected") ||
      (canReview && nextStatus === "needs_clarification") ||
      (canResume && nextStatus === "pending");

    if (!allowed) return;

    setRequirementVersions((previousVersions) =>
      previousVersions.map((version) =>
        version.id === selectedVersion.id
          ? {
              ...version,
              reviewStatus: nextStatus,
            }
          : version
      )
    );

    const actionMap: Record<ReviewStatus, ReviewAction> = {
      approved: "approved",
      rejected: "rejected",
      needs_clarification: "clarification_requested",
      pending: "review_resumed",
    };

    appendReviewEvent(
      selectedRequirement.id,
      selectedVersion.id,
      actionMap[nextStatus],
      {
        previousStatus: selectedVersion.reviewStatus,
        newStatus: nextStatus,
      }
    );
  }

  function releaseVersion() {
    if (!selectedVersion || !canRelease) return;

    const versionId = selectedVersion.id;

    setRequirements((previous) =>
      previous.map((requirement) =>
        requirement.id === selectedRequirement.id &&
        requirement.latestVersionId === versionId
          ? {
              ...requirement,
              effectiveVersionId: versionId,
            }
          : requirement
      )
    );

    appendReviewEvent(
      selectedRequirement.id,
      versionId,
      "released",
      {
        previousEffectiveVersionId:
          selectedRequirement.effectiveVersionId,
        newEffectiveVersionId: versionId,
      }
    );
  }

  function startEditing() {
    if (!selectedVersion) return;

    setVersionDrafts((previous) => ({
      ...previous,
      [selectedVersion.id]: selectedVersion.content,
    }));
  }

  function updateDraft(content: string) {
    if (!selectedVersion) return;

    setVersionDrafts((previous) => ({
      ...previous,
      [selectedVersion.id]: content,
    }));
  }

  function cancelEditing() {
    if (!selectedVersion) return;

    setVersionDrafts((previous) => ({
      ...previous,
      [selectedVersion.id]: undefined,
    }));
  }

  function saveNewVersion() {
    if (!selectedVersion || !canSaveVersion || draft === undefined)
      return;

    const nextVersionNumber =
      selectedVersion.versionNumber + 1;

    const newVersionId =
      `${selectedRequirement.id}-V${nextVersionNumber}`;

    const createdAt = new Date().toISOString();

    const newVersion = {
      ...selectedVersion,
      id: newVersionId,
      versionNumber: nextVersionNumber,
      content: draft.trim(),
      reviewStatus: "pending" as const,
      createdAt,
    };

    setRequirementVersions((previous) => [
      ...previous,
      newVersion,
    ]);

    setRequirements((previous) =>
      previous.map((requirement) =>
        requirement.id === selectedRequirement.id
          ? {
              ...requirement,
              latestVersionId: newVersionId,
            }
          : requirement
      )
    );

    const newIssues = selectedIssues.map((issue) => ({
      ...issue,
      id: `ISS-${crypto.randomUUID()}`,
      requirementVersionId: newVersionId,
      status: "open" as const,
      resolution: null,
      createdAt,
    }));

    setIssues((previous) => [
      ...previous,
      ...newIssues,
    ]);

    appendReviewEvent(
      selectedRequirement.id,
      newVersionId,
      "version_created",
      {
        previousVersionId: selectedVersion.id,
        previousContent: selectedVersion.content,
        newContent: newVersion.content,
      }
    );

    cancelEditing();
  }

  function appendReviewEvent(
    requirementId: string,
    versionId: string,
    action: ReviewAction,
    details: ReviewEvent["details"] = null
  ) {
    const newEvent: ReviewEvent = {
      id: `EVT-${crypto.randomUUID()}`,
      requirementId,
      versionId,
      action,
      actor: "Reviewer",
      timestamp: new Date().toISOString(),
      details,
    };

    setReviewEvents((previous) => [
      ...previous,
      newEvent,
    ]);
  }

  return (
    <div className="workspace">
      <header className="workspace-header">
        <h1>ReviewFlow</h1>
        <span>Requirements Review Workspace</span>
      </header>

      <main className="workspace-body">

        {/* Left: Requirement list */}
        <section className="panel">
          <h2>Requirements ({requirements.length})</h2>

          {requirements.map((requirement) => {
            const version = requirementVersions.find(
              (item) => item.id === requirement.latestVersionId
            );

            return (
              <div
                className={`requirement-item ${
                selectedId === requirement.id ? "selected" : ""
                }`}
                key={requirement.id}
                onClick={() => setSelectedId(requirement.id)}
                >
                <strong>{requirement.id}</strong>
                <p>{version?.content}</p>
                <small>{version?.reviewStatus}</small>
              </div>
            );
          })}
        </section>

        {/* Center: Source document */}
        <section className="panel">
          <h2>Source Document</h2>
          <h3>{sampleDocument.title}</h3>
          <div className="document-content">
            {sourceReferences.map((reference) => (
                <p
                key={reference.id}
                className={
                    selectedReferenceIds.includes(reference.id)
                    ? "source-highlight"
                    : ""
                }
                >
                {reference.excerpt}
                </p>
            ))}
          </div>
        </section>

        {/* Right: Review details */}
        <section className="panel">
          <h2>Review Details</h2>
          <h3>{selectedRequirement.id}</h3>

          <div className="requirement-editor">
            {isEditing ? (
              <>
                <textarea
                  value={draft ?? ""}
                  onChange={(event) =>
                    updateDraft(event.target.value)
                  }
                />

                <button
                  disabled={!canSaveVersion}
                  onClick={saveNewVersion}
                >
                  Save New Version
                </button>

                <button onClick={cancelEditing}>
                  Cancel
                </button>
              </>
            ) : (
              <>
                <p>{selectedVersion?.content}</p>

                <button
                  disabled={!selectedVersion}
                  onClick={startEditing}
                >
                  Edit Requirement
                </button>
              </>
            )}
          </div>
          <p>Status: {selectedVersion?.reviewStatus}</p>
          <p>Version: {selectedVersion?.versionNumber}</p>

          <hr />

          <h3>Issues ({selectedIssues.length})</h3>

          {selectedIssues.length === 0 ? (
            <p>No identified issues.</p>
          ) : (
            selectedIssues.map((issue) => (
            <div className="issue-card" key={issue.id}>
                <strong>{issue.type}</strong>

                <p>{issue.description}</p>

                <p>Status: {issue.status}</p>

                {issue.status === "open" ? (
                <>
                    <textarea
                      disabled={!canResolveIssues}
                      placeholder="Enter resolution..."
                      value={resolutionDrafts[issue.id] ?? ""}
                      onChange={(event) =>
                          setResolutionDrafts((previous) => ({
                          ...previous,
                          [issue.id]: event.target.value,
                          }))
                      }
                    />

                    <button
                      disabled={
                        !canResolveIssues ||
                        !resolutionDrafts[issue.id]?.trim()
                      }
                      onClick={() => resolveIssue(issue.id)}
                    >
                      Resolve Issue
                    </button>
                                    </>
                ) : (
                <p>Resolution: {issue.resolution}</p>
                )}
            </div>
            ))
          )}
          <hr />

          <h3>Review Action</h3>

          <div className = "approval-check">
            <p>
              Review status: {selectedVersion?.reviewStatus}  
            </p>
            
            <p>
              Open issues: {openIssues.length}
            </p>

            <p className={canApprove ? "eligible" : "blocked"}>
              {canApprove
                ? "Ready for approval"
                : "Approval blocked"}
            </p>
          </div>

          <div className="review-actions">
            <button
              disabled={!canApprove || isEditing}
              onClick={() => changeReviewStatus("approved")}
            >
              Approve
            </button>

            <button
              disabled={!canReview}
              onClick={() => changeReviewStatus("rejected")}
            >
              Reject
            </button>

            <button
              disabled={!canReview}
              onClick={() =>
                changeReviewStatus("needs_clarification")
              }
            >
              Request Clarification
            </button>

            {canResume && (
              <button
                onClick={() => changeReviewStatus("pending")}
              >
                Resume Review
              </button>
            )}
          </div>
        <hr />

        <h3>Effective Version</h3>

        <div className="effective-version">
          {effectiveVersion ? (
            <>
              <strong>
                Version {effectiveVersion.versionNumber}
              </strong>

              <p>{effectiveVersion.content}</p>

              <p className="eligible">
                Currently effective
              </p>
            </>
          ) : (
            <p>No effective version yet.</p>
          )}

          <button
            disabled={!canRelease}
            onClick={releaseVersion}
          >
            Release Latest Version
          </button>
        </div>

        <hr />
        <h3>Audit History ({auditHistory.length})</h3>

        <div className="audit-history">
          {auditHistory.map((event) => (
            <details className="audit-event" key={event.id}>
              <summary>
                {event.action.replace(/_/g, " ")}
              </summary>

              <p>Actor: {event.actor}</p>

              <p>Version: {event.versionId}</p>

              <p>
                Time: {new Date(event.timestamp).toLocaleString()}
              </p>

              {event.details && (
                <div className="audit-details">
                  {Object.entries(event.details).map(([key, value]) => (
                    <div className="audit-field" key={key}>
                      <span className="audit-label">
                        {key.replace(/([A-Z])/g, " $1")}
                      </span>

                      <p>{String(value ?? "—")}</p>
                    </div>
                  ))}
                </div>
              )}
            </details>
          ))}
        </div>
        <hr />
        <h3>Version History ({versionHistory.length})</h3>

        <div className="version-history">
          {versionHistory.map((version) => (
            <details
              className="version-card"
              key={version.id}
            >
              <summary>
                Version {version.versionNumber}

                {version.id === selectedRequirement.latestVersionId
                  ? " — Latest"
                  : " — Historical"}

                {version.id === selectedRequirement.effectiveVersionId
                  ? " — Effective"
                  : ""}
              </summary>

              <p>{version.content}</p>

              <p>Status: {version.reviewStatus}</p>

              <p>
                Created: {new Date(version.createdAt).toLocaleString()}
              </p>

              <h4>Issues</h4>

              {issues
                .filter(
                  (issue) =>
                    issue.requirementVersionId === version.id
                )
                .map((issue) => (
                  <div className="historical-issue" key={issue.id}>
                    <strong>{issue.type}</strong>
                    <p>{issue.description}</p>
                    <p>Status: {issue.status}</p>
                    <p>Resolution: {issue.resolution ?? "—"}</p>
                  </div>
                ))}
            </details>
          ))}
        </div> 
        </section>

      </main>
    </div>
  );
}
