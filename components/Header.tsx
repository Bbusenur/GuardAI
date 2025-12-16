import React, { useState } from 'react';
import { Language } from '../translations';

interface HeaderProps {
  t: any;
  currentLang: Language;
  currentTheme: 'light' | 'dark';
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onToggleLeftSidebar: () => void;
  onToggleRightSidebar: () => void;
  onSaveRequest: (format: 'html' | 'txt') => void;
  onExport: () => void;
  onAddDocument: () => void;
  onImport: () => void;
  onOpenLibrary: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  t,
  currentLang,
  currentTheme,
  onToggleLang,
  onToggleTheme,
  onToggleLeftSidebar, 
  onToggleRightSidebar,
  onSaveRequest,
  onExport,
  onAddDocument,
  onImport,
  onOpenLibrary
}) => {
  const [isSaveMenuOpen, setIsSaveMenuOpen] = useState(false);

  const handleSaveClick = (format: 'html' | 'txt') => {
    onSaveRequest(format);
    setIsSaveMenuOpen(false);
  }

  return (
    <header className="flex items-center justify-between whitespace-nowrap border-b border-solid border-slate-200 dark:border-border-dark bg-white dark:bg-[#111722] px-4 py-2 shrink-0 z-20 h-16 shadow-sm">
      <div className="flex items-center gap-3 md:gap-4 text-slate-900 dark:text-white">
        {/* Mobile Menu Button */}
        <button 
          onClick={onToggleLeftSidebar}
          className="lg:hidden p-2 -ml-2 text-slate-500 hover:text-primary transition-colors"
          aria-label="Open Document Menu"
        >
          <span className="material-symbols-outlined text-2xl">menu</span>
        </button>

        <div className="size-8 md:size-10 flex items-center justify-center bg-indigo-600 rounded-lg text-white shadow-sm ring-1 ring-black/5 shrink-0">
          <span className="material-symbols-outlined text-xl md:text-2xl">folder_managed</span>
        </div>
        <div className="overflow-hidden">
          <div className="flex items-center gap-2">
            <span className="text-[9px] md:text-[10px] font-bold tracking-wider text-indigo-600 dark:text-indigo-400 uppercase bg-indigo-50 dark:bg-indigo-900/30 px-1.5 py-0.5 rounded-sm border border-indigo-100 dark:border-indigo-800 truncate">{t.projectWorkspace}</span>
          </div>
          {/* Removed App Title/Project Name as requested */}
        </div>
      </div>
      
      <div className="flex flex-1 justify-end items-center gap-2 md:gap-6">
         
         <div className="flex items-center gap-2 border-r border-slate-200 dark:border-slate-700 pr-2 mr-2 md:pr-4 md:mr-0">
            {/* Theme Toggle */}
            <button
              onClick={onToggleTheme}
              className="flex items-center justify-center size-8 rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title={t.toggleTheme}
            >
              <span className="material-symbols-outlined text-[20px]">
                {currentTheme === 'dark' ? 'light_mode' : 'dark_mode'}
              </span>
            </button>

            {/* Language Toggle */}
            <button
                onClick={onToggleLang}
                className="flex items-center justify-center size-8 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                title="Switch Language"
            >
                {currentLang.toUpperCase()}
            </button>
         </div>

        <div className="hidden md:flex gap-3 pr-6 border-r border-slate-200 dark:border-slate-700">
          <button 
            onClick={onOpenLibrary}
            className="flex items-center gap-2 text-slate-600 dark:text-slate-300 hover:text-primary dark:hover:text-primary transition-colors text-sm font-medium"
          >
            <span className="material-symbols-outlined text-[20px]">library_books</span>
            <span className="hidden xl:inline">{t.library}</span>
          </button>
          <button 
            onClick={onImport}
            className="flex items-center gap-2 text-slate-600 dark:text-slate-300 hover:text-primary dark:hover:text-primary transition-colors text-sm font-medium"
          >
             <span className="material-symbols-outlined text-[20px]">upload_file</span>
             <span className="hidden xl:inline">{t.import}</span>
          </button>
          <button 
            onClick={onAddDocument}
            className="flex items-center gap-2 px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 rounded-md text-sm font-semibold transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            {t.addDocument}
          </button>
        </div>
        
        <div className="flex gap-2">
          {/* Mobile Analysis Toggle */}
          <button 
            onClick={onToggleRightSidebar}
            className="lg:hidden flex items-center justify-center size-9 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-primary transition-colors"
            title="View Analysis"
          >
            <span className="material-symbols-outlined text-[20px]">analytics</span>
            <span className="absolute -top-1 -right-1 flex size-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full size-2.5 bg-red-500"></span>
            </span>
          </button>

          <div className="relative hidden sm:block">
            <button 
              onClick={() => setIsSaveMenuOpen(!isSaveMenuOpen)}
              className="flex items-center justify-center gap-2 overflow-hidden rounded-md h-9 px-4 bg-white border border-slate-200 dark:bg-border-dark dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">save_alt</span>
              <span className="truncate">{t.saveDraft}</span>
               <span className="material-symbols-outlined text-[16px]">expand_more</span>
            </button>
            {isSaveMenuOpen && (
               <>
                <div className="fixed inset-0 z-20" onClick={() => setIsSaveMenuOpen(false)}></div>
                <div className="absolute top-full right-0 mt-1 w-56 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 py-1 z-30 flex flex-col">
                    <button onClick={() => handleSaveClick('html')} className="text-left px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-2">
                       <span className="material-symbols-outlined text-sm">code</span> {t.saveAsHtml}
                    </button>
                    <button onClick={() => handleSaveClick('txt')} className="text-left px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-2">
                       <span className="material-symbols-outlined text-sm">notes</span> {t.saveAsTxt}
                    </button>
                </div>
                </>
            )}
          </div>
          <button 
            onClick={onExport}
            className="flex items-center justify-center gap-2 overflow-hidden rounded-md h-9 px-3 md:px-4 bg-slate-800 text-white text-xs font-semibold hover:bg-slate-700 transition-colors shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px]">print</span>
            <span className="truncate hidden md:inline">{t.exportReport}</span>
            <span className="md:hidden">Export</span>
          </button>
        </div>
      </div>
    </header>
  );
};