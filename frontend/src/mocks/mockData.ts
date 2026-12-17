
import type {
  Document,
  Requirement,
  RequirementVersion,
  Issue,
  SourceReference,
  ReviewEvent,
} from "../types/requirement";

export const sampleDocument: Document = {
  id: "DOC-001",
  title: "Equipment Monitoring System",
  content: `The system shall display the current status of all monitored equipment.

The system shall allow users to export historical data in CSV format.

Critical alerts shall require acknowledgment by a supervisor.

The system shall respond quickly to user interactions.

The main dashboard shall refresh every five seconds.

The main dashboard shall refresh every second.`,
  createdAt: "2026-12-13T10:00:00Z",
};

const initialVersion = {
  versionNumber: 1,
  reviewStatus: "pending" as const,
  createdAt: sampleDocument.createdAt,
};

export const requirementVersions: RequirementVersion[] = [
  {
    ...initialVersion,
    id: "REQ-001-V1",
    requirementId: "REQ-001",
    content: "Display the current status of all monitored equipment.",
    category: "functional",
    sourceReferenceIds: ["REF-001"],
  },
  {
    ...initialVersion,
    id: "REQ-002-V1",
    requirementId: "REQ-002",
    content: "Allow users to export historical data in CSV format.",
    category: "functional",
    sourceReferenceIds: ["REF-002"],
  },
  {
    ...initialVersion,
    id: "REQ-003-V1",
    requirementId: "REQ-003",
    content: "Require supervisor acknowledgment of critical alerts.",
    category: "operational",
    sourceReferenceIds: ["REF-003"],
  },
  {
    ...initialVersion,
    id: "REQ-004-V1",
    requirementId: "REQ-004",
    content: "Respond quickly to user interactions.",
    category: "performance",
    sourceReferenceIds: ["REF-004"],
  },
  {
    ...initialVersion,
    id: "REQ-005-V1",
    requirementId: "REQ-005",
    content: "Refresh the main dashboard every five seconds.",
    category: "performance",
    sourceReferenceIds: ["REF-005", "REF-006"],
  },
];

export const requirements: Requirement[] =
  requirementVersions.map((version) => ({
    id: version.requirementId,
    documentId: sampleDocument.id,
    latestVersionId: version.id,
    effectiveVersionId: null,
  }));


export const sourceReferences: SourceReference[] =
  sampleDocument.content.split("\n\n").map((excerpt, index) => {
    const position = sampleDocument.content.indexOf(excerpt);

    const startOffset = Array.from(
      sampleDocument.content.slice(0, position)
    ).length;

    return {
      id: `REF-00${index + 1}`,
      documentId: sampleDocument.id,
      startOffset,
      endOffset: startOffset + Array.from(excerpt).length,
      excerpt,
    };
  });

  export const issues: Issue[] = [
  {
    id: "ISS-001",
    requirementVersionId: "REQ-004-V1",
    type: "ambiguous",
    description: "The term 'quickly' is not measurable.",
    status: "open",
    resolution: null,
    sourceReferenceIds: ["REF-004"],
    createdAt: sampleDocument.createdAt,
  },
  {
    id: "ISS-002",
    requirementVersionId: "REQ-005-V1",
    type: "conflicting",
    description: "Conflicting refresh intervals: 1 second vs. 5 seconds.",
    status: "open",
    resolution: null,
    sourceReferenceIds: ["REF-005", "REF-006"],
    createdAt: sampleDocument.createdAt,
  },
];

export const reviewEvents: ReviewEvent[] =
  requirementVersions.map((version, index) => ({
    id: `EVT-00${index + 1}`,
    requirementId: version.requirementId,
    versionId: version.id,
    action: "requirement_created",
    actor: "MockAIProvider",
    timestamp: version.createdAt,
    details: null,
  }));