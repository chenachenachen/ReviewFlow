import type { Issue } from "../types/requirement";

interface IssuePanelProps {
  selectedIssues: Issue[];
  resolutionDrafts: Record<string, string>;
  canResolveIssues: boolean;
  onDraftChange: (issueId: string, value: string) => void;
  onResolve: (issueId: string) => void;
}

export default function IssuePanel({
  selectedIssues,
  resolutionDrafts,
  canResolveIssues,
  onDraftChange,
  onResolve,
}: IssuePanelProps) {
  return (
    <>
      {selectedIssues.map((issue) => (
        <div className={"issue-card " + issue.status} key={issue.id}>
          <div className="finding">
            <div className="row">
              <strong>
                {issue.type === "conflicting"
                  ? "Conflicting statements"
                  : "Ambiguous wording"}
              </strong>
              <span className={"status " + issue.status}>{issue.status}</span>
            </div>

            <p>{issue.description}</p>
          </div>
          <div className="comparison">
            {" "}
            <div>
              <h3>Resolution</h3>
              {issue.status === "open" && !canResolveIssues ? (
                <p>
                  This review is closed. Edit the requirement to create a new
                  version.
                </p>
              ) : issue.status === "open" ? (
                <>
                  <textarea
                    aria-label="Resolution"
                    disabled={!canResolveIssues}
                    placeholder={
                      issue.type === "ambiguous"
                        ? "Specify a measurable condition and explain why…"
                        : "Which source applies, and why?"
                    }
                    value={resolutionDrafts[issue.id] ?? ""}
                    onChange={(event) =>
                      onDraftChange(issue.id, event.target.value)
                    }
                  />

                  <button
                    disabled={
                      !canResolveIssues || !resolutionDrafts[issue.id]?.trim()
                    }
                    onClick={() => onResolve(issue.id)}
                  >
                    Resolve Issue
                  </button>
                </>
              ) : (
                <p className="resolution">{issue.resolution}</p>
              )}
            </div>
          </div>
        </div>
      ))}
    </>
  );
}
