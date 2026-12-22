import type { ReviewStatus } from "../types/requirement";

interface ReviewActionsProps {
  status: ReviewStatus | undefined;
  openIssueCount: number;
  canApprove: boolean;
  canReview: boolean;
  canResume: boolean;
  isEditing: boolean;
  onReview: (status: ReviewStatus) => void;
}

export default function ReviewActions({
  status,
  openIssueCount,
  canApprove,
  canReview,
  canResume,
  isEditing,
  onReview,
}: ReviewActionsProps) {
  return (
    <>
      <hr />

      <h3>Review Action</h3>

      <div className="approval-check">
        <p>Review status: {status}</p>

        <p>Open issues: {openIssueCount}</p>

        <p className={canApprove ? "eligible" : "blocked"}>
          {canApprove ? "Ready for approval" : "Approval blocked"}
        </p>
      </div>

      <div className="review-actions">
        <button
          disabled={!canApprove || isEditing}
          onClick={() => onReview("approved")}
        >
          Approve
        </button>

        <button
          disabled={!canReview || isEditing}
          onClick={() => onReview("rejected")}
        >
          Reject
        </button>

        <button
          disabled={!canReview || isEditing}
          onClick={() => onReview("needs_clarification")}
        >
          Request Clarification
        </button>

        {canResume && (
          <button disabled={isEditing} onClick={() => onReview("pending")}>
            Resume Review
          </button>
        )}
      </div>
    </>
  );
}
