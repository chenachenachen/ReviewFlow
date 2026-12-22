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
              <p>Resolution: {issue.resolution}</p>
            )}
          </div>
        ))
      )}
    </>
  );
}
