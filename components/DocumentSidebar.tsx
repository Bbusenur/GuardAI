import React, { useState, useEffect } from 'react';
import { Document, DocumentOutlineSection, DocumentStatus } from '../types';

interface DocumentSidebarProps {
  t: any;
  documents: Document[];
  activeDocument: Document;
  setActiveDocument: (doc: Document) => void;
  onDeleteDocument: (id: string) => void;
  onRenameDocument: (id: string, newTitle: string) => void;
  documentOutline: DocumentOutlineSection[];
  activeOutlineSection: DocumentOutlineSection;
  setActiveOutlineSection: (section: DocumentOutlineSection) => void;
}

export const DocumentSidebar: React.FC<DocumentSidebarProps> = ({
  t,
  documents,
  activeDocument,
  setActiveDocument,
  onDeleteDocument,
  onRenameDocument,
  documentOutline,
  activeOutlineSection,
  setActiveOutlineSection,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredDocuments = documents.filter(doc =>
    doc.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <aside className="w-full h-full flex flex-col shrink-0">
      <div className="flex flex-col flex-1 min-h-0">
        {/* Document Library Header */}
        <div className="p-4 border-b border-slate-200 dark:border-border-dark bg-white dark:bg-[#111722]">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">{t.library}</h3>
            <span className="text-[10px] text-text-muted bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-full">{filteredDocuments.length} {t.files}</span>
          </div>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-2.5 top-2 text-slate-400 text-sm">search</span>
            <input
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded focus:ring-1 focus:ring-primary focus:border-primary outline-none"
              placeholder={t.searchPlaceholder}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Document List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {filteredDocuments.length > 0 ? (
            filteredDocuments.map((doc) => (
              <DocumentListItem
                key={doc.id}
                document={doc}
                isActive={doc.id === activeDocument.id}
                onClick={() => setActiveDocument(doc)}
                onDelete={() => onDeleteDocument(doc.id)}
                onRename={(newTitle) => onRenameDocument(doc.id, newTitle)}
                t={t}
              />
            ))
          ) : (
            <div className="text-center py-4 text-xs text-text-muted italic">No documents found</div>
          )}
        </div>
      </div>

      {/* Active Document Outline */}
      <div className="border-t border-slate-200 dark:border-border-dark bg-white dark:bg-[#111722] max-h-[40%] flex flex-col">
        <div className="p-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0f1520]">
          <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
            <span className="material-symbols-outlined text-sm">toc</span>
            {t.activeOutline}
          </h3>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          <div className="flex flex-col gap-0.5 text-xs">
            {documentOutline.map((section) => (
              <DocumentOutlineItem
                key={section.id}
                section={section}
                isActive={section.id === activeOutlineSection.id}
                onClick={() => setActiveOutlineSection(section)}
              />
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
};

interface DocumentListItemProps {
  document: Document;
  isActive: boolean;
  onClick: () => void;
  onDelete: () => void;
  onRename: (newTitle: string) => void;
  t: any;
}

const DocumentListItem: React.FC<DocumentListItemProps> = ({ document, isActive, onClick, onDelete, onRename, t }) => {
  const [isRenaming, setIsRenaming] = useState(false);
  const [editTitle, setEditTitle] = useState(document.title);
  
  // Sync if title updates externally
  useEffect(() => {
    setEditTitle(document.title);
  }, [document.title]);

  const handleSaveRename = () => {
    if (editTitle.trim()) {
        onRename(editTitle.trim());
    } else {
        setEditTitle(document.title); // Revert if empty
    }
    setIsRenaming(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        handleSaveRename();
    } else if (e.key === 'Escape') {
        setEditTitle(document.title);
        setIsRenaming(false);
    }
  };

  const statusColors = {
    [DocumentStatus.NEEDS_REVIEW]: 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800',
    [DocumentStatus.NEARLY_READY]: 'bg-green-50 text-green-700 border border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800',
    [DocumentStatus.READY]: 'bg-green-50 text-green-700 border border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800',
  };

  const activeClasses = isActive
    ? 'border-primary/40 bg-white dark:bg-white/5 shadow-sm'
    : 'border-transparent hover:border-slate-200 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-white/5 opacity-80 hover:opacity-100';

  const iconBgClasses = isActive
    ? 'bg-primary/10 text-primary'
    : 'bg-slate-100 dark:bg-slate-800 text-slate-400 group-hover:bg-white group-hover:shadow-sm';

  const titleClasses = isActive
    ? 'text-slate-900 dark:text-white font-semibold'
    : 'text-slate-700 dark:text-slate-300 font-medium';

  return (
    <div
      className={`group relative rounded-lg border ${activeClasses} p-3 cursor-pointer transition-all`}
      onClick={() => !isRenaming && onClick()}
    >
      {isActive && <div className="absolute -left-[1px] top-3 bottom-3 w-1 bg-primary rounded-r-sm"></div>}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className={`shrink-0 mt-0.5 size-8 rounded flex items-center justify-center ${iconBgClasses} transition-colors`}>
            <span className="material-symbols-outlined text-lg">{document.icon}</span>
          </div>
          <div className="flex-1 min-w-0">
            {isRenaming ? (
                <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onBlur={handleSaveRename}
                    onKeyDown={handleKeyDown}
                    onClick={(e) => e.stopPropagation()}
                    autoFocus
                    className="w-full text-sm px-1 py-0.5 border border-primary rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none"
                />
            ) : (
                <h4 
                    className={`text-sm truncate ${titleClasses}`} 
                    title={document.title}
                    onDoubleClick={(e) => {
                        e.stopPropagation();
                        setIsRenaming(true);
                    }}
                >
                    {document.title}
                </h4>
            )}
            <div className="flex items-center gap-2 mt-1.5">
              <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide ${statusColors[document.status]}`}>
                {document.status}
              </span>
              <span className="text-[10px] text-text-muted">{document.editedAgo}</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center shrink-0 self-start mt-0.5 relative z-10">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsRenaming(true);
            }}
             className="p-1.5 rounded-md text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
            title="Rename"
          >
             <span className="material-symbols-outlined text-[18px]">edit</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="p-1.5 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
            title={t.deleteDoc}
          >
            <span className="material-symbols-outlined text-[18px]">delete</span>
          </button>
        </div>
      </div>
    </div>
  );
};


interface DocumentOutlineItemProps {
  section: DocumentOutlineSection;
  isActive: boolean;
  onClick: () => void;
}

const DocumentOutlineItem: React.FC<DocumentOutlineItemProps> = ({ section, isActive, onClick }) => {
  return (
    <a
      className={`flex items-center gap-2 px-2 py-1.5 rounded-md transition-colors ${isActive ? 'bg-primary/5 text-primary font-semibold' : 'text-text-muted hover:bg-slate-50 dark:hover:bg-white/5 hover:text-primary'
        }`}
      href={`#${section.id}`}
      onClick={(e) => {
        e.preventDefault();
        onClick();
        document.getElementById(section.id)?.scrollIntoView({ behavior: 'smooth' });
      }}
    >
      <span className={`rounded-full ${isActive ? 'w-1.5 h-1.5 bg-primary' : 'w-1 h-1 bg-slate-300 dark:bg-slate-500'}`}></span>
      <span>{section.title}</span>
    </a>
  );
};