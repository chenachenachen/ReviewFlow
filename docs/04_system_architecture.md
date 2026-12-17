

# ReviewFlow — System Architecture

**Document Version:** 0.1  
**Status:** Initial Design

## 1. Purpose

This document defines the system architecture,
technology stack, module responsibilities, communication
interfaces, and proposed source code organization
of ReviewFlow.

The architecture translates the product requirements
and domain model into an implementable software system.

The proposed architecture represents the intended
implementation rather than completed functionality.

## 2. Architectural Objectives

The architecture is designed to support:

- Separation of concerns
- Reliable workflow execution
- Consistent domain state management
- Human-centered interaction
- Replaceable AI service integration
- Persistent and traceable data
- Independent module testing
- Incremental development and extension

The system prioritizes reliability and maintainability
over unnecessary architectural complexity.

## 3. Architectural Approach

ReviewFlow adopts a frontend-backend architecture
combined with a modular monolithic backend.

The frontend and backend communicate through
REST-based HTTP interfaces using JSON.

The backend is organized into modules with clearly
defined responsibilities, while remaining a single
deployable application during the initial MVP.

This approach provides logical separation without
introducing the operational complexity of distributed
microservices.

## 4. Technology Stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React | Interactive user interface |
| Language | TypeScript | Frontend type safety |
| Build Tool | Vite | Development and build process |
| Styling | CSS | Visual presentation and layout |
| Backend | Python | Application implementation |
| API Framework | FastAPI | HTTP endpoints |
| Validation | Pydantic | API data validation |
| Database | SQLite | Persistent data storage |
| Database Access | SQLAlchemy | Database access and transactions |
| Frontend Testing | Vitest | Frontend logic testing |
| Backend Testing | pytest | Backend and workflow testing |
| Version Control | Git | Source code version management |
| Continuous Integration | GitHub Actions | Automated quality checks |

The initial MVP uses a mock AI provider.

Real LLM integration and agent-based orchestration
are planned as future extensions.

## 5. High-Level Architecture

```mermaid
flowchart TD
    USER[Human Reviewer]
    UI[React Frontend]
    CLIENT[API Client]
    API[FastAPI Routes]
    VALIDATION[Pydantic Schemas]
    SERVICE[Application Services]
    DOMAIN[Domain Models and Business Rules]
    AI[AI Provider Interface]
    MOCK[Mock AI Provider]
    LLM[Real LLM Provider - Future]
    REPO[Repository Layer]
    DB[(SQLite Database)]

    USER <--> UI
    UI --> CLIENT
    CLIENT <-->|HTTP and JSON| API
    API --> VALIDATION
    API --> SERVICE
    SERVICE --> DOMAIN
    SERVICE --> AI
    SERVICE --> REPO
    AI --> MOCK
    AI -.-> LLM
    REPO <--> DB
```

The frontend is responsible for information presentation
and user interaction.

The backend is responsible for authoritative business
rules, workflow execution, and persistent system state.

AI-generated information is treated as input to the
workflow rather than an authoritative business decision.

## 6. Architectural Layers

### 6.1 Presentation Layer

Responsibilities:

- Display source documents.
- Present structured requirements.
- Highlight corresponding source evidence.
- Display identified issues and resolution progress.
- Support requirement editing.
- Present latest, effective, and historical versions.
- Provide review and approval actions.
- Display operation results and error messages.

The presentation layer shall not be responsible for
enforcing authoritative business rules.

Frontend validation improves usability, while backend
validation determines whether an operation is permitted.

### 6.2 API Layer

Responsibilities:

- Receive HTTP requests.
- Validate request structures.
- Invoke application services.
- Return structured responses.
- Translate application errors into appropriate
  HTTP responses.

API routes shall remain lightweight and shall not
contain complex workflow logic.

### 6.3 Application Service Layer

The application service layer coordinates business
operations across domain objects and infrastructure.

Responsibilities:

- Requirement creation and extraction
- Issue resolution
- Review state transitions
- Requirement version creation
- Approval and release
- Review event recording
- Controlled requirement export

Related database changes shall be coordinated within
appropriate transaction boundaries.

### 6.4 Domain Layer

The domain layer represents the business concepts
and rules defined in the domain model.

Responsibilities:

- Define domain entities and enumerations.
- Define valid state transitions.
- Determine approval eligibility.
- Maintain domain invariants.
- Distinguish latest and effective versions.
- Determine downstream export eligibility.

