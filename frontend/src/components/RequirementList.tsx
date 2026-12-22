import type {
  Requirement,
  RequirementVersion,
} from "../types/requirement";

interface RequirementListProps {
  requirements: Requirement[];
  requirementVersions: RequirementVersion[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export default function RequirementList({
  requirements,
  requirementVersions,
  selectedId,
  onSelect,
}: RequirementListProps) {
  return (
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
            onClick={() => onSelect(requirement.id)}
          >
            <strong>{requirement.id}</strong>
            <p>{version?.content}</p>
            <small>{version?.reviewStatus}</small>
          </div>
        );
      })}
    </section>
  );
}