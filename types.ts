
export enum DocumentStatus {
  NEEDS_REVIEW = 'Needs Review',
  NEARLY_READY = 'Nearly Ready',
  READY = 'Ready',
}

export interface Document {
  id: string;
  title: string;
  status: DocumentStatus;
  editedAgo: string;
  icon: string; // Material Symbols Outlined icon name
}

export interface DocumentOutlineSection {
  id: string;
  title: string;
}

export enum RevisionCategory {
  LANGUAGE_NORMALIZATION = 'Language normalization',
  STATISTICAL_FORMATTING = 'Statistical & APA Compliance',
  CITATION_ALIGNMENT = 'Citation Alignment',
  REFERENCE_DISCOVERY = 'Reference Discovery',
}

export interface Revision {
  id: string;
  category: RevisionCategory;
  title: string;
  icon: string; // Material Symbols Outlined icon name
  originalText: string;
  proposedText: string;
  rationale: string;
  fullReference?: string; // New field: Holds the full APA reference entry string
}

export interface StructuralFix {
  id: string;
  title: string;
  description: string;
  icon: string; // Material Symbols Outlined icon name
}

export interface RiskAssessmentReport {
  readinessLevel: 'Low' | 'Medium' | 'High';
  deskRejectionRisk: 'Low' | 'Moderate' | 'High';
  criticalIssues: string[];
  reviewerStyleNotes: string;
}