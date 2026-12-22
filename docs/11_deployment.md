# 11 — Public demo deployment checklist

Status — proposed. The local API accepts unauthenticated writes to shared data. Keep it private until the public demo has a safe write policy.

## First public release

- [ ] Give each visitor a separate demo workspace. Enforce ownership on every server read and write, including list and detail routes. Expire demo data and limit writes. Use only fictional data.
- [ ] Use a separate hosted PostgreSQL database. Apply migrations in order and initialize demo data once. Keep DATABASE_URL on the server.
- [ ] Build both packages. Add a production start script for node dist/server.js in backend. Configure the listen address for the host and use its PORT.
- [ ] Serve the frontend build and /api on the same origin. Configure production routing explicitly. The Vite dev proxy runs only during development.
- [ ] Check /api/health and /api/workspace. Verify refresh, conflict handling and release using the local acceptance scenarios. In a separate browser session confirm that another visitor cannot read or change the first session's edits.
- [ ] Link the verified demo from the portfolio. Open the public portfolio in a private window and follow the link on desktop and mobile.

If isolation is deferred, publish a read-only walkthrough and block writes on the server. Keep the editable version local.
