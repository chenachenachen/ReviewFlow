import type { RequirementVersion } from "../types/requirement";

interface EffectiveVersionProps {
  latestId: string | undefined;
  effectiveVersion: RequirementVersion | undefined;
  canRelease: boolean;
  releaseVersion: () => void;
}

export default function EffectiveVersion({
  latestId,
  effectiveVersion,
  canRelease,
  releaseVersion,
}: EffectiveVersionProps) {
  return (
    <div className="effective-version">
      <h3>
        {canRelease ? "Approved · ready to release" : "Effective version"}
      </h3>
      {effectiveVersion ? (
        <>
          <strong>Version {effectiveVersion.versionNumber}</strong>
          {effectiveVersion.id !== latestId && (
            <p>Currently live: {effectiveVersion.content}</p>
          )}
        </>
      ) : (
        <p>No version is live yet.</p>
      )}
      {canRelease && (
        <button onClick={releaseVersion}>Release Latest Version</button>
      )}
    </div>
  );
}
