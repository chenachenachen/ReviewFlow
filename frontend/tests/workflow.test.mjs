import { test } from "node:test";
import assert from "node:assert/strict";
import { applyOperation, canApprove } from "../src/domain/workflow.ts";

test("approval requires a pending version with no open issues", () => {
  const pending = { reviewStatus: "pending" };
  assert.equal(canApprove(pending, 0), true);
  assert.equal(canApprove(pending, 1), false);
  assert.equal(canApprove({ reviewStatus: "rejected" }, 0), false);
  assert.equal(canApprove(undefined, 0), false);
});

import { requirements, requirementVersions, issues, reviewEvents } from "../src/mocks/mockData.ts";

const first = issues[0];
const id = first.requirementVersionId;
const initial = {
  requirements, requirementVersions, reviewEvents,
  issues: [...issues, { ...first, id: "second" }],
};
function run(state, operation, draft, version = id) {
  const event = { id: String(state.reviewEvents.length), actor: "Reviewer", timestamp: "2026-01-01T00:00:00Z" };
  const next = applyOperation(state, version, draft, operation, event);
  if (next !== state) {
    assert.equal(next.reviewEvents.length, state.reviewEvents.length + 1);
    assert.equal(next.reviewEvents.at(-1).requirementId, requirements[3].id);
    assert.equal(next.reviewEvents.at(-1).versionId, next.requirements[3].latestVersionId);
  }
  return next;
}
const review = status => ({ type: "review", status });
const resolve = issueId => ({ type: "resolve", issueId, resolution: " fixed " });
const release = { type: "release" };
const save = { type: "save", issueIds: ["a", "b"], createdAt: "2026-01-01T00:00:00Z" };

test("resolve independently, resume review, release once and preserve history", () => {
  let state = run(initial, resolve(first.id));
  assert.equal(state.issues[0].resolution, "fixed");
  assert.equal(state.issues.at(-1).status, "open");
  assert.equal(run(state, resolve(first.id)), state);
  assert.equal(run(state, review("approved")), state);
  state = run(state, review("needs_clarification"));
  state = run(state, resolve("second"));
  assert.equal(run(state, review("approved")), state);
  state = run(state, review("pending"));
  assert.equal(run(state, review("approved"), "editing"), state);
  state = run(state, review("approved"));
  assert.equal(run(state, release, "editing"), state);
  state = run(state, release);
  assert.equal(run(state, release), state);
  assert.deepEqual(state.reviewEvents.slice(reviewEvents.length).map(e => e.action),
    ["issue_resolved", "clarification_requested", "issue_resolved", "review_resumed", "approved", "released"]);
  const next = run(state, save, " edited ");
  assert.equal(next.requirements[3].effectiveVersionId, id);
  assert.equal(next.requirementVersions.at(-1).reviewStatus, "pending");
  assert.equal(next.requirementVersions.at(-1).content, "edited");
  assert.deepEqual(next.requirementVersions.slice(0, -1), state.requirementVersions);
  assert.deepEqual(next.issues.slice(0, -2), state.issues);
  assert.ok(next.issues.slice(-2).every(i => i.status === "open" && i.resolution === null &&
    i.requirementVersionId === next.requirements[3].latestVersionId));
  assert.equal(run(next, release), next);
});

test("reject locks issues and invalid edits have no effect", () => {
  const state = run(initial, review("rejected"));
  assert.equal(state.reviewEvents.at(-1).action, "rejected");
  assert.equal(run(state, resolve(first.id)), state);
  assert.equal(run(state, review("pending")), state);
  assert.equal(run(state, save, " "), state);
  assert.equal(run(state, save, requirementVersions[3].content), state);
  assert.equal(run(initial, resolve(issues[1].id)), initial);
});
