import { useRef, useState } from "react";
import type { Document, SourceReference, Issue } from "../types/requirement";

export default function DocumentViewer({
  document,
  linked,
  issues,
}: {
  document: Document;
  linked: SourceReference[];
  issues: Issue[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const term = query.trim();
  const text = document.content;
  const chars = Array.from(text);
  const ranges = term
    ? Array.from(
        text.matchAll(
          new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"),
        ),
        (m) => ({ start: m.index!, end: m.index! + m[0].length }),
      )
    : linked
        .map((r) => {
          // mockData counts Unicode code points; JS String.slice uses UTF-16 indices.
          const start = chars.slice(0, r.startOffset).join("").length;
          const end = chars.slice(0, r.endOffset).join("").length;
          if (text.slice(start, end) === r.excerpt) return { start, end };
          return { start: r.startOffset, end: r.endOffset };
        })
        .filter(
          (range, i) =>
            text.slice(range.start, range.end) === linked[i].excerpt,
        )
        .sort((a, b) => a.start - b.start);
  const merged: { start: number; end: number }[] = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r.start < last.end) last.end = Math.max(last.end, r.end);
    else merged.push({ ...r });
  }
  function jump(n: number) {
    setIndex(n);
    requestAnimationFrame(() =>
      dialog.current
        ?.querySelectorAll("mark")
        [n]?.scrollIntoView({ block: "center" }),
    );
  }
  function open() {
    setQuery("");
    dialog.current?.showModal();
    jump(0);
  }
  function quote(value: string, id: string) {
    const issue = issues.find((i) => i.sourceReferenceIds.includes(id));
    const words =
      issue?.type === "ambiguous"
        ? /(['‘’“”"]?\bquickly\b['‘’“”"]?)/gi
        : issue?.type === "conflicting"
          ? /(every\s+(?:(?:\d+|five|one)\s+)?seconds?\b)/gi
          : null;
    return !words
      ? value
      : value
          .split(words)
          .map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
  }
  return (
    <div className="evidence">
      <div className="row">
        <h3>Source evidence</h3>
        <button className="link" onClick={open}>
          View in context ↗
        </button>
      </div>
      {linked.map((r) => (
        <blockquote key={r.id} className="source-highlight">
          {/* <b>{r.id}</b> */}
          <span className="passage">{quote(r.excerpt, r.id)}</span>
        </blockquote>
      ))}
      {!linked.length && <p>No passage linked.</p>}
      <dialog ref={dialog} aria-label="Source document">
        <div className="row">
          <strong>{document.title}</strong>
          <button onClick={() => dialog.current?.close()}>Close</button>
        </div>
        <div className="searchbox">
          <input
            type="search"
            aria-label="Search document"
            placeholder="Search full document…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              jump(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && merged.length)
                jump((index + 1) % merged.length);
            }}
          />
          <span aria-live="polite">
            {term ? "Matches" : "Linked passages"} ·{" "}
            {merged.length ? index + 1 + " / " + merged.length : "0"}
          </span>
          <button
            aria-label="Previous match"
            disabled={!merged.length}
            onClick={() => jump((index + merged.length - 1) % merged.length)}
          >
            ↑
          </button>
          <button
            aria-label="Next match"
            disabled={!merged.length}
            onClick={() => jump((index + 1) % merged.length)}
          >
            ↓
          </button>
          {term && (
            <button
              onClick={() => {
                setQuery("");
                jump(0);
              }}
            >
              Back to evidence
            </button>
          )}
        </div>
        <div className="fulltext" key={term}>
          {merged.map((r, i) => (
            <span key={r.start}>
              {text.slice(i ? merged[i - 1].end : 0, r.start)}
              <mark className={index === i ? "current" : ""}>
                {text.slice(r.start, r.end)}
              </mark>
            </span>
          ))}
          {text.slice(merged.length ? merged[merged.length - 1].end : 0)}
        </div>
      </dialog>
    </div>
  );
}
