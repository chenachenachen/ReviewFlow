# Anonymous demo sessions

Use a separate disposable PostgreSQL database and a dedicated role with CREATE on this database and its public schema. Set PGDATABASE=reviewflow_demo (or set DATABASE_URL, which takes precedence) and DEMO_MODE=true in backend/.env. Restart the backend. Run npm run build and npm run dev from backend, then node tests/demo.mjs in another backend terminal. Keep the existing database/migrations and database/seeds SQL files available at runtime. No manual seed is required.

A random HttpOnly cookie identifies a browser session. Tabs share it. Each session gets its own PostgreSQL schema. A transaction-local search path keeps pooled connections isolated. Only a token digest is stored in the registry. A write without a valid session returns 401. Expiry is fixed at two hours. Expired schemas are dropped on the next new session. Maximum 100 live sessions and 100 successful actions each. Do not enter personal data.

Production requires NODE_ENV=production, DEMO_MODE=true, HTTPS and same-origin API routing. Before exposing this small demo, configure request limits at the host, especially for session creation. The capacity cap alone cannot prevent exhaustion. Configure the service bind address and start command for the deployment host. Do not expose the shared development mode.