Core domain rules should remain independent of
frontend frameworks, HTTP interfaces, AI providers,
and database technologies.

### 6.5 AI Integration Layer

The AI integration layer provides a replaceable
interface for requirement extraction and analysis.

Responsibilities:

- Accept source document content.
- Return structured requirement candidates.
- Return identified issues.
- Return source evidence references.
- Report processing or validation failures.

The initial implementation uses predefined extraction
results for supported sample documents.

The mock provider does not perform general natural
language understanding.

A future LLM provider may implement the same
interface without changing the core review workflow.

AI output shall be validated before it is incorporated
into the domain model.

The AI provider shall not approve requirements,
release versions, or directly modify workflow state.

### 6.6 Persistence Layer

The persistence layer manages durable storage
and retrieval of application data.

Responsibilities:

- Store source documents.
- Store requirements and their versions.
- Store identified issues and resolutions.
- Store source references.
- Store review events.
- Maintain database relationships.
- Support atomic database transactions.

Database access shall be encapsulated through
repository functions or classes.

Application services shall coordinate transactions
rather than allowing individual repositories to
commit related changes independently.

## 7. Proposed Project Structure

The following structure represents the target
organization of the MVP.

Directories and files will be introduced incrementally
as corresponding features are implemented.

```text
ReviewFlow/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   ├── requirements/
│   │   │   ├── documents/
│   │   │   └── review/
│   │   ├── pages/
│   │   │   └── ReviewWorkspace.tsx
│   │   ├── types/
│   │   │   ├── document.ts
│   │   │   ├── requirement.ts
│   │   │   └── review.ts
│   │   ├── services/
│   │   │   └── apiClient.ts
│   │   ├── hooks/
│   │   │   └── useReviewWorkspace.ts
│   │   ├── mocks/
│   │   │   └── mockData.ts
│   │   ├── utils/
│   │   ├── tests/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── documents.py
│   │   │   ├── requirements.py
│   │   │   └── export.py
│   │   ├── domain/
│   │   │   ├── models.py
│   │   │   ├── enums.py
│   │   │   └── rules.py
│   │   ├── schemas/
│   │   │   ├── document.py
│   │   │   ├── requirement.py
│   │   │   └── review.py
│   │   ├── services/
│   │   │   ├── extraction_service.py
│   │   │   ├── review_service.py
│   │   │   ├── version_service.py
│   │   │   └── export_service.py
│   │   ├── ai/
│   │   │   ├── base.py
│   │   │   └── mock_provider.py
│   │   ├── repositories/
│   │   │   ├── document_repository.py
│   │   │   └── requirement_repository.py
│   │   ├── db/
│   │   │   ├── database.py
│   │   │   └── models.py
│   │   └── main.py
│   ├── tests/
│   │   ├── test_review.py
│   │   ├── test_versioning.py
│   │   └── test_export.py
│   └── requirements.txt
│
├── docs/
├── .github/
│   └── workflows/
├── .gitignore
└── README.md
```

## 8. Frontend Architecture

### 8.1 Component-Based Design

The review workspace is composed of reusable
interface components.

Proposed components include:

| Component | Responsibility |
|---|---|
| RequirementList | Display requirements |
| RequirementListItem | Display summary and review status |
| DocumentViewer | Display original source content |
| RequirementEditor | Display and edit selected content |
| IssuePanel | Display and resolve identified issues |
| VersionHistory | Display requirement revisions |
| ReviewActions | Present available review operations |
| ReviewProgress | Display derived review statistics |
| AuditLog | Display recorded review events |

Components should have clearly defined responsibilities
and communicate through explicit inputs and callbacks.

### 8.2 State Management

The frontend distinguishes three types of state.

#### Server State

Persistent business data retrieved from the backend:

- Documents
- Requirements
- Requirement versions
- Issue states
- Review events

#### UI State

Temporary information related to user interaction:

- Selected requirement
- Selected version
- Active filters
- Expanded panels
- Highlighted source references

#### Draft State

Unsubmitted user modifications:

- Edited requirement content
- Issue resolution input
- Unsaved review information

Draft state shall remain separate from confirmed
server state until a successful operation is completed.

The initial MVP uses React state and custom hooks.

An external state management library will only be
introduced if application complexity requires it.

### 8.3 Derived UI State

The frontend may derive display information from
existing state, including:

