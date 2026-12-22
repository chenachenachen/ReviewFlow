# ReviewFlow

ReviewFlow helps a reviewer compare a requirement with its source, resolve conflicting statements and publish an approved version. The sample project covers an equipment monitoring system.

## Try the workflow

Select REQ-005 in a fresh demo. The source specifies both one-second and five-second refresh intervals. Compare the highlighted passages, record a resolution consistent with the requirement, then approve and release it. Edit the requirement and check that the previous release stays effective while the revision awaits review.

## Design decisions

- The requirement and supporting passages stay together across all states. Open issues appear below them so reviewers can compare evidence before acting.
- Approval and release are separate. A pending edit does not displace a published version.
- Each write checks the revision and records a review event in the same PostgreSQL transaction. Stale writes return HTTP 409.

## Run locally

The client uses React, TypeScript and Vite. The API uses Node.js, Express and PostgreSQL. See [local setup and acceptance checks](docs/10_local_integration.md).

The demo uses seeded issues and a simulated reviewer. It does not call an AI model. The current API is intended for local use. See [deployment checklist](docs/11_deployment.md).
