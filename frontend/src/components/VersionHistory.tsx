import type { 
  Requirement,
  RequirementVersion, 
  Issue
} from "../types/requirement";

interface VersionHistoryProps {
  versionHistory: RequirementVersion[];
  selectedRequirement: Requirement;
  issues: Issue[];
}

export default function VersionHistory({
  versionHistory,
  selectedRequirement,
  issues,
}: VersionHistoryProps) {
  return (
    <>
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
    </>
  );
}