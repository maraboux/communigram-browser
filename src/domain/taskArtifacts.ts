import type { CommunigramProjectView } from "./communigramProjectView";

export interface TaskRequirementArtifact {
  id: string;
  title: string;
  description: string;
}

export interface TaskDocumentArtifact {
  id: string;
  assignmentId: string;
  name: string;
  version: string;
  author: string;
  location: string;
  deliverable: boolean;
}

export interface ProjectDocumentArtifact {
  id: string;
  name: string;
  version: string;
  author: string;
  location: string;
}

export interface TaskArtifacts {
  rowId: string;
  canEditRequirements: boolean;
  canManageDocuments: boolean;
  requirements: TaskRequirementArtifact[];
  documents: TaskDocumentArtifact[];
  availableDocuments: ProjectDocumentArtifact[];
}

export interface TaskArtifactWriteResult {
  view: CommunigramProjectView;
  artifacts: TaskArtifacts;
}

export interface TaskRequirementWriteRequest {
  title: string;
  description: string;
}

export interface TaskDocumentWriteRequest {
  documentId?: string;
  name?: string;
  version?: string;
  author?: string;
  location?: string;
  contentBase64?: string;
  deliverable: boolean;
}

export interface TaskDocumentClassificationRequest {
  deliverable: boolean;
}
