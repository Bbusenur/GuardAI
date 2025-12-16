import { Document, DocumentStatus, DocumentOutlineSection, Revision, RevisionCategory, StructuralFix } from './types';

export const MOCK_DOCUMENTS: Document[] = [
  {
    id: 'doc-1',
    title: 'Correlation of Digital Literacy and Academic Performance in Remote Learning Environments',
    status: DocumentStatus.NEEDS_REVIEW,
    editedAgo: '2m ago',
    icon: 'article',
  },
  {
    id: 'doc-2',
    title: 'Literature Review Draft v2',
    status: DocumentStatus.NEARLY_READY,
    editedAgo: '2d ago',
    icon: 'description',
  },
  {
    id: 'doc-3',
    title: 'Statistical Appendix B',
    status: DocumentStatus.READY,
    editedAgo: '5d ago',
    icon: 'table_chart',
  },
];

export const MOCK_OUTLINE: DocumentOutlineSection[] = [
  { id: 'abstract', title: 'Abstract' },
  { id: 'introduction', title: 'Introduction' },
  { id: 'methods', title: 'Methods' },
  { id: 'results', title: 'Results' },
  { id: 'discussion', title: 'Discussion' },
];

export const MOCK_PENDING_REVISIONS: Revision[] = [
  {
    id: 'rev-1',
    category: RevisionCategory.LANGUAGE_NORMALIZATION,
    title: 'Passive Voice Correction',
    icon: 'gavel',
    originalText: 'The study was found to be...',
    proposedText: 'The study demonstrated...',
    rationale: 'Rephrased for clarity and directness (Editorial Standard 4.2).',
  },
  {
    id: 'rev-2',
    category: RevisionCategory.LANGUAGE_NORMALIZATION,
    title: 'Tone Standardization',
    icon: 'translate',
    originalText: 'Previous research says that...',
    proposedText: 'Previous research indicates...',
    rationale: 'Rationale: Shift to formal academic register.',
  },
];

export const MOCK_STRUCTURAL_FIXES: StructuralFix[] = [
  {
    id: 'fix-1',
    title: 'Citation Alignment Fix',
    description: 'Missing reference detected in Introduction.',
    icon: 'format_quote',
  },
  {
    id: 'fix-2',
    title: 'Statistical formatting correction',
    description: 'Table 1 header style non-compliant.',
    icon: 'table_chart',
  },
];

export const MOCK_ACTIVE_DOCUMENT_CONTENT = `
  <h3 id="abstract" class="text-lg font-bold text-slate-800 dark:text-slate-200 mb-4 mt-8 uppercase tracking-wide text-sm">Abstract</h3>
  <p class="mb-6 italic text-slate-600 dark:text-slate-400">
    This study investigates the relationship between digital literacy levels and academic outcomes in undergraduate populations during the 2020-2022 remote learning shift. Findings suggest a strong positive correlation (r=0.78).
  </p>

  <h3 id="introduction" class="text-lg font-bold text-slate-800 dark:text-slate-200 mb-4 mt-8 uppercase tracking-wide text-sm">1. Introduction</h3>
  <p class="mb-6">
    The rapid transition to remote learning modalities in the wake of global health events has necessitated a re-evaluation of pedagogical frameworks. 
    The study <span class="deletion" title="Editorial Deletion: Passive Construction">was found to be</span> <span class="addition" title="Editorial Insertion: Active Voice (Standard)">demonstrated a significant correlation</span> between variable X and Y. Furthermore, data collection <span class="deletion" title="Editorial Deletion: Imprecise Verb">has been done</span> <span class="addition" title="Editorial Insertion: Formal Academic Verb">occurred</span> over a six-month period involving multiple tertiary institutions.
  </p>
  <p class="mb-6">
    Previous research <span class="deletion" title="Editorial Deletion: Informal Phrasing">says that</span> <span class="addition" title="Editorial Insertion: Academic Citation Verb">indicates</span> students with higher digital literacy scores tend to adapt more quickly to asynchronous learning platforms. However, <span class="tooltip-underline cursor-help" title="Citation alignment fix required: Missing supporting reference">a gap exists in the literature regarding long-term retention rates</span>. This paper aims to bridge that gap by analyzing longitudinal data from three distinct cohorts.
  </p>

  <h3 id="methods" class="text-lg font-bold text-slate-800 dark:text-slate-200 mb-4 mt-8 uppercase tracking-wide text-sm">2. Methodology</h3>
  <p class="mb-6">
    A quantitative approach was utilized. Participants (N=450) were recruited via email. The survey instrument consisted of 40 items measuring digital competency, self-efficacy, and academic satisfaction.
    <span class="bg-blue-50 text-blue-600 border border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800 px-1.5 py-0.5 rounded text-sm font-medium" title="Statistical formatting correction suggested">Table 1</span> summarizes the demographic distribution.
  </p>
  <div class="my-8 p-6 bg-slate-50 dark:bg-black/20 rounded border border-dashed border-slate-300 dark:border-border-dark flex flex-col items-center justify-center">
    <p class="text-xs text-text-muted italic mb-2">[Placeholder: Demographic Table - Statistical Review Pending]</p>
    <div class="h-24 w-full max-w-md bg-slate-100 dark:bg-border-dark/30 rounded flex items-center justify-center">
      <span class="material-symbols-outlined text-3xl text-slate-300">table_chart</span>
    </div>
  </div>
  <p class="mb-6">
    Data analysis was performed using SPSS version 26. Descriptive statistics were calculated for all variables. A Pearson correlation coefficient was computed to assess the relationship between digital literacy and GPA.
  </p>

  <h3 id="results" class="text-lg font-bold text-slate-800 dark:text-slate-200 mb-4 mt-8 uppercase tracking-wide text-sm">3. Results</h3>
  <p class="mb-6">
    Initial findings indicate a robust link between pre-term digital competency scores and final course grades.
  </p>

  <h3 id="discussion" class="text-lg font-bold text-slate-800 dark:text-slate-200 mb-4 mt-8 uppercase tracking-wide text-sm">4. Discussion</h3>
  <p class="mb-6">
    These results imply that institutional investment in digital literacy training prior to semester start dates may significantly improve student retention.
  </p>
`;