- Issue resolution progress
- Review progress
- Effective version indicators
- Available review actions
- Filtered requirement lists

Derived information should not be stored redundantly.

Frontend eligibility calculations are used for
interaction feedback and do not replace backend
business rule validation.

### 8.4 Source Evidence Highlighting

When a requirement is selected, the corresponding
source references shall be presented in the document
viewer.

The domain model defines source offsets using
Unicode code-point positions.

The frontend shall explicitly convert or interpret
these offsets when working with JavaScript string
indices, which use UTF-16 code units.

This prevents inconsistent highlighting for source
documents containing non-BMP Unicode characters.

### 8.5 Frontend API Client

The API client encapsulates communication between
React components and the backend.

Responsibilities:

- Send HTTP requests.
- Serialize request data.
- Parse structured responses.
- Handle network and server errors.
- Return operation results to the frontend.

UI components should not independently implement
repeated HTTP communication logic.

## 9. Backend Architecture

### 9.1 Application Services

The backend contains the following primary services.

#### ExtractionService

- Invoke the configured AI provider.
- Validate extraction results.
- Construct requirement candidates.
- Persist newly extracted requirements.

#### ReviewService

- Validate review operations.
- Resolve individual issues.
- Manage review state transitions.
- Approve or reject requirement versions.
- Coordinate approval and release.
- Record review events.

#### VersionService

- Create new requirement versions.
- Preserve historical content.
- Update the latest version reference.
- Maintain version relationships.
- Preserve the existing effective version.

#### ExportService

- Retrieve effective requirement versions.
- Validate downstream export eligibility.
- Generate structured JSON output.

### 9.2 Validation Strategy

Validation is performed at multiple levels.

| Level | Responsibility |
|---|---|
| Frontend | User feedback and input guidance |
| API schema | Request structure and data types |
| Domain rules | Business operation eligibility |
| Database | Persistent data integrity |

Passing schema validation does not imply that
a business operation is valid.

For example, a syntactically valid approval request
shall still be rejected if unresolved issues exist.

### 9.3 Domain and Persistence Models

Domain models describe business concepts and behavior.

Persistence models describe how data is represented
in database tables.

API schemas describe the data exchanged between
the frontend and backend.

These representations may share similar attributes
but have different responsibilities.

The initial implementation shall avoid unnecessary
duplication while maintaining clear boundaries
between these concerns.

## 10. Proposed API Design

The initial REST API may expose the following endpoints.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/documents | Create source document |
| GET | /api/documents/{id} | Retrieve document |
| POST | /api/documents/{id}/extract | Run extraction |
| GET | /api/documents/{id}/requirements | List requirements |
| GET | /api/requirements/{id} | Retrieve requirement |
| GET | /api/requirements/{id}/versions | Retrieve versions |
| POST | /api/requirements/{id}/versions | Create version |
| POST | /api/versions/{id}/approve | Approve and release |
| POST | /api/versions/{id}/reject | Reject version |
| POST | /api/versions/{id}/clarify | Request clarification |
| POST | /api/versions/{id}/resume | Resume review |
| POST | /api/issues/{id}/resolve | Resolve issue |
| GET | /api/requirements/{id}/events | Retrieve history |
| GET | /api/documents/{id}/export | Export effective data |

The final API contracts will be refined during
implementation.

Business operations are exposed explicitly rather
than allowing clients to arbitrarily modify
protected workflow fields.

### 10.1 Error Handling

The API shall provide structured error responses.

Proposed HTTP status codes include:

- 400: Invalid business operation
- 404: Requested resource does not exist
- 409: Conflict with the current resource state
- 422: Invalid request data
- 500: Unexpected internal server error

Authorization-related responses will be introduced
when authentication and authorization are implemented.

The frontend shall display understandable error
messages and preserve relevant unsaved input.

## 11. Data Persistence

### 11.1 Proposed Database Entities

The SQLite database is expected to contain:

- documents
- requirements
- requirement_versions
- issues
- source_references
- version_source_references
- issue_source_references
- review_events

Primary keys and foreign keys shall represent
domain identities and relationships.

Foreign key enforcement shall be enabled for
SQLite database connections.

Version numbers shall be unique within the
same requirement.

The application shall ensure that latest and
effective version references belong to their
corresponding requirement.

### 11.2 Transaction Management

Operations affecting multiple related records
shall be executed atomically where required.

For example, approval and release involve:

1. Validating the latest requirement version.
2. Updating the review status.
3. Updating the effective version reference.
4. Recording approval and release events.
5. Committing the database transaction.

If any required step fails, the transaction
shall be rolled back.

This prevents partially completed operations
from producing inconsistent persistent data.

## 12. Core Data Flows

### 12.1 Document Extraction

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant A as API
    participant S as ExtractionService
    participant AI as AI Provider
    participant DB as Database

    U->>F: Provide source document
    F->>A: Create document
    A->>DB: Persist document
    A-->>F: Return document identifier
    F->>A: Request extraction
    A->>S: Start extraction
    S->>AI: Analyze source content
    AI-->>S: Return structured candidates
    S->>S: Validate and construct domain data
    S->>DB: Persist requirements and issues
    DB-->>S: Commit successful
    S-->>A: Return extracted requirements
    A-->>F: Return response
    F-->>U: Display review workspace
```

### 12.2 Requirement Approval

```mermaid
sequenceDiagram
    participant U as Reviewer
    participant F as Frontend
    participant A as API
    participant S as ReviewService
    participant DB as Database

    U->>F: Approve requirement
    F->>A: Submit approval request
    A->>S: Execute approval
    S->>DB: Read current domain state
    S->>S: Validate approval eligibility

    alt Approval permitted
        S->>DB: Update version and effective reference
        S->>DB: Record review events
        S->>DB: Commit transaction
        S-->>A: Return updated state
        A-->>F: Success
        F-->>U: Display approved version
    else Approval prohibited
        S-->>A: Return domain error
        A-->>F: Operation rejected
        F-->>U: Display explanation
    end
```

### 12.3 Requirement Revision

When the user modifies requirement content:

1. The frontend submits the proposed modification.
2. The backend validates the operation.
3. A new pending version is created.
4. Relevant issues are reassessed.
5. The latest version reference is updated.
6. The existing effective version remains unchanged.
7. A version creation event is recorded.
8. The updated requirement is returned to the frontend.

The frontend shall update confirmed business state
only after receiving a successful response.

## 13. AI Provider Abstraction

The AI provider abstraction separates AI processing
from workflow execution.

A conceptual provider contract is:

```text
Input:
    Source document content

Output:
    Requirement candidates
    Identified issues
    Source evidence references
```

The initial MockAIProvider returns predefined
structured results for supported sample documents.

A future LLMProvider may use a language model
to generate equivalent structured results.

Both implementations shall satisfy the same
application-level contract.

This allows the review workflow to remain stable
when the AI implementation changes.

Agent orchestration, Skills, and external tool
execution are not required for the initial MVP.

## 14. Testing Architecture

Testing shall be organized across multiple levels.

### Unit Testing

Validate individual business rules and domain operations.

### Integration Testing

Validate interactions between services, repositories,
and database transactions.

### API Testing

Validate request schemas, responses, error handling,
and business operation constraints.

### Frontend Testing

Validate component behavior, state synchronization,
and user interaction logic.

### End-to-End Validation

Validate the complete workflow from document input
to approved requirement export.

Detailed test cases and traceability mappings
will be defined in the testing strategy document.

## 15. Development and Deployment

The initial development environment consists of:

- A Vite frontend development server
- A FastAPI backend server
- A local SQLite database

The frontend communicates with the backend through
a configurable API base URL.

Local development may use a Vite proxy or explicitly
configured backend CORS rules.

Environment-specific configuration shall be separated
from application logic.

API keys and credentials shall not be committed
to the Git repository.

The initial MVP does not require cloud infrastructure,
container orchestration, or distributed services.

## 16. Future Architectural Extensions

Potential future extensions include:

- Real LLM integration
- AI evaluation and observability
- Agent-based task orchestration
- Reusable AI Skills
- Asynchronous background processing
- Optimistic concurrency control
- Role-based authorization
- Exceptional approval workflows
- PostgreSQL-based persistence

These extensions shall be introduced according
to demonstrated product requirements rather than
anticipated complexity alone.

## 17. Architecture Maintenance

This document shall evolve alongside the implementation.

Changes to module responsibilities, API contracts,
data structures, or architectural boundaries shall
be reflected in the documentation.

Important architectural decisions shall be recorded
in:

05_design_decisions.md

The architecture shall remain aligned with the
requirements specification and domain model.
