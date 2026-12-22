import type { ReviewEvent } from "../types/requirement";

interface AuditHistoryProps {
  events: ReviewEvent[];
}

export default function AuditHistory({
  events,
}: AuditHistoryProps) {
  return (
    <>
      <hr />

      <h3>Audit History ({events.length})</h3>

      <div className="audit-history">
        {events.map((event) => (
          <details className="audit-event" key={event.id}>
            <summary>
              {event.action.replace(/_/g, " ")}
            </summary>

            <p>Actor: {event.actor}</p>

            <p>Version: {event.versionId}</p>

            <p>
              Time: {new Date(event.timestamp).toLocaleString()}
            </p>

            {event.details && (
              <div className="audit-details">
                {Object.entries(event.details).map(
                  ([key, value]) => (
                    <div className="audit-field" key={key}>
                      <span className="audit-label">
                        {key.replace(/([A-Z])/g, " $1")}
                      </span>

                      <p>{String(value ?? "—")}</p>
                    </div>
                  )
                )}
              </div>
            )}
          </details>
        ))}
      </div>
    </>
  );
}