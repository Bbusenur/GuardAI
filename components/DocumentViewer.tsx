import React, { useRef, useState, useEffect } from 'react';

interface DocumentViewerProps {
  t: any;
  documentTitle: string;
  wordCount: number;
  lastRevised: string;
  version: string;
  documentContent: string;
  onContentChange: (newContent: string) => void;
  fontFamily: 'serif' | 'sans';
  setFontFamily: (font: 'serif' | 'sans') => void;
  fontSize: number;
  setFontSize: (size: number) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onSmartRefine?: (text: string, command: string) => void;
}

// Toolbar Component now just handles Input UI and delegates execution
const EditorToolbar = ({ 
  t,
  fontFamily, 
  setFontFamily,
  fontSize,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onCommandSubmit,
  isProcessing
}: { 
  t: any,
  fontFamily: 'serif' | 'sans', 
  setFontFamily: (f: 'serif' | 'sans') => void,
  fontSize: number,
  onUndo?: () => void,
  onRedo?: () => void,
  canUndo?: boolean,
  canRedo?: boolean,
  onCommandSubmit: (command: string) => void,
  isProcessing: boolean
}) => {
  const [commandInput, setCommandInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (commandInput.trim()) {
      onCommandSubmit(commandInput);
      setCommandInput('');
    }
  };

  return (
    <div className="sticky top-0 z-20 flex flex-col md:flex-row flex-wrap items-center gap-2 p-2 bg-slate-50 dark:bg-[#0B1019] border-b border-slate-200 dark:border-border-dark mb-4 mx-[-2rem] mt-[-2rem] md:mx-[-3rem] md:mt-[-3rem] lg:mx-[-4rem] lg:mt-[-4rem] px-4 md:px-12 lg:px-16 shadow-sm">
        
        {/* Undo / Redo */}
        <div className="flex gap-1">
            <button 
                onClick={onUndo}
                disabled={!canUndo}
                className={`size-9 flex items-center justify-center rounded transition-colors ${!canUndo ? 'text-slate-300 dark:text-slate-700 cursor-not-allowed' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
                title={t.undo}
            >
                <span className="material-symbols-outlined text-[20px]">undo</span>
            </button>
            <button 
                onClick={onRedo}
                disabled={!canRedo}
                className={`size-9 flex items-center justify-center rounded transition-colors ${!canRedo ? 'text-slate-300 dark:text-slate-700 cursor-not-allowed' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
                title={t.redo}
            >
                <span className="material-symbols-outlined text-[20px]">redo</span>
            </button>
        </div>

        <div className="w-[1px] h-6 bg-slate-300 dark:bg-slate-700 mx-1 hidden md:block"></div>

        {/* Font Family Toggle */}
        <div className="flex bg-slate-200 dark:bg-slate-800 p-0.5 rounded">
            <button
                onClick={() => setFontFamily('serif')}
                className={`px-2 py-1 text-[10px] font-serif rounded-sm transition-colors ${fontFamily === 'serif' ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400'}`}
            >
                Serif
            </button>
            <button
                onClick={() => setFontFamily('sans')}
                className={`px-2 py-1 text-[10px] font-sans rounded-sm transition-colors ${fontFamily === 'sans' ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400'}`}
            >
                Sans
            </button>
        </div>

        {/* Font Size Display */}
         <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-[10px] font-mono text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
            <span className="material-symbols-outlined text-[14px]">format_size</span>
            {fontSize}px
        </div>

        <div className="flex-1 w-full md:w-auto">
            <form onSubmit={handleSubmit} className="relative flex items-center group">
                 <div className="absolute left-2 flex items-center justify-center text-indigo-500 pointer-events-none">
                    <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                 </div>
                 <input 
                    type="text" 
                    value={commandInput}
                    onChange={(e) => setCommandInput(e.target.value)}
                    placeholder={t.magicCommandPlaceholder}
                    className="w-full pl-8 pr-12 py-2 bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-900 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent shadow-sm transition-all"
                 />
                 <button 
                    type="submit" 
                    disabled={isProcessing || !commandInput.trim()}
                    className="absolute right-1 top-1 bottom-1 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                 >
                    {isProcessing ? (
                        <span className="size-3 border-2 border-white/50 border-t-white rounded-full animate-spin"></span>
                    ) : t.runCommand}
                 </button>
            </form>
        </div>
    </div>
  );
};

export const DocumentViewer: React.FC<DocumentViewerProps> = ({
  t,
  documentTitle,
  wordCount,
  lastRevised,
  version,
  documentContent,
  onContentChange,
  fontFamily,
  setFontFamily,
  fontSize,
  setFontSize,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onSmartRefine
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  // Store the user's last valid selection in the editor
  const savedSelectionRange = useRef<Range | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // 1. Capture Selection Logic
  // We listen to selection changes. If the selection is inside the editor, we save it.
  // If the user clicks outside (e.g. into the input box), the selection moves there,
  // so we STOP updating our ref, effectively "freezing" the last valid editor selection.
  useEffect(() => {
    const handleSelectionChange = () => {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            
            // Only save if the selection is strictly INSIDE the editor div
            if (editorRef.current && editorRef.current.contains(range.commonAncestorContainer)) {
                // We clone it because the live range object changes
                savedSelectionRange.current = range.cloneRange();
            }
        }
    };

    document.addEventListener('selectionchange', handleSelectionChange);
    return () => document.removeEventListener('selectionchange', handleSelectionChange);
  }, []);

  // 2. Helper to restore selection logic
  const restoreSelection = () => {
      const selection = window.getSelection();
      if (savedSelectionRange.current && selection && editorRef.current) {
          editorRef.current.focus(); // First focus the div
          selection.removeAllRanges(); // Clear current selection (e.g. in input box)
          selection.addRange(savedSelectionRange.current); // Restore saved range
      } else if (editorRef.current) {
          // If no selection saved, just focus editor
          editorRef.current.focus();
      }
  };

  const handleCommandExecution = async (commandInput: string) => {
    if (!commandInput.trim()) return;
    setIsProcessing(true);

    // CRITICAL: Restore the selection first!
    restoreSelection();

    // Now get the text that is currently selected (after restoration)
    const selection = window.getSelection();
    const selectedText = selection ? selection.toString() : '';
    const hasSelection = selectedText.length > 0;
    const lowerCmd = commandInput.toLowerCase();

    // --- LOCAL DOM COMMANDS ---
    let handledLocally = false;

    // Helper to run execCommand and trigger update
    const runLocal = (cmd: string, arg?: string) => {
        document.execCommand(cmd, false, arg);
        if (editorRef.current) onContentChange(editorRef.current.innerHTML);
        handledLocally = true;
    };

    if (lowerCmd.match(/(size|boyut|punto)\s*(\d+)/)) {
        const match = lowerCmd.match(/(size|boyut|punto)\s*(\d+)/);
        if (match) {
            setFontSize(parseInt(match[2]));
            handledLocally = true;
        }
    }
    else if (['bold', 'kalın', 'koyu'].some(k => lowerCmd.includes(k))) runLocal('bold');
    else if (['italic', 'italik', 'eğik'].some(k => lowerCmd.includes(k))) runLocal('italic');
    else if (['underline', 'altı', 'çiz'].some(k => lowerCmd.includes(k))) runLocal('underline');
    else if (['h1', 'başlık 1'].some(k => lowerCmd.includes(k))) runLocal('formatBlock', '<h1>');
    else if (['h2', 'başlık 2'].some(k => lowerCmd.includes(k))) runLocal('formatBlock', '<h2>');
    else if (['h3', 'başlık 3'].some(k => lowerCmd.includes(k))) runLocal('formatBlock', '<h3>');
    else if (['normal', 'paragraf'].some(k => lowerCmd.includes(k))) runLocal('formatBlock', '<p>');
    else if (['clear', 'temizle', 'sil'].some(k => lowerCmd.includes(k))) runLocal('removeFormat');

    // --- AI COMMANDS ---
    if (!handledLocally) {
        if (hasSelection && onSmartRefine) {
             // Pass the restored selection text and command to AI
             await onSmartRefine(selectedText, commandInput);
        } else {
             // Fallback if nothing selected
             alert(t.selectTextWarning);
        }
    }

    setIsProcessing(false);
  };

  return (
    <main className="flex-1 bg-slate-100 dark:bg-[#0B1019] overflow-y-auto relative p-4 md:p-8">
      <div className="w-full max-w-[1000px] mx-auto bg-white dark:bg-paper-dark min-h-full shadow-lg border border-slate-200 dark:border-border-dark p-8 md:p-12 lg:p-16 relative flex flex-col">
        
        <div className="absolute top-0 left-0 right-0 h-1 bg-primary"></div>
        
        <div className="absolute top-6 right-8 text-[10px] font-mono text-slate-400 dark:text-slate-600 border border-slate-100 dark:border-slate-700 px-2 py-1 rounded uppercase tracking-widest hidden sm:flex items-center gap-2">
          <span className="size-1.5 bg-green-500 rounded-full animate-pulse"></span>
          {t.editableMode}
        </div>

        <EditorToolbar 
            t={t}
            fontFamily={fontFamily} 
            setFontFamily={setFontFamily}
            fontSize={fontSize}
            onUndo={onUndo}
            onRedo={onRedo}
            canUndo={canUndo}
            canRedo={canRedo}
            onCommandSubmit={handleCommandExecution}
            isProcessing={isProcessing}
        />

        <div className="mb-8 md:mb-12 text-center border-b border-slate-100 dark:border-white/5 pb-8">
          <h1 className="text-xl md:text-3xl font-bold text-slate-900 dark:text-white mb-4 font-display leading-tight">{documentTitle}</h1>
          <div className="text-xs text-text-muted flex flex-wrap justify-center gap-4 md:gap-6">
            <span><strong className="text-slate-700 dark:text-slate-300">{t.wordCount}:</strong> {wordCount}</span>
            <span><strong className="text-slate-700 dark:text-slate-300">{t.lastRevised}:</strong> {lastRevised}</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 font-mono text-[10px]">{version}</span>
          </div>
        </div>

        <div
          id="document-editor-content"
          ref={editorRef}
          className={`flex-1 prose prose-sm md:prose-base prose-slate dark:prose-invert max-w-none leading-[1.8] outline-none rounded transition-all break-words ${fontFamily === 'serif' ? 'font-serif' : 'font-sans'}`}
          contentEditable={true}
          suppressContentEditableWarning={true}
          onBlur={(e) => onContentChange(e.currentTarget.innerHTML)}
          dangerouslySetInnerHTML={{ __html: documentContent }}
          style={{ 
             overflowWrap: 'break-word', 
             wordBreak: 'break-word',
             fontSize: `${fontSize}px` 
          }}
        />
      </div>
    </main>
  );
};