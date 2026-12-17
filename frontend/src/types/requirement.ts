
// 1. Allowed values

export type RequirementCategory =
  | "functional"
  | "performance"
  | "interface"
  | "operational"
  | "other";

export type ReviewStatus =
  | "pending"
  | "needs_clarification"
  | "approved"
  | "rejected";

export type IssueType = 
  | "ambiguous"
  | "conflicting";

export type IssueStatus = 
  | "open"
  | "resolved";

export type ReviewAction =
  | "requirement_created"
  | "version_created"
  | "issue_resolved"
  | "clarification_requested"
  | "review_resumed"
  | "approved"
  | "rejected"
  | "released";


// 2. Source document

export interface Document {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}


// 3. Requirement

export interface Requirement {
  id: string;
  documentId: string;
  latestVersionId: string;
  effectiveVersionId: string | null;
}

// 4. Requirement version

export interface RequirementVersion {
  id: string;
  requirementId: string;
  versionNumber: number;
  content: string;
  category: RequirementCategory;
  reviewStatus: ReviewStatus;
  sourceReferenceIds: string[];
  createdAt: string;
}

// 5. Issue

export interface Issue {
  id: string;
  requirementVersionId: string;
  type: IssueType;
  description: string;
  status: IssueStatus;
  resolution: string | null;
  sourceReferenceIds: string[];
  createdAt: string;
}

// 6. Source reference

export interface SourceReference {
  id: string;
  documentId: string;
  startOffset: number;
  endOffset: number;
  excerpt: string;
}


// 7. Review event

export interface ReviewEvent {
  id: string;
  requirementId: string;
  versionId: string;
  action: ReviewAction;
  actor: string;
  timestamp: string;
  details: Record<string, unknown> | null;
}

