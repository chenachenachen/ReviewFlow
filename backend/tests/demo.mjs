import assert from "node:assert/strict";
const api = "http://127.0.0.1:3001/api";
async function get(path, cookie = "") {
  const r = await fetch(api + path, { headers: { cookie } });
  assert.equal(r.status, 200);
  return [await r.json(), r.headers.get("set-cookie")?.split(";")[0]];
}
const [, a] = await get("/workspace"),
  [, b] = await get("/workspace");
assert.ok(a && b && a !== b);
const post = (cookie) =>
  fetch(api + "/requirements/REQ-001/actions", {
    method: "POST",
    headers: { cookie, "Content-Type": "application/json" },
    body: JSON.stringify({
      expectedRevision: "1",
      versionId: "REQ-001-V1",
      operation: { type: "review", status: "approved" },
    }),
  });
assert.equal((await post("")).status, 401);
assert.equal((await post(a)).status, 200);
assert.equal((await post(a)).status, 409);
for (const [cookie, status, revision] of [
  [a, "approved", "2"],
  [b, "pending", "1"],
]) {
  assert.equal(
    (await get("/workspace", cookie))[0].requirements[0].revision,
    revision,
  );
  assert.equal((await get("/requirements", cookie))[0][0].reviewStatus, status);
  assert.equal(
    (await get("/requirements/REQ-001", cookie))[0].reviewStatus,
    status,
  );
}
console.log(
  "PASS isolated sessions, refresh, list, detail, no cookie, stale write",
);
