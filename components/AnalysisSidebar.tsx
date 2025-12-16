import React, { useState } from 'react';
import { Revision, StructuralFix, RiskAssessmentReport, RevisionCategory } from '../types';

interface AnalysisSidebarProps {
  t: any;
  pendingRevisions: Revision[];
  structuralFixes: StructuralFix[];
  riskReport: RiskAssessmentReport | null;
  onConfirmEdit: (revisionId: string) => void;
  onDiscardEdit: (revisionId: string) => void;
  onApplyFix: (fixTitle: string) => void;
  onRunAnalysis?: (type: 'editorial' | 'compliance') => void;
  onFindNewCitations?: () => void;
  onCheckCitationAlignment?: () => void;
  onGenerateBibliography?: () => void;
  onRunRiskAssessment?: () => void;
  onShowNotification: (msg: string) => void;
  isAnalyzing?: boolean;
  onRevisionClick: (revision: Revision) => void;
}

export const AnalysisSidebar: React.FC<AnalysisSidebarProps> = ({
  t,
  pendingRevisions,
  structuralFixes,
  riskReport,
  onConfirmEdit,
  onDiscardEdit,
  onApplyFix,
  onRunAnalysis,
  onFindNewCitations,
  onCheckCitationAlignment,
  onGenerateBibliography,
  onRunRiskAssessment,
  onShowNotification,
  isAnalyzing = false,
  onRevisionClick,
}) => {
  const [activeTab, setActiveTab] = useState<'editorial' | 'compliance' | 'citations'>('editorial');

  const handleReviewClick = () => {
    onShowNotification("Review mode active: Jumped to first revision");
  };

  const handleViewReportClick = () => {
     onShowNotification("Opening full detailed PDF report...");
  };

  return (
    <aside className="w-full h-full flex flex-col shrink-0">
      {/* Info banner */}
      <div className="bg-indigo-50 dark:bg-indigo-900/20 text-indigo-800 dark:text-indigo-300 px-4 py-2 text-[11px] font-medium text-center border-b border-indigo-100 dark:border-indigo-800/50 flex items-center justify-center gap-2">
        <span className="material-symbols-outlined text-[14px]">info</span>
        {t.analysisInfo}
      </div>

      {/* Category Tabs */}
      <div className="border-b border-slate-200 dark:border-border-dark bg-slate-50/50 dark:bg-[#111722] z-10">
        <div className="flex">
          <button 
            onClick={() => setActiveTab('editorial')}
            className={`flex-1 flex flex-col items-center justify-center border-b-2 py-3 px-1 transition-colors ${
              activeTab === 'editorial' 
                ? 'border-primary text-primary bg-white dark:bg-white/5' 
                : 'border-transparent text-text-muted hover:text-slate-700 dark:hover:text-slate-200'
            }`}
          >
            <span className="text-[11px] font-bold uppercase tracking-wider">{t.editorial}</span>
            <span className="text-[10px] opacity-80 mt-0.5">{t.editorialSub}</span>
          </button>
          <button 
            onClick={() => setActiveTab('compliance')}
            className={`flex-1 flex flex-col items-center justify-center border-b-2 py-3 px-1 transition-colors ${
              activeTab === 'compliance' 
                ? 'border-primary text-primary bg-white dark:bg-white/5' 
                : 'border-transparent text-text-muted hover:text-slate-700 dark:hover:text-slate-200'
            }`}
          >
            <span className="text-[11px] font-bold uppercase tracking-wider">{t.compliance}</span>
            <span className="text-[10px] opacity-80 mt-0.5">{t.complianceSub}</span>
          </button>
          <button 
            onClick={() => setActiveTab('citations')}
            className={`flex-1 flex flex-col items-center justify-center border-b-2 py-3 px-1 transition-colors ${
              activeTab === 'citations' 
                ? 'border-primary text-primary bg-white dark:bg-white/5' 
                : 'border-transparent text-text-muted hover:text-slate-700 dark:hover:text-slate-200'
            }`}
          >
            <span className="text-[11px] font-bold uppercase tracking-wider">{t.citations}</span>
            <span className="text-[10px] opacity-80 mt-0.5">{t.citationsSub}</span>
          </button>
        </div>
      </div>

      {/* Analysis Content */}
      <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-[#0f1520] p-4 space-y-5">
        
        {/* Action Button */}
        <div className="mb-2 space-y-2">
          {activeTab === 'citations' ? (
            <div className="flex flex-col gap-3">
              {/* Button 1: FIND & ADD NEW CITATIONS (Primary Request) */}
              <button
                onClick={() => onFindNewCitations && onFindNewCitations()}
                disabled={isAnalyzing}
                className={`w-full flex items-center justify-center gap-2 py-3 rounded-md text-xs font-bold uppercase tracking-wide transition-all shadow-sm
                  ${isAnalyzing
                    ? 'bg-slate-200 dark:bg-slate-700 text-slate-500 cursor-not-allowed' 
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white ring-2 ring-indigo-200 dark:ring-indigo-900/50'}`}
              >
                 {isAnalyzing ? (
                   <>
                     <span className="size-3 border-2 border-white/50 border-t-white rounded-full animate-spin"></span>
                     {t.processing}
                   </>
                 ) : (
                    <>
                      <span className="material-symbols-outlined text-lg">add_circle</span>
                      <div className="flex flex-col items-start leading-none gap-0.5">
                        <span>{t.findAndAdd}</span>
                        <span className="text-[9px] opacity-70 font-normal normal-case">Google Search & Insert Ref</span>
                      </div>
                    </>
                 )}
              </button>

              <div className="grid grid-cols-2 gap-2">
                {/* Button 2: Audit Existing */}
                <button
                    onClick={() => onCheckCitationAlignment && onCheckCitationAlignment()}
                    disabled={isAnalyzing}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-md text-[10px] font-bold uppercase tracking-wide transition-all shadow-sm border border-slate-200 dark:border-slate-700
                    ${isAnalyzing
                        ? 'bg-slate-50 text-slate-400' 
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                >
                    <span className="material-symbols-outlined text-sm">fact_check</span>
                    <span>{t.auditCitations}</span>
                </button>

                 {/* Button 3: Generate Bibliography */}
                 <button
                    onClick={() => onGenerateBibliography && onGenerateBibliography()}
                    disabled={isAnalyzing}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-md text-[10px] font-bold uppercase tracking-wide transition-all shadow-sm border border-emerald-200 dark:border-emerald-900/50
                    ${isAnalyzing
                        ? 'bg-slate-50 text-slate-400' 
                        : 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/30'}`}
                >
                    <span className="material-symbols-outlined text-sm">format_list_bulleted</span>
                    <span>{t.generateBib}</span>
                </button>
              </div>

            </div>
          ) : (
            <button
              onClick={() => onRunAnalysis && onRunAnalysis(activeTab as 'editorial' | 'compliance')}
              disabled={isAnalyzing}
              className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-md text-xs font-bold uppercase tracking-wide transition-all shadow-sm
                ${isAnalyzing
                  ? 'bg-slate-200 dark:bg-slate-700 text-slate-500 cursor-not-allowed' 
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'}`}
            >
              {isAnalyzing ? (
                <>
                  <span className="size-3 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></span>
                  {t.processing}
                </>
              ) : (
                <>
                  {activeTab === 'editorial' && <span className="material-symbols-outlined text-base">smart_toy</span>}
                  {activeTab === 'compliance' && <span className="material-symbols-outlined text-base">query_stats</span>}
                  
                  {activeTab === 'editorial' && t.runLang}
                  {activeTab === 'compliance' && t.runCompl}
                </>
              )}
            </button>
          )}
        </div>

        {/* Pending Revisions */}
        <div className="flex items-center justify-between pb-2">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t.pendingRevisions} ({pendingRevisions.length})</h3>
          <button 
            onClick={handleReviewClick}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-white dark:bg-border-dark border border-slate-200 dark:border-slate-700 shadow-sm text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-50 hover:text-primary transition-all"
          >
            <span className="material-symbols-outlined text-[16px]">category</span>
            {t.reviewChanges}
          </button>
        </div>
        {pendingRevisions.length === 0 && !isAnalyzing && (
            <div className="text-center py-8 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
                <span className="material-symbols-outlined text-slate-300 text-3xl mb-2">check_circle</span>
                <p className="text-xs text-text-muted">{t.noRevisions}</p>
            </div>
        )}
        {pendingRevisions.map((revision) => (
          <RevisionCard
            key={revision.id}
            t={t}
            revision={revision}
            onConfirm={onConfirmEdit}
            onDiscard={onDiscardEdit}
            onRevisionClick={onRevisionClick}
          />
        ))}

        {/* Structural Fixes */}
        <div className="pt-2 flex items-center justify-between pb-1">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">{t.structuralFixes} ({structuralFixes.length})</h3>
        </div>
        {structuralFixes.map((fix) => (
          <StructuralFixCard key={fix.id} structuralFix={fix} onClick={() => onApplyFix(fix.title)} />
        ))}
        {structuralFixes.length === 0 && (
          <div className="text-center py-4 border border-slate-200 dark:border-slate-700 rounded-lg bg-white/50 dark:bg-white/5">
             <p className="text-xs text-text-muted">{t.noStructural}</p>
          </div>
        )}

        {/* Submission Readiness Level */}
        <SubmissionReadinessCard 
          t={t}
          report={riskReport} 
          onRunAssessment={onRunRiskAssessment || (() => {})} 
          onViewReport={handleViewReportClick}
          isAnalyzing={isAnalyzing}
        />
      </div>
    </aside>
  );
};

interface RevisionCardProps {
  t: any;
  revision: Revision;
  onConfirm: (id: string) => void;
  onDiscard: (id: string) => void;
  onRevisionClick: (revision: Revision) => void;
}

const RevisionCard: React.FC<RevisionCardProps> = ({ t, revision, onConfirm, onDiscard, onRevisionClick }) => {
  // Determine color scheme based on category/icon
  let iconBgClass = 'bg-indigo-50 text-indigo-600 border-indigo-100 dark:bg-indigo-900/20 dark:text-indigo-400 dark:border-indigo-900';
  
  if (revision.icon === 'query_stats') {
    iconBgClass = 'bg-purple-50 text-purple-600 border-purple-100 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-900';
  } else if (revision.icon === 'format_quote') {
    iconBgClass = 'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900';
  } else if (revision.icon === 'menu_book') {
    iconBgClass = 'bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-900';
  } else if (revision.category === RevisionCategory.LANGUAGE_NORMALIZATION) {
    iconBgClass = 'bg-indigo-50 text-indigo-600 border-indigo-100 dark:bg-indigo-900/20 dark:text-indigo-400 dark:border-indigo-900';
  } else {
    iconBgClass = 'bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-900/50';
  }

  return (
    <div
      onClick={() => onRevisionClick(revision)}
      className="bg-white dark:bg-paper-dark rounded-lg border border-slate-200 dark:border-border-dark shadow-sm overflow-hidden group animate-in fade-in slide-in-from-bottom-2 duration-500 cursor-pointer hover:border-primary/50 dark:hover:border-primary/50 hover:shadow-lg transition-all"
    >
      <div className="p-3 border-b border-slate-100 dark:border-white/5 flex justify-between items-start bg-slate-50/50 dark:bg-white/5">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-mono text-slate-500 border border-slate-200 dark:border-slate-600 rounded px-1.5 py-0.5 bg-white dark:bg-black/20 w-max">{revision.category}</span>
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-1">{revision.title}</h4>
        </div>
        <div className={`size-6 rounded flex items-center justify-center border ${iconBgClass}`}>
          <span className="material-symbols-outlined text-sm">{revision.icon}</span>
        </div>
      </div>
      <div className="p-4 bg-white dark:bg-paper-dark">
        <div className="text-xs space-y-2 mb-3 font-serif">
          <div className="text-red-500 line-through opacity-60 decoration-slice">{revision.originalText}</div>
          <div className="text-editorial-green font-medium flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">arrow_right_alt</span>
            {revision.proposedText}
          </div>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 italic border-l-2 border-slate-200 pl-2">
          <span className="font-semibold text-slate-600 dark:text-slate-300">{t.rationale}:</span> {revision.rationale}
        </p>
      </div>
      <div className="flex border-t border-slate-100 dark:border-white/5 divide-x divide-slate-100 dark:divide-white/5">
        <button
          className="flex-1 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
          onClick={(e) => { e.stopPropagation(); onDiscard(revision.id); }}
        >{t.discard}</button>
        <button
          className="flex-1 py-2 text-xs font-semibold text-primary hover:bg-slate-50 dark:hover:bg-white/5 transition-colors"
          onClick={(e) => { e.stopPropagation(); onConfirm(revision.id); }}
        >{t.confirm}</button>
      </div>
    </div>
  );
};

interface StructuralFixCardProps {
  structuralFix: StructuralFix;
  onClick: () => void;
}

const StructuralFixCard: React.FC<StructuralFixCardProps> = ({ structuralFix, onClick }) => {
  return (
    <div 
      onClick={onClick}
      className="bg-white dark:bg-paper-dark rounded-lg border border-slate-200 dark:border-border-dark shadow-sm p-3 flex items-center gap-3 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer"
    >
      <span className="material-symbols-outlined text-blue-500 text-lg">{structuralFix.icon}</span>
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-0.5">
          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">{structuralFix.title}</h4>
        </div>
        <p className="text-[10px] text-text-muted">{structuralFix.description}</p>
      </div>
      <span className="material-symbols-outlined text-slate-400 text-sm">chevron_right</span>
    </div>
  );
};

interface SubmissionReadinessCardProps {
  t: any;
  report: RiskAssessmentReport | null;
  onRunAssessment: () => void;
  onViewReport: () => void;
  isAnalyzing: boolean;
}

const SubmissionReadinessCard: React.FC<SubmissionReadinessCardProps> = ({ t, report, onRunAssessment, onViewReport, isAnalyzing }) => {
  const readinessScore = report ? (report.readinessLevel === 'High' ? 92 : report.readinessLevel === 'Medium' ? 65 : 30) : 0;
  
  return (
    <div className="mt-4 rounded-lg overflow-hidden relative group bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700">
      <div className="absolute right-0 top-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -mr-10 -mt-10"></div>
      <div className="relative p-5 text-white">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">{t.submissionReadiness}</h3>
            <div className="flex items-baseline gap-2 mt-1">
              {report ? (
                 <>
                  <span className="text-2xl font-bold text-white">{report.readinessLevel}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded border uppercase tracking-wide
                    ${report.readinessLevel === 'High' ? 'bg-green-500/20 text-green-300 border-green-500/30' : 
                      report.readinessLevel === 'Medium' ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' :
                      'bg-red-500/20 text-red-300 border-red-500/30'}`}>
                    {report.readinessLevel === 'High' ? t.ready : t.needsReview}
                  </span>
                 </>
              ) : (
                <span className="text-xl font-bold text-slate-400">Not Assessed</span>
              )}
            </div>
          </div>
          <div
            className="radial-progress text-[10px] font-bold transition-all duration-1000"
            style={{ 
              '--value': readinessScore, 
              '--size': '2.5rem', 
              '--color': readinessScore > 80 ? 'var(--editorial-green)' : readinessScore > 50 ? '#f59e0b' : '#dc2626' 
            } as React.CSSProperties}
          >
            {/* The content is rendered by the ::before pseudo-element */}
          </div>
        </div>
        
        {report ? (
          <div className="space-y-3">
             <div className="flex justify-between items-center text-xs border-t border-white/10 pt-2">
                <span className="text-slate-400">{t.deskRejectRisk}</span>
                <span className={`font-bold ${
                  report.deskRejectionRisk === 'Low' ? 'text-green-300' :
                  report.deskRejectionRisk === 'Moderate' ? 'text-amber-300' : 'text-red-300'
                }`}>{report.deskRejectionRisk}</span>
              </div>
              
              {report.criticalIssues.length > 0 && (
                <div className="text-xs">
                  <span className="text-slate-400 block mb-1">{t.criticalIssues}:</span>
                  <ul className="list-disc list-inside text-slate-300 space-y-0.5 pl-1">
                    {report.criticalIssues.slice(0, 2).map((issue, idx) => (
                      <li key={idx} className="truncate" title={issue}>{issue}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="text-[10px] text-slate-400 italic mt-2 border-l border-white/20 pl-2">
                Note: {report.reviewerStyleNotes}
              </div>
          </div>
        ) : (
          <p className="text-xs text-slate-400 border-t border-white/10 pt-2">Run assessment to identify scope mismatches, overclaiming, and structural risks.</p>
        )}

        <button 
          onClick={report ? onViewReport : onRunAssessment}
          disabled={isAnalyzing}
          className="w-full mt-4 py-2 bg-white/10 hover:bg-white/20 disabled:opacity-50 border border-white/10 rounded text-xs font-semibold transition-colors flex items-center justify-center gap-2"
        >
          {isAnalyzing ? (
             <>
               <span className="size-2.5 bg-white rounded-full animate-bounce"></span>
               <span className="size-2.5 bg-white rounded-full animate-bounce delay-100"></span>
               <span className="size-2.5 bg-white rounded-full animate-bounce delay-200"></span>
             </>
          ) : (
             report ? t.viewReport : t.runRisk
          )}
        </button>
      </div>
    </div>
  );
};