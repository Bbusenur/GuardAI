import React, { useState, useRef, useEffect } from 'react';
import { Header } from './components/Header';
import { DocumentSidebar } from './components/DocumentSidebar';
import { DocumentViewer } from './components/DocumentViewer';
import { AnalysisSidebar } from './components/AnalysisSidebar';
import { runLanguageAnalysis, runStatisticalAnalysis, runCitationAnalysis, runRiskAssessment, runReferenceDiscovery, runBibliographyGeneration, runSmartRefine } from './ai-service';
import { Document, DocumentOutlineSection, Revision, StructuralFix, RiskAssessmentReport, DocumentStatus } from './types';
import { TRANSLATIONS, Language } from './translations';
import mammoth from 'mammoth';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';

// Configure the PDF.js worker
GlobalWorkerOptions.workerSrc = 'https://esm.sh/pdfjs-dist@4.4.175/build/pdf.worker.mjs';

// Simple Toast Notification Component
const Toast = ({ message, onClose }: { message: string; onClose: () => void }) => (
  <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] bg-slate-900 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 animate-in slide-in-from-bottom-5 fade-in duration-300">
    <span className="material-symbols-outlined text-green-400">check_circle</span>
    <span className="text-sm font-medium">{message}</span>
    <button onClick={onClose} className="text-slate-400 hover:text-white ml-2">
      <span className="material-symbols-outlined text-sm">close</span>
    </button>
  </div>
);

// Helper function to generate URL-friendly slugs from text
const slugify = (text: string) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')       // Replace spaces with -
    .replace(/[^\w\-]+/g, '')   // Remove all non-word chars
    .replace(/\-\-+/g, '-')     // Replace multiple - with single -
    .substring(0, 50);          // Truncate to 50 chars
};

/**
 * Creates a flexible Regex that matches the input text even if it is interrupted 
 * by HTML tags (<[^>]+>), non-breaking spaces (&nbsp;), or multiple whitespaces.
 * This solves the "Original text not found" error when AI text doesn't exactly match Editor HTML.
 */
const createFlexibleRegex = (text: string) => {
  if (!text) return null;
  
  // 1. Split text into words (tokens) by whitespace
  const parts = text.trim().split(/\s+/);
  if (parts.length === 0) return null;

  // 2. Escape special Regex characters in each word (e.g. ?, ., *, +)
  const escapedParts = parts.map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  
  // 3. Define a separator pattern that matches:
  //    - Any whitespace (\s)
  //    - HTML entities like &nbsp;
  //    - Any HTML tags (<...>)
  //    - Occurring one or more times (+)
  const separator = '(?:\\s|&nbsp;|<[^>]+>)+';
  
  // 4. Join parts with the separator and create RegExp
  // 'm' flag for multiline matching
  return new RegExp(escapedParts.join(separator), 'm');
};

/**
 * Converts plain text into structured HTML by detecting headings based on common academic patterns.
 * @param text The raw text content from a file.
 * @returns An HTML string with <h3/> for detected headings and <p/> for paragraphs.
 */
const convertPlainTextToHtmlWithHeadings = (text: string): string => {
    if (!text) return '';

    const lines = text.split('\n');
    const htmlLines: string[] = [];

    for (const line of lines) {
        const trimmedLine = line.trim();
        if (trimmedLine === '') continue;

        const wordCount = trimmedLine.split(/\s+/).length;
        const charCount = trimmedLine.length;

        // --- IMPROVED HEADING DETECTION LOGIC ---

        // Rule 1: Common academic section titles (Case insensitive)
        const commonHeadingsRegex = /^(abstract|introduction|background|literature review|methods|methodology|results|discussion|conclusion|references|appendix|acknowledgements|table of contents)$/i;
        // Remove trailing dots/colons for check
        const cleanLine = trimmedLine.replace(/[:.]+$/, '');
        
        if (commonHeadingsRegex.test(cleanLine)) {
            htmlLines.push(`<h3>${trimmedLine}</h3>`);
            continue;
        }

        // Rule 2: Numbered sections (e.g., "1. Introduction", "2.1. Methods", "IV. Findings")
        // Allows for "1.", "1.1", "1.1.1", "IV."
        const numberedRegex = /^(\d+(\.\d+)*|I|II|III|IV|V|VI)\.?\s+/;
        if (numberedRegex.test(trimmedLine) && wordCount < 20) {
             htmlLines.push(`<h3>${trimmedLine}</h3>`);
             continue;
        }

        // Rule 3: Short, ALL CAPS lines (e.g. "METHODOLOGY")
        const isAllCaps = charCount > 3 && trimmedLine === trimmedLine.toUpperCase() && /[A-Z]/.test(trimmedLine);
        if (isAllCaps && wordCount < 10) {
             htmlLines.push(`<h3>${trimmedLine}</h3>`);
             continue;
        }

        // Rule 4: Short lines that do NOT end in common punctuation (., ,, ;) likely headings
        // This catches "The Study Area" or "Data Analysis"
        const endsWithPunctuation = /[.,;:]$/.test(trimmedLine);
        if (!endsWithPunctuation && wordCount < 8 && charCount > 3) {
            // Check if it starts with Capital
            if (/^[A-Z]/.test(trimmedLine)) {
                htmlLines.push(`<h3>${trimmedLine}</h3>`);
                continue;
            }
        }
        
        // Default: Treat as a paragraph
        htmlLines.push(`<p class="mb-4">${trimmedLine}</p>`);
    }

    return htmlLines.join('\n');
};


function App() {
  // Language State
  const [language, setLanguage] = useState<Language>('en');
  const t = TRANSLATIONS[language];

  // Theme State
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  // Font Family State (Global for document)
  const [fontFamily, setFontFamily] = useState<'serif' | 'sans'>('serif');
  
  // Font Size State
  const [fontSize, setFontSize] = useState<number>(18);

  // Apply Theme Effect
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  // Initial Data Setup - Start Clean
  const initialDocId = 'doc-default';
  const initialTitle = language === 'tr' ? 'Yeni Belge' : 'Untitled Document';
  
  // State for Documents List
  const [documents, setDocuments] = useState<Document[]>([{
    id: initialDocId,
    title: initialTitle,
    status: DocumentStatus.NEEDS_REVIEW,
    editedAgo: 'Now',
    icon: 'edit_document',
  }]);

  // State for Document Content (Map ID -> HTML string)
  const [documentContents, setDocumentContents] = useState<Record<string, string>>({
    [initialDocId]: '<h3>Introduction</h3><p>Start typing or import a document to begin...</p>',
  });
  
  // History State for Undo/Redo: { [docId]: { past: string[], future: string[] } }
  const [history, setHistory] = useState<Record<string, { past: string[], future: string[] }>>({
    [initialDocId]: { past: [], future: [] },
  });

  const [activeDocument, setActiveDocument] = useState<Document>(documents[0]);
  const [activeOutlineSection, setActiveOutlineSection] = useState<DocumentOutlineSection>({ id: 'introduction', title: 'Introduction' });
  const [documentOutline, setDocumentOutline] = useState<DocumentOutlineSection[]>([]);
  
  // Initialize with empty arrays instead of mock data
  const [pendingRevisions, setPendingRevisions] = useState<Revision[]>([]);
  const [structuralFixes, setStructuralFixes] = useState<StructuralFix[]>([]);
  
  const [riskReport, setRiskReport] = useState<RiskAssessmentReport | null>(null);

  // Responsive sidebar state
  const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(false);
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(false);

  // AI Analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Notification State
  const [notification, setNotification] = useState<string | null>(null);

  // File Input Ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Effect to dynamically generate document outline and inject IDs if missing
  useEffect(() => {
    const activeContent = documentContents[activeDocument.id] || "";
    if (!activeContent) {
        setDocumentOutline([]);
        setActiveOutlineSection({ id: 'no-content', title: 'Empty Document' });
        return;
    }

    const parser = new DOMParser();
    const doc = parser.parseFromString(activeContent, "text/html");
    // Scan all headings
    const headings = doc.querySelectorAll('h1, h2, h3, h4, h5, h6');
    
    let contentModified = false;
    const newOutline: DocumentOutlineSection[] = [];
    const usedIds = new Set();

    headings.forEach((heading, index) => {
        let id = heading.id;
        // If no ID or ID is empty/auto-generated poorly, regenerate it
        if (!id || id.startsWith('slug-')) {
            let baseId = slugify(heading.textContent || 'section');
            if (!baseId) baseId = `section-${index}`;
            id = baseId;
            let counter = 1;
            while (usedIds.has(id)) {
                id = `${baseId}-${counter++}`;
            }
            heading.id = id;
            contentModified = true;
        }
        usedIds.add(id);
        newOutline.push({
            id: id,
            title: heading.textContent?.trim() || "Untitled Section"
        });
    });

    if (contentModified) {
       // Ideally we would update content here, but it triggers re-renders loops if not careful.
    }

    setDocumentOutline(newOutline);

    if (newOutline.length > 0) {
        // Only switch active section if the current one is gone
        const isCurrentSectionValid = newOutline.some(s => s.id === activeOutlineSection.id);
        if (!isCurrentSectionValid) {
            setActiveOutlineSection(newOutline[0]);
        }
    } else {
        setActiveOutlineSection({ id: 'no-outline', title: 'No Headings Found' });
    }
  }, [activeDocument.id, documentContents]);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleApiError = (error: any) => {
    console.error("API Error caught in App:", error);
    const msg = error?.message || JSON.stringify(error) || "";
    if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota')) {
      showNotification(t.toastQuotaExceeded);
    } else {
      showNotification("Analysis failed. Please try again.");
    }
  };

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'en' ? 'tr' : 'en');
  };

  // --- Document Management Handlers ---

  const handleAddDocument = () => {
    const newId = `doc-${Date.now()}`;
    const newDoc: Document = {
      id: newId,
      title: language === 'tr' ? 'Başlıksız Belge' : 'Untitled Document',
      status: DocumentStatus.NEEDS_REVIEW,
      editedAgo: language === 'tr' ? 'Şimdi' : 'Just now',
      icon: 'edit_document',
    };

    setDocuments(prev => [newDoc, ...prev]);
    setDocumentContents(prev => ({ ...prev, [newId]: '<h3>New Section</h3><p>Start typing or run analysis...</p>' }));
    setHistory(prev => ({ ...prev, [newId]: { past: [], future: [] } }));
    setActiveDocument(newDoc);
    showNotification(t.toastNewDoc);
  };

  const handleRenameDocument = (id: string, newTitle: string) => {
    setDocuments(prev => prev.map(d => d.id === id ? { ...d, title: newTitle } : d));
    // If we renamed the active document, update its local state too
    if (activeDocument.id === id) {
        setActiveDocument(prev => ({ ...prev, title: newTitle }));
    }
  };

  const handleDeleteDocument = (id: string) => {
    if (!window.confirm(t.confirmDelete)) {
      return;
    }

    const newDocuments = documents.filter(doc => doc.id !== id);
    const newContents = { ...documentContents };
    delete newContents[id];
    
    // Also delete history
    const newHistory = { ...history };
    delete newHistory[id];

    if (newDocuments.length === 0) {
      const newId = `doc-${Date.now()}`;
      const newDoc: Document = {
        id: newId,
        title: language === 'tr' ? 'Başlıksız Belge' : 'Untitled Document',
        status: DocumentStatus.NEEDS_REVIEW,
        editedAgo: language === 'tr' ? 'Şimdi' : 'Just now',
        icon: 'edit_document',
      };
      setDocuments([newDoc]);
      setDocumentContents({ [newId]: '<p>Start typing or run analysis...</p>' });
      setHistory({ [newId]: { past: [], future: [] } });
      setActiveDocument(newDoc);
    } else {
      setDocuments(newDocuments);
      setDocumentContents(newContents);
      setHistory(newHistory);
      if (activeDocument.id === id) {
        setActiveDocument(newDocuments[0]);
      }
    }

    showNotification(t.toastDeleted);
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const createNewDocument = (title: string, content: string) => {
      const newId = `doc-${Date.now()}`;
      const newDoc: Document = {
        id: newId,
        title: title,
        status: DocumentStatus.NEEDS_REVIEW,
        editedAgo: language === 'tr' ? 'Şimdi' : 'Just now',
        icon: 'upload_file',
      };
      setDocuments(prev => [newDoc, ...prev]);
      setDocumentContents(prev => ({ ...prev, [newId]: content }));
      setHistory(prev => ({ ...prev, [newId]: { past: [], future: [] } }));
      setActiveDocument(newDoc);
      showNotification(`${t.toastImported} ${title}`);
    };

    const reader = new FileReader();
    const fileExtension = file.name.split('.').pop()?.toLowerCase();

    if (fileExtension === 'docx') {
      reader.onload = (e) => {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        mammoth.convertToHtml({ arrayBuffer })
          .then(result => {
            createNewDocument(file.name, result.value);
          })
          .catch(err => {
            console.error("Error parsing .docx file", err);
            showNotification("Failed to import .docx file.");
          });
      };
      reader.readAsArrayBuffer(file);
    } else if (fileExtension === 'pdf') {
      reader.onload = async (e) => {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        try {
          const pdf = await getDocument({ data: arrayBuffer }).promise;
          let fullText = '';
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            // CRITICAL CHANGE: Join with newline to preserve paragraph structure for detection
            const pageText = textContent.items.map(item => 'str' in item ? item.str : '').join('\n');
            fullText += pageText + '\n\n';
          }
          const formattedContent = convertPlainTextToHtmlWithHeadings(fullText);
          createNewDocument(file.name, formattedContent);
        } catch (err) {
          console.error("Error parsing .pdf file", err);
          showNotification("Failed to import .pdf file.");
        }
      };
      reader.readAsArrayBuffer(file);
    } else { // Handle plain text files (.txt, .md, .html)
      reader.onload = (e) => {
        const content = e.target?.result as string;
        const formattedContent = convertPlainTextToHtmlWithHeadings(content);
        createNewDocument(file.name, formattedContent);
      };
      reader.readAsText(file);
    }
    event.target.value = '';
  };


  const handleContentChange = (newContent: string) => {
    // Only update if content actually changed to avoid duplicate history entries
    if (newContent !== documentContents[activeDocument.id]) {
      // 1. Push current content to PAST
      const currentDocHistory = history[activeDocument.id] || { past: [], future: [] };
      const newPast = [...currentDocHistory.past, documentContents[activeDocument.id]];
      
      // 2. Limit history size to 50 steps
      if (newPast.length > 50) newPast.shift();

      setHistory(prev => ({
        ...prev,
        [activeDocument.id]: {
          past: newPast,
          future: [] // Clear future on new edit
        }
      }));

      // 3. Update Content
      setDocumentContents(prev => ({
        ...prev,
        [activeDocument.id]: newContent
      }));
    }
  };

  const handleUndo = () => {
    const docId = activeDocument.id;
    const docHistory = history[docId];
    if (!docHistory || docHistory.past.length === 0) return;

    const previousContent = docHistory.past[docHistory.past.length - 1];
    const newPast = docHistory.past.slice(0, -1);
    
    // Push current to FUTURE
    const newFuture = [documentContents[docId], ...docHistory.future];

    setHistory(prev => ({
      ...prev,
      [docId]: {
        past: newPast,
        future: newFuture
      }
    }));

    setDocumentContents(prev => ({
      ...prev,
      [docId]: previousContent
    }));
  };

  const handleRedo = () => {
    const docId = activeDocument.id;
    const docHistory = history[docId];
    if (!docHistory || docHistory.future.length === 0) return;

    const nextContent = docHistory.future[0];
    const newFuture = docHistory.future.slice(1);
    
    // Push current to PAST
    const newPast = [...docHistory.past, documentContents[docId]];

    setHistory(prev => ({
      ...prev,
      [docId]: {
        past: newPast,
        future: newFuture
      }
    }));

    setDocumentContents(prev => ({
      ...prev,
      [docId]: nextContent
    }));
  };

  // --- Analysis Handlers ---

  const handleRevisionClick = (revision: Revision) => {
    const scrollId = `revision-target-${revision.id}`;
    let currentContent = documentContents[activeDocument.id];

    // Cleanup previous highlights if any
    const cleanupRegex = /<span id="[^"]+" class="scroll-target-highlight">(.*?)<\/span>/gs;
    currentContent = currentContent.replace(cleanupRegex, '$1');

    let matchFound = false;

    // Strategy 1: Exact Match (Fastest)
    if (currentContent.includes(revision.originalText)) {
         currentContent = currentContent.replace(
          revision.originalText,
          `<span id="${scrollId}" class="scroll-target-highlight">${revision.originalText}</span>`
        );
        matchFound = true;
    } else {
        // Strategy 2: Flexible Regex Match (Robust for HTML/whitespace)
        const regex = createFlexibleRegex(revision.originalText);
        if (regex && regex.test(currentContent)) {
            // Replace the matched text ($&) with wrapped version
            currentContent = currentContent.replace(
                regex,
                `<span id="${scrollId}" class="scroll-target-highlight">$&</span>`
            );
            matchFound = true;
        }
    }

    if (!matchFound) {
      showNotification(t.toastNotFound);
      return;
    }

    handleContentChange(currentContent);

    setTimeout(() => {
      const targetElement = document.getElementById(scrollId);
      if (targetElement) {
        targetElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => {
          setDocumentContents(prevContents => {
            const contentToClean = prevContents[activeDocument.id];
            // Clean up by removing the span wrapper but keeping content
            const cleanedContent = contentToClean.replace(
              new RegExp(`<span id="${scrollId}" class="scroll-target-highlight">([\\s\\S]*?)<\/span>`),
              '$1'
            );
            return {
              ...prevContents,
              [activeDocument.id]: cleanedContent,
            };
          });
        }, 2000);
      }
    }, 100);
  };

  const handleConfirmEdit = (revisionId: string) => {
    const revision = pendingRevisions.find(r => r.id === revisionId);
    if (!revision) return;

    let currentContent = documentContents[activeDocument.id];
    let updateSuccess = false;

    // Strategy 1: Exact Match (Best case)
    if (currentContent.includes(revision.originalText)) {
      currentContent = currentContent.replace(revision.originalText, revision.proposedText);
      updateSuccess = true;
    } else {
        // Strategy 2: Flexible Regex Match (HTML agnostic)
        const regex = createFlexibleRegex(revision.originalText);
        if (regex && regex.test(currentContent)) {
            currentContent = currentContent.replace(regex, revision.proposedText);
            updateSuccess = true;
        }
    }

    if (updateSuccess) {
      // If this revision has a full bibliography reference associated with it (Reference Discovery)
      if (revision.fullReference) {
         const bibliographySectionId = "guardai-bibliography-section";
         const refHtml = `<p class="reference-item" style="padding-left: 2rem; text-indent: -2rem; margin-bottom: 1rem;">${revision.fullReference}</p>`;
         
         const existingBibRegex = /<div id="guardai-bibliography-section"[\s\S]*?>([\s\S]*?)<\/div>/;
         
         if (existingBibRegex.test(currentContent)) {
             // Append to existing bibliography
             currentContent = currentContent.replace(existingBibRegex, (match, innerContent) => {
                 if (innerContent.includes(revision.fullReference || "")) return match;
                 return `<div id="${bibliographySectionId}" class="bibliography-container">${innerContent}${refHtml}</div>`;
             });
         } else {
             // Create new bibliography section
             const bibliographyHeader = `<h3 id="references">${language === 'tr' ? 'Kaynakça' : 'References'}</h3>`;
             const newBibliographySection = `<div id="${bibliographySectionId}" class="bibliography-container">${bibliographyHeader}${refHtml}</div>`;
             currentContent += `<hr class="my-8 border-slate-200 dark:border-slate-700"/>${newBibliographySection}`;
         }
         showNotification(language === 'tr' ? 'Atıf ve Kaynakça Eklendi' : 'Citation & Bib Entry Added');
      } else {
         showNotification(t.toastApplied);
      }

      handleContentChange(currentContent);
      setPendingRevisions(prev => prev.filter(rev => rev.id !== revisionId));
      
    } else {
      showNotification(t.toastNotFound);
    }
  };

  const handleDiscardEdit = (revisionId: string) => {
    setPendingRevisions(prev => prev.filter(rev => rev.id !== revisionId));
    showNotification(t.toastDiscarded);
  };

  const handleApplyFix = (fixTitle: string) => {
    setStructuralFixes(prev => prev.filter(f => f.title !== fixTitle));
    showNotification(`${t.toastFixApplied}: ${fixTitle}`);
  };

  const handleRunAnalysis = async (type: 'editorial' | 'compliance') => {
    setIsAnalyzing(true);
    try {
      const currentContent = documentContents[activeDocument.id] || "";
      let newRevisions: Revision[] = [];

      // PASS THE CURRENT LANGUAGE HERE
      if (type === 'editorial') {
        newRevisions = await runLanguageAnalysis(currentContent, language);
      } else if (type === 'compliance') {
        newRevisions = await runStatisticalAnalysis(currentContent, language);
      }

      if (newRevisions && newRevisions.length > 0) {
        setPendingRevisions(prev => [...prev, ...newRevisions]);
        showNotification(`${t.toastAnalysisComplete}: ${newRevisions.length}`);
        if (window.innerWidth < 1024) {
          setIsRightSidebarOpen(true);
        }
      } else {
        showNotification(t.toastNoSuggestions);
      }
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFindNewCitations = async () => {
    setIsAnalyzing(true);
    try {
        const currentContent = documentContents[activeDocument.id] || "";
        const newRevisions = await runReferenceDiscovery(currentContent, language);

        if (newRevisions.length > 0) {
            setPendingRevisions(prev => [...prev, ...newRevisions]);
            showNotification(`${t.toastAnalysisComplete}: ${newRevisions.length}`);
            if (window.innerWidth < 1024) {
              setIsRightSidebarOpen(true);
            }
        } else {
            showNotification(t.toastNoSuggestions);
        }
    } catch (error) {
        handleApiError(error);
    } finally {
        setIsAnalyzing(false);
    }
  };

  const handleCheckCitationAlignment = async () => {
     setIsAnalyzing(true);
    try {
        const currentContent = documentContents[activeDocument.id] || "";
        const newRevisions = await runCitationAnalysis(currentContent, language);

        if (newRevisions.length > 0) {
            setPendingRevisions(prev => [...prev, ...newRevisions]);
            showNotification(`${t.toastAnalysisComplete}: ${newRevisions.length}`);
            if (window.innerWidth < 1024) {
              setIsRightSidebarOpen(true);
            }
        } else {
            showNotification(t.toastNoSuggestions);
        }
    } catch (error) {
        handleApiError(error);
    } finally {
        setIsAnalyzing(false);
    }
  };

  const handleGenerateBibliography = async () => {
    setIsAnalyzing(true);
    try {
      let currentContent = documentContents[activeDocument.id] || "";
      // PASS THE CURRENT LANGUAGE HERE
      const bibliographyHtml = await runBibliographyGeneration(currentContent, language);

      if (bibliographyHtml) {
        const bibliographySectionId = "guardai-bibliography-section";
        const bibliographyHeader = `<h3 id="references">${language === 'tr' ? 'Kaynakça' : 'References'}</h3>`;
        const newBibliographySection = `<div id="${bibliographySectionId}" class="bibliography-container">${bibliographyHeader}${bibliographyHtml}</div>`;

        const existingBibRegex = /<div id="guardai-bibliography-section"[\s\S]*?>[\s\S]*?<\/div>/;
        
        // Also check for older format without class or with different id if regex is strict, but keeping it simple for now based on current logic
        const looseRegex = /<div id="guardai-bibliography-section">[\s\S]*?<\/div>/;

        if (existingBibRegex.test(currentContent)) {
          currentContent = currentContent.replace(existingBibRegex, newBibliographySection);
        } else if (looseRegex.test(currentContent)) {
             currentContent = currentContent.replace(looseRegex, newBibliographySection);
        } else {
          currentContent += `<hr class="my-8 border-slate-200 dark:border-slate-700"/>${newBibliographySection}`;
        }

        handleContentChange(currentContent);
        showNotification(t.toastBibGenerated);
        if (window.innerWidth < 1024) setIsRightSidebarOpen(true);
      } else {
        showNotification(t.toastBibFailed);
      }
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSmartRefineAction = async (text: string, command: string) => {
     setIsAnalyzing(true);
     try {
        // PASS THE CURRENT LANGUAGE HERE
        const newRevision = await runSmartRefine(text, command, language);
        setPendingRevisions(prev => [newRevision, ...prev]);
        showNotification(`${t.toastAnalysisComplete}: ${command}`);
        if (window.innerWidth < 1024) {
          setIsRightSidebarOpen(true);
        }
     } catch (error) {
        handleApiError(error);
     } finally {
        setIsAnalyzing(false);
     }
  };

  const handleRunRiskAssessment = async () => {
    setIsAnalyzing(true);
    try {
      const currentContent = documentContents[activeDocument.id] || "";
      // PASS THE CURRENT LANGUAGE HERE
      const report = await runRiskAssessment(currentContent, language);
      if (report) {
        setRiskReport(report);
        showNotification("Risk assessment updated");
      }
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsAnalyzing(false);
    }
  }

  const handleSaveRequest = async (format: 'html' | 'txt') => {
    const content = documentContents[activeDocument.id];
    const title = activeDocument.title.replace(/\s+/g, '_');
    
    const downloadBlob = (blob: Blob, filename: string) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showNotification(t.toastSaved);
    };

    let blob;
    let filename;
    if (format === 'txt') {
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = content;
      const textContent = tempDiv.textContent || '';
      blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
      filename = `${title}.txt`;
    } else { // HTML
      const fullHtml = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${activeDocument.title}</title><style>body { font-family: sans-serif; line-height: 1.6; max-width: 800px; margin: 2rem auto; }</style></head><body>${content}</body></html>`;
      blob = new Blob([fullHtml], { type: 'text/html' });
      filename = `${title}.html`;
    }
    downloadBlob(blob, filename);
  };

  const handleExport = () => showNotification("Exporting PDF...");
  const handleOpenLibrary = () => setIsLeftSidebarOpen(true);

  return (
    <div className="flex flex-col h-screen font-display antialiased">
      {notification && <Toast message={notification} onClose={() => setNotification(null)} />}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        className="hidden"
        accept=".txt,.md,.html,.pdf,.docx"
      />
      <div className="bg-slate-800 text-slate-200 text-[10px] md:text-xs font-medium py-2 px-4 text-center tracking-wide flex items-center justify-center gap-2 border-b border-slate-700 shadow-sm z-30">
        <span className="material-symbols-outlined text-[14px] md:text-[16px]">gavel</span>
        <span className="truncate">{t.editorialReview}</span>
      </div>
      <Header
        t={t}
        currentLang={language}
        currentTheme={theme}
        onToggleLang={toggleLanguage}
        onToggleTheme={toggleTheme}
        onToggleLeftSidebar={() => setIsLeftSidebarOpen(!isLeftSidebarOpen)}
        onToggleRightSidebar={() => setIsRightSidebarOpen(!isRightSidebarOpen)}
        onSaveRequest={handleSaveRequest}
        onExport={handleExport}
        onAddDocument={handleAddDocument}
        onImport={triggerFileUpload}
        onOpenLibrary={handleOpenLibrary}
      />
      <div className="relative flex flex-1 overflow-hidden">
        {(isLeftSidebarOpen || isRightSidebarOpen) && (
          <div
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden transition-opacity"
            onClick={() => {
              setIsLeftSidebarOpen(false);
              setIsRightSidebarOpen(false);
            }}
          />
        )}
        <div className={`
          fixed inset-y-0 left-0 z-50 w-80 bg-slate-50 dark:bg-[#0f1520] border-r border-slate-200 dark:border-border-dark
          transform transition-transform duration-300 ease-in-out shadow-2xl lg:shadow-none
          lg:relative lg:translate-x-0 lg:z-0
          ${isLeftSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}>
          <DocumentSidebar
            t={t}
            documents={documents}
            activeDocument={activeDocument}
            setActiveDocument={(doc) => {
              setActiveDocument(doc);
              setIsLeftSidebarOpen(false);
              showNotification(`Switched to: ${doc.title}`);
            }}
            onDeleteDocument={handleDeleteDocument}
            onRenameDocument={handleRenameDocument}
            documentOutline={documentOutline}
            activeOutlineSection={activeOutlineSection}
            setActiveOutlineSection={(section) => {
              setActiveOutlineSection(section);
              setIsLeftSidebarOpen(false);
            }}
          />
        </div>
        <DocumentViewer
          t={t}
          documentContent={documentContents[activeDocument.id] || ""}
          documentTitle={activeDocument.title}
          wordCount={activeDocument.id === 'doc-1' ? 4521 : 0}
          lastRevised={activeDocument.editedAgo}
          version="v1.0"
          onContentChange={handleContentChange}
          fontFamily={fontFamily}
          setFontFamily={setFontFamily}
          fontSize={fontSize}
          setFontSize={setFontSize}
          onUndo={handleUndo}
          onRedo={handleRedo}
          canUndo={(history[activeDocument.id]?.past.length || 0) > 0}
          canRedo={(history[activeDocument.id]?.future.length || 0) > 0}
          onSmartRefine={handleSmartRefineAction}
        />
        <div className={`
          fixed inset-y-0 right-0 z-50 w-full sm:w-[400px] bg-white dark:bg-[#111722] border-l border-slate-200 dark:border-border-dark
          transform transition-transform duration-300 ease-in-out shadow-2xl lg:shadow-none
          lg:relative lg:translate-x-0 lg:z-0
          ${isRightSidebarOpen ? 'translate-x-0' : 'translate-x-full'}
        `}>
          <button
            onClick={() => setIsRightSidebarOpen(false)}
            className="absolute top-2 right-2 p-2 text-slate-500 lg:hidden z-50"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
          <AnalysisSidebar
            t={t}
            pendingRevisions={pendingRevisions}
            structuralFixes={structuralFixes}
            riskReport={riskReport}
            onConfirmEdit={handleConfirmEdit}
            onDiscardEdit={handleDiscardEdit}
            onApplyFix={handleApplyFix}
            onRunAnalysis={handleRunAnalysis}
            onFindNewCitations={handleFindNewCitations}
            onCheckCitationAlignment={handleCheckCitationAlignment}
            onGenerateBibliography={handleGenerateBibliography}
            onRunRiskAssessment={handleRunRiskAssessment}
            onShowNotification={showNotification}
            isAnalyzing={isAnalyzing}
            onRevisionClick={handleRevisionClick}
          />
        </div>
      </div>
    </div>
  );
}

export default App;