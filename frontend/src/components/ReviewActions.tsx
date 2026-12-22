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
  if (isEditing || !status || status === "approved" || status === "rejected")
    return null;
  return (
    <div className="decision">
      <h3>Review decision</h3>
      {canResume ? (
        <button onClick={() => onReview("pending")}>Resume Review</button>
      ) : (
        canReview && (
          <>
            {openIssueCount > 0 && (
              <p>Resolve all open issues before approval.</p>
            )}
            <div className="review-actions">
              <button
                disabled={!canApprove}
                onClick={() => onReview("approved")}
              >
                Approve
              </button>
              <button onClick={() => onReview("needs_clarification")}>
                Request Clarification
              </button>
              <button className="reject" onClick={() => onReview("rejected")}>
                Reject
              </button>
            </div>
          </>
        )
      )}
    </div>
  );
}
