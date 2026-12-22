import { useState, useRef } from "react";
import {
  submit,
  loadWorkspace,
  Conflict,
  replaceRequirement,
  type Command,
  type Workspace,
} from "../api/workspace";
import type { ReviewStatus } from "../types/requirement";
import { permissions } from "../domain/workflow";

export function useReviewWorkflow(initial: Workspace, initialId?: string) {
  const [workflow, setWorkflow] = useState(initial);
  const { sampleDocument, sourceReferences } = workflow;
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [savedDrafts, setSavedDrafts] = useState<Record<string, string>>({});
  const { requirements, requirementVersions, issues, reviewEvents } = workflow;
  const [selectedId, setSelectedId] = useState(
    () =>
      requirements.find((r) => r.id === initialId)?.id ?? requirements[0].id,
  );

  const [resolutionDrafts, setResolutionDrafts] = useState<
    Record<string, string>
  >({});

  const [versionDrafts, setVersionDrafts] = useState<
    Record<string, string | undefined>
  >({});

  const selectedRequirement = requirements.find(
    (requirement) => requirement.id === selectedId,
  )!;

  const selectedVersion = requirementVersions.find(
    (version) => version.id === selectedRequirement.latestVersionId,
  );

  const effectiveVersion = requirementVersions.find(
    (version) => version.id === selectedRequirement.effectiveVersionId,
  );

  const versionHistory = requirementVersions
    .filter((version) => version.requirementId === selectedRequirement.id)
    .sort((a, b) => b.versionNumber - a.versionNumber);

  const draft = selectedVersion ? versionDrafts[selectedVersion.id] : undefined;

  const isEditing = draft !== undefined;

  const selectedIssues = issues.filter(
    (issue) => issue.requirementVersionId === selectedVersion?.id,
  );

  const openIssues = selectedIssues.filter((issue) => issue.status === "open");

  const selectedReferenceIds = selectedVersion?.sourceReferenceIds ?? [];

  const auditHistory = reviewEvents
    .filter((event) => event.requirementId === selectedRequirement.id)
    .reverse();

  const rules = permissions(
    selectedVersion,
    selectedRequirement.effectiveVersionId,
    openIssues.length,
    draft,
  );

  async function dispatch(operation: Command | null) {
    if (lock.current || !selectedVersion) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const next = operation
        ? await submit(selectedRequirement, operation)
        : await loadWorkspace();
      const updated = replaceRequirement(workflow, next, selectedId);
      if (!operation) {
        const text = [
          draft,
          ...selectedIssues.map((i) => resolutionDrafts[i.id]),
        ]
          .filter(Boolean)
          .join("\n\n");
        if (text) setSavedDrafts((old) => ({ ...old, [selectedId]: text }));
        setResolutionDrafts((old) => {
          const copy = { ...old };
          selectedIssues.forEach((i) => delete copy[i.id]);
          return copy;
        });
      }
      if (!operation || operation.type === "save") cancelEditing();
      if (operation?.type === "resolve")
        setResolutionDrafts((old) => ({ ...old, [operation.issueId]: "" }));
      setWorkflow(updated);
      setConflict(false);
    } catch (e) {
      if (e instanceof Conflict) setConflict(true);
      setError(e instanceof Error ? e.message : "Request failed.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function resolveIssue(issueId: string) {
    dispatch({
      type: "resolve",
      issueId,
      resolution: resolutionDrafts[issueId],
    });
  }

  function changeReviewStatus(status: ReviewStatus) {
    dispatch({ type: "review", status });
  }

  function releaseVersion() {
    dispatch({ type: "release" });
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
    if (!rules.canSaveVersion) return;
    if (draft !== undefined) void dispatch({ type: "save", content: draft });
  }

  function updateResolutionDraft(issueId: string, value: string) {
    setResolutionDrafts((previous) => ({ ...previous, [issueId]: value }));
  }

  return {
    ...rules,
    busy,
    error,
    conflict,
    reload: () => dispatch(null),
    savedDraft: savedDrafts[selectedId],
    dismissDraft: () => setSavedDrafts((old) => ({ ...old, [selectedId]: "" })),
    select: (id: string) => {
      if (!busy && !conflict) {
        setError("");
        setSelectedId(id);
      }
    },
    requirements,
    requirementVersions,
    selectedId,
    setSelectedId,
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
  };
}
