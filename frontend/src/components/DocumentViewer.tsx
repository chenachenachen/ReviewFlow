import type {
  SourceReference,
} from "../types/requirement";

interface DocumentViewerProps {
  title: string;
  sourceReferences: SourceReference[];
  selectedReferenceIds: string[];
}

export default function DocumentViewer({
    title,
    sourceReferences,
    selectedReferenceIds,
}: DocumentViewerProps){
  return (
    <section className="panel">
              <h2>Source Document</h2>
              <h3>{title}</h3>
              <div className="document-content">
                {sourceReferences.map((reference) => (
                    <p
                    key={reference.id}
                    className={
                        selectedReferenceIds.includes(reference.id)
                        ? "source-highlight"
                        : ""
                    }
                    >
                    {reference.excerpt}
                    </p>
                ))}
              </div>
            </section>
  ); 
}