import type {
  Issue,
  Requirement,
  RequirementVersion,
} from "../types/requirement";

interface RequirementListProps {
  issues: Issue[];
  requirements: Requirement[];
  requirementVersions: RequirementVersion[];
  selectedId: string;
  onSelect: (id: string) => void;
}

// Short labels for the five seeded tasks. Fall back to version text for new tasks.
const topics: Record<string, string> = {
  "REQ-001": "Equipment status",
  "REQ-002": "CSV export",
  "REQ-003": "Critical alert acknowledgment",
  "REQ-004": "Interaction response time",
  "REQ-005": "Dashboard refresh interval",
};
export default function RequirementList({
  issues,
  requirements,
  requirementVersions,
  selectedId,
  onSelect,
}: RequirementListProps) {
  return (
    <section className="panel queue">
      <h2>
        Requirements <span className="count">{requirements.length}</span>
      </h2>

      {requirements.map((requirement) => {
        const version = requirementVersions.find(
          (item) => item.id === requirement.latestVersionId,
        );

        const open = issues.filter(
          (i) => i.requirementVersionId === version?.id && i.status === "open",
        ).length;
        return (
          <button
            aria-pressed={selectedId === requirement.id}
            className={`requirement-item ${
              selectedId === requirement.id ? "selected" : ""
            }`}
            key={requirement.id}
            onClick={() => onSelect(requirement.id)}
          >
            <span className="row">
              <strong className="code">{requirement.id}</strong>
              <span className={"status " + version?.reviewStatus}>
                {version?.reviewStatus.replaceAll("_", " ")}
              </span>
            </span>
            <span className="desc">
              {topics[requirement.id] ?? version?.content}
            </span>
            {open > 0 && (
              <small>
                {open} open issue{open > 1 ? "s" : ""}
              </small>
            )}
          </button>
        );
      })}
    </section>
  );
}
