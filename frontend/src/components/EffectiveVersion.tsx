import type { 
  RequirementVersion,
} from "../types/requirement";

interface EffectiveVersionProps {
  effectiveVersion: RequirementVersion | undefined;
  canRelease: boolean;
  releaseVersion: () => void;
}

export default function EffectiveVersion({
  effectiveVersion,
  canRelease,
  releaseVersion,
}: EffectiveVersionProps) {
  return (
    <>
      <hr />

        <h3>Effective Version</h3>

        <div className="effective-version">
          {effectiveVersion ? (
            <>
              <strong>
                Version {effectiveVersion.versionNumber}
              </strong>

              <p>{effectiveVersion.content}</p>

              <p className="eligible">
                Currently effective
              </p>
            </>
          ) : (
            <p>No effective version yet.</p>
          )}

          <button
            disabled={!canRelease}
            onClick={releaseVersion}
          >
            Release Latest Version
          </button>
        </div>
    </>
  );
}