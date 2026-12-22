import type { RequirementVersion } from "../types/requirement";

interface RequirementEditorProps {
  selectedVersion: RequirementVersion | undefined;
  draft: string | undefined;
  canSaveVersion: boolean;
  onEdit: () => void;
  onDraftChange: (content: string) => void;
  onCancel: () => void;
  onSave: () => void;
}

export default function RequirementEditor({
  selectedVersion,
  draft,
  canSaveVersion,
  onEdit,
  onDraftChange,
  onCancel,
  onSave,
}: RequirementEditorProps) {
  return (
    <>
      <div className="requirement-editor">
        {draft !== undefined ? (
          <>
            <textarea
              value={draft}
              onChange={(event) => onDraftChange(event.target.value)}
            />

            <button disabled={!canSaveVersion} onClick={onSave}>
              Save New Version
            </button>

            <button onClick={onCancel}>Cancel</button>
          </>
        ) : (
          <>
            <p>{selectedVersion?.content}</p>

            <button disabled={!selectedVersion} onClick={onEdit}>
              Edit Requirement
            </button>
          </>
        )}
      </div>
      <p>Status: {selectedVersion?.reviewStatus}</p>
      <p>Version: {selectedVersion?.versionNumber}</p>
    </>
  );
}
