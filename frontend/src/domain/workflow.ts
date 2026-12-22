import type {
  Requirement, RequirementVersion, Issue, ReviewEvent, ReviewStatus, ReviewAction,
} from "../types/requirement";

export function canApprove(version: RequirementVersion | undefined, openCount: number) {
  return version?.reviewStatus === "pending" && openCount === 0;
}

export interface Workflow {
  requirements: Requirement[];
  requirementVersions: RequirementVersion[];
  issues: Issue[];
  reviewEvents: ReviewEvent[];
}

export function permissions(
  version: RequirementVersion | undefined,
  effectiveId: string | null,
  openCount: number,
  draft?: string,
) {
  const canReview = version?.reviewStatus === "pending";
  const canResume = version?.reviewStatus === "needs_clarification";
  return {
    canReview,
    canResume,
    canResolveIssues: canReview || canResume,
    canApprove: canApprove(version, openCount),
    canRelease: version?.reviewStatus === "approved" &&
      version.id !== effectiveId && draft === undefined,
    canSaveVersion: !!version && !!draft?.trim() &&
      draft.trim() !== version.content.trim(),
  };
}

const actions: Record<ReviewStatus, ReviewAction> = {
  approved: "approved",
  rejected: "rejected",
  needs_clarification: "clarification_requested",
  pending: "review_resumed",
};

export type Operation =
  | { type: "resolve"; issueId: string; resolution?: string }
  | { type: "review"; status: ReviewStatus }
  | { type: "release" }
  | { type: "save"; issueIds: string[]; createdAt: string };

export function applyOperation(
  state: Workflow,
  versionId: string,
  draft: string | undefined,
  operation: Operation,
  event: Pick<ReviewEvent, "id" | "timestamp" | "actor">,
): Workflow {
  const version = state.requirementVersions.find(v => v.id === versionId);
  const requirement = state.requirements.find(r => r.latestVersionId === versionId);
  if (!version || !requirement || version.requirementId !== requirement.id) return state;

  const issues = state.issues.filter(i => i.requirementVersionId === versionId);
  const previousEffectiveVersionId = requirement.effectiveVersionId;
  const rules = permissions(version, previousEffectiveVersionId,
    issues.filter(i => i.status === "open").length, draft);

  function record(
    changes: Partial<Workflow>,
    action: ReviewAction,
    details: ReviewEvent["details"],
    targetId = versionId,
  ): Workflow {
    return {
      ...state,
      ...changes,
      reviewEvents: [...state.reviewEvents, {
        ...event, requirementId: version!.requirementId, versionId: targetId, action, details,
      }],
    };
  }

  switch (operation.type) {
    case "resolve": {
      const { issueId } = operation;
      const resolution = operation.resolution?.trim();
      const open = issues.some(i => i.id === issueId && i.status === "open");
      if (!rules.canResolveIssues || !open || !resolution) return state;
      return record({
        issues: state.issues.map(i => i.id === issueId
          ? { ...i, status: "resolved", resolution } : i),
      }, "issue_resolved", { issueId, resolution });
    }
    case "review": {
      const newStatus = operation.status;
      const allowed = {
        approved: rules.canApprove,
        rejected: rules.canReview,
        needs_clarification: rules.canReview,
        pending: rules.canResume,
      };
      if (draft !== undefined || !allowed[newStatus]) return state;
      return record({
        requirementVersions: state.requirementVersions.map(v =>
          v.id === versionId ? { ...v, reviewStatus: newStatus } : v),
      }, actions[newStatus], { previousStatus: version.reviewStatus, newStatus });
    }
    case "release":
      if (!rules.canRelease) return state;
      return record({
        requirements: state.requirements.map(r => r === requirement
          ? { ...r, effectiveVersionId: versionId } : r),
      }, "released", { previousEffectiveVersionId, newEffectiveVersionId: versionId });
    case "save": {
      if (!rules.canSaveVersion || !draft || operation.issueIds.length !== issues.length)
        return state;
      const versionNumber = version.versionNumber + 1;
      const id = `${requirement.id}-V${versionNumber}`;
      const content = draft.trim();
      const { createdAt } = operation;
      const copies = issues.map((issue, index) => ({
        ...issue,
        id: operation.issueIds[index],
        requirementVersionId: id,
        status: "open" as const,
        resolution: null,
        createdAt,
      }));
      return record({
        requirements: state.requirements.map(r => r === requirement
          ? { ...r, latestVersionId: id } : r),
        requirementVersions: [...state.requirementVersions, {
          ...version, id, versionNumber, content, createdAt, reviewStatus: "pending",
        }],
        issues: [...state.issues, ...copies],
      }, "version_created", {
        previousVersionId: versionId, previousContent: version.content, newContent: content,
      }, id);
    }
  }
}
