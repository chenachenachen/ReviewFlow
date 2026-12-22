# 10 — Local PostgreSQL integration

Apply this overlay from the ReviewFlow root. Keep the existing package files, environment, migrations and seed. No new runtime dependencies. Restart both dev processes after applying.

- Terminal 1: `cd backend && npm run build && npm run dev`
- Terminal 2: `cd frontend && npm run build && npm run dev`

Vite proxies /api to 127.0.0.1:3001. The default document is DOC-001. The previous health, list and single requirement routes remain available. GET /api/workspace returns a consistent snapshot. POST /api/requirements/:id/actions takes the latest version ID, a string revision and an operation. Accepted operations are resolve, review, save and release.

Example request body for a fresh REQ-001:

```json
{"expectedRevision":"1","versionId":"REQ-001-V1","operation":{"type":"review","status":"approved"}}
```

A write locks the requirement, validates the requested change, updates related rows, increments revision once and records one event in a transaction. The UI updates the affected requirement only. Other requirements refresh on page reload. A 409 prompts a reload of the affected requirement and keeps draft text for comparison in memory. Browser refresh discards unsaved drafts. On a network failure verify the current state before retrying.

## Manual acceptance checks in a disposable demo database

1. REQ-005 highlights two passages. Approval is blocked until its open issue is resolved.
2. Resolve with an explanation, request clarification, resume, approve and release. Refresh and reselect REQ-005. Confirm the effective version and history.
3. Save changed content. V2 should be pending with a reopened issue and V1 should remain effective.
4. Open REQ-001 in two tabs, edit in one and approve in the other. The stale save must fail. Load the latest and compare the preserved draft.

Use locally only. The actor is simulated and the routes have no user authentication or authorization. Public deployment needs a separate demo data isolation/write policy and API hosting. No model is called.
