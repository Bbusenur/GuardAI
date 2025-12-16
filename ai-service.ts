import { GoogleGenAI, Type } from "@google/genai";
import { Revision, RevisionCategory, RiskAssessmentReport } from "./types";

// Initialize the client
// API Key is provided at build time via Vite `define` (see vite.config.ts).
// NOTE: This is a client-side app; the key will be visible in the bundled JS. Do not use a privileged key in production.
const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
if (!apiKey) {
  throw new Error(
    "Missing Gemini API key. Create a .env.local file with GEMINI_API_KEY=... (see env.example)."
  );
}
const ai = new GoogleGenAI({ apiKey });

// Use the recommended flash model for better efficiency and quota management
const MODEL_NAME = "gemini-2.5-flash";

// --- POLYGLOT SYSTEM INSTRUCTIONS ---

const LANGUAGE_SYSTEM_INSTRUCTION = `
You are an expert Academic Language Normalization Agent capable of processing both English and Turkish text.

### CRITICAL: LANGUAGE DETECTION PROTOCOL
1. **Analyze the input text** to detect its language.
2. **IF TURKISH DETECTED:**
   - Act as a **Turkish Academic Editor**.
   - Apply TDK (Turkish Language Association) rules and academic Turkish norms.
   - **Output Language:** The 'rationale' and 'title' fields MUST be in **Turkish**.
   - **Action:** Correct grammar, suffixes, and tone in Turkish. Do NOT translate to English.
3. **IF ENGLISH DETECTED:**
   - Act as an **English Academic Editor**.
   - **Output Language:** The 'rationale' and 'title' fields MUST be in **English**.
   - **Action:** Correct grammar and tone in English.

### TASK
- Correct grammar, punctuation, and academic register.
- Normalize tone to be formal and academic.
- Improve clarity ONLY where meaning is unchanged.

### STRICT RULES
- Do NOT strengthen claims.
- Do NOT add emphasis.
- Do NOT rewrite entire paragraphs; only target specific issues.
- Return a JSON array of revisions.
`;

const STATISTICAL_SYSTEM_INSTRUCTION = `
You are a Statistical and APA Compliance Agent capable of processing both English and Turkish text.

### CRITICAL: LANGUAGE DETECTION PROTOCOL
1. Detect the language of the input text.
2. **IF TURKISH:**
   - Provide 'rationale' and 'title' in **Turkish**.
   - Use Turkish conventions for decimal separators if contextually appropriate (though APA favors dots, warn if inconsistency exists).
3. **IF ENGLISH:**
   - Provide 'rationale' and 'title' in **English**.

### TASK
- Correct formatting of p-values, confidence intervals, tables, and figures.
- Enforce APA 7 reporting standards.
- Allowed: p = 0.000 -> p < .001.
- Flag missing effect sizes.

### STRICT RULES
- Do NOT recalculate statistics.
- Do NOT interpret results.
- Return a JSON array of revisions.
`;

const CITATION_SYSTEM_INSTRUCTION = `
You are a Citation Alignment Agent.

### CRITICAL: LANGUAGE DETECTION PROTOCOL
1. Detect the language of the input text.
2. **IF TURKISH:**
   - Provide 'rationale' and 'title' in **Turkish** (e.g., "Alıntı Eksik", "Kaynak Eşleşmiyor").
3. **IF ENGLISH:**
   - Provide 'rationale' and 'title' in **English**.

### TASK
- Verify claim–citation alignment.
- Detect missing, misplaced, or inconsistent references.
- Use ONLY references already present in the document.
- Return a JSON array of revisions.
`;

const RISK_SYSTEM_INSTRUCTION = `
You are a Pre-Submission Risk Assessment Agent.

### CRITICAL: LANGUAGE DETECTION PROTOCOL
1. Detect the language of the input text.
2. **IF TURKISH:**
   - Provide the report (critical_issues, reviewer_style_notes) entirely in **Turkish**.
   - Assess against Turkish academic journal standards if applicable, or general international standards.
3. **IF ENGLISH:**
   - Provide the report in **English**.

### TASK
- Evaluate the manuscript for common desk rejection risks:
  - Scope mismatch
  - Abstract–Results inconsistency
  - Overclaiming
  - Ethics/Data omissions

### OUTPUT FORMAT
- JSON Object (not array).
`;

const REFERENCE_DISCOVERY_INSTRUCTION = `
You are a Citation Insertion & Bibliography Agent.

### CRITICAL: LANGUAGE DETECTION PROTOCOL
1. Detect the language of the input text.
2. **IF TURKISH:**
   - Identify claims requiring citations.
   - Use Google Search to find a verifiable academic source.
   - **Task 1 (Proposed):** Rewrite the sentence to **include the in-text citation** (Yazar, Yıl).
   - **Task 2 (Full Reference):** Generate the **full APA reference entry** for that source.
   - Output 'RATIONALE', 'TITLE' in **Turkish**.
3. **IF ENGLISH:**
   - Identify claims requiring citations.
   - Use Google Search to find a verifiable source.
   - **Task 1 (Proposed):** Rewrite sentence to **include the in-text citation** (Author, Year).
   - **Task 2 (Full Reference):** Generate the **full APA reference entry**.
   - Output 'RATIONALE', 'TITLE' in **English**.

### RULES
- **ORIGINAL:** The exact sentence needing a citation.
- **PROPOSED:** The sentence WITH the in-text citation added.
- **FULL_REFERENCE:** The complete APA 7 bibliography entry string (e.g., "Author, A. (2020). Title. Journal...").
- **RATIONALE:** Explain why this source is relevant.

### OUTPUT FORMAT
Block format:
|||ITEM|||
TITLE: Citation Insertion
ORIGINAL: ...
PROPOSED: ...
FULL_REFERENCE: ...
RATIONALE: ...
|||END|||
`;

const SMART_REFINE_INSTRUCTION = `
You are an advanced academic editor assistant.

### CRITICAL: LANGUAGE DETECTION PROTOCOL
1. Analyze the **Target Text** to determine its language.
2. Analyze the **Command** (which may be in English or Turkish).
3. **EXECUTION:** Apply the command to the Target Text.
   - The **Proposed Text** MUST be in the **same language as the Target Text**.
   - If Target Text is Turkish, the Output must be Turkish (even if command is "Make shorter").
   - The **Rationale** should be in the language of the **Command** (to converse with user) OR the Target Text. Preference: Target Text Language.

### TASK
- Rewrite text based on user command (e.g., "Make shorter", "Formalize", "fix grammar").
- If command is substitution ("change X to Y"), perform it strictly.

### OUTPUT FORMAT
- JSON Object: { "proposedText": "...", "rationale": "..." }
`;

const BIBLIOGRAPHY_GENERATION_SYSTEM_INSTRUCTION = `
You are an academic formatting assistant specializing in APA 7 style.

### CRITICAL: LANGUAGE DETECTION PROTOCOL
1. Detect the language of the input text.
2. If Turkish, format the list according to APA 7 but use Turkish conventions (e.g., "ve" instead of "&" for authors if appropriate for local journals, though APA 7 strict usually requires "&". Follow standard APA 7 structure regardless).

### TASK
- Scan the provided text for in-text citations (e.g., (Author, Year)).
- Generate a "References" list containing full citations for ONLY the sources found in the text.
- Format the entire list according to APA 7 guidelines.
- Ensure entries are alphabetized by the first author's last name.

### STRICT RULES
- Do NOT invent any details for the citations. If a citation is incomplete, omit it or flag it.
- Do NOT include any sources that are not explicitly cited.
- Return **HTML TAGS** representing the list.
- Wrap individual references in <p class="reference-item" style="padding-left: 2rem; text-indent: -2rem; margin-bottom: 1rem;"> tags.
- Wrap the whole list in a <div class="references-list"> container.

### OUTPUT FORMAT
- Return a single HTML string containing the <div> and <p> tags.
`;

// Schema for structured JSON output
const REVISION_SCHEMA = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      originalText: { type: Type.STRING },
      proposedText: { type: Type.STRING },
      rationale: { type: Type.STRING },
    },
    required: ["title", "originalText", "proposedText", "rationale"],
  },
};

const RISK_REPORT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    readiness_level: { type: Type.STRING, enum: ["Low", "Medium", "High"] },
    desk_rejection_risk: { type: Type.STRING, enum: ["Low", "Moderate", "High"] },
    critical_issues: { type: Type.ARRAY, items: { type: Type.STRING } },
    reviewer_style_notes: { type: Type.STRING },
  },
  required: ["readiness_level", "desk_rejection_risk", "critical_issues", "reviewer_style_notes"],
};

/**
 * Optimized text cleaner to reduce token usage.
 * Removes HTML tags, attributes, and excessive whitespace.
 */
function cleanContentForAI(html: string): string {
  if (!html) return "";

  // 1. Remove script and style tags and their content
  let text = html.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gim, "");
  text = text.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gim, "");

  // 2. Remove all HTML tags but keep the content
  text = text.replace(/<[^>]+>/g, " ");

  // 3. Decode common entities to save tokens
  text = text.replace(/&nbsp;/g, " ");
  text = text.replace(/&amp;/g, "&");
  text = text.replace(/&lt;/g, "<");
  text = text.replace(/&gt;/g, ">");

  // 4. Collapse multiple spaces/newlines into single space
  text = text.replace(/\s+/g, " ").trim();

  // 5. Truncate if excessively long
  if (text.length > 12000) {
    console.warn("Document too long, truncating for AI analysis to prevent quota limits.");
    text = text.substring(0, 12000);
  }

  return text;
}

/**
 * Helper function to call Gemini API with exponential backoff for 429 errors.
 * Increased retries and delay to handle strict quotas better.
 */
async function generateContentWithRetry(params: any, retries = 5): Promise<any> {
  for (let i = 0; i < retries; i++) {
    try {
      return await ai.models.generateContent(params);
    } catch (error: any) {
      const status = error?.status || error?.error?.status;
      const code = error?.code || error?.error?.code;
      const message = error?.message || error?.error?.message || '';

      const isQuotaError =
        status === 'RESOURCE_EXHAUSTED' ||
        code === 429 ||
        message.includes('429') ||
        message.includes('quota');

      const isServerError = code === 503 || message.includes('503');

      // If it's the last attempt, don't wait, just throw
      if ((isQuotaError || isServerError) && i < retries - 1) {
        // Exponential backoff: 5s, 10s, 20s, 40s
        const waitTime = 5000 * Math.pow(2, i);
        console.warn(`API attempt ${i + 1} failed with ${status || code}. Retrying in ${waitTime}ms...`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
        continue;
      }

      if (isQuotaError) {
        console.error("API quota exhausted. To fix this, please update GEMINI_API_KEY in your .env.local file or check your billing/quota limits.");
      }
      throw error;
    }
  }
}

// Generic function to run an agent
async function runAgent(
  text: string,
  instruction: string,
  category: RevisionCategory,
  icon: string
): Promise<Revision[]> {
  try {
    // Aggressively clean text to save tokens
    const cleanText = cleanContentForAI(text);

    const response = await generateContentWithRetry({
      model: MODEL_NAME,
      config: {
        systemInstruction: instruction,
        responseMimeType: "application/json",
        responseSchema: REVISION_SCHEMA,
        temperature: 0.1,
      },
      contents: [
        {
          role: "user",
          parts: [{ text: `Review the following academic text (Detect Language Automatically):\n\n${cleanText}` }]
        }
      ],
    });

    const output = JSON.parse(response.text || "[]");

    return output.map((item: any, index: number) => ({
      id: `ai-${category.split(' ')[0]}-${Date.now()}-${index}`,
      category: category,
      title: item.title,
      icon: icon,
      originalText: item.originalText,
      proposedText: item.proposedText,
      rationale: item.rationale,
    }));

  } catch (error) {
    console.error(`${category} Agent failed:`, error);
    // Rethrow to allow UI to handle quota errors
    throw error;
  }
}

export async function runLanguageAnalysis(documentText: string, language: 'en' | 'tr' = 'en'): Promise<Revision[]> {
  return runAgent(
    documentText,
    LANGUAGE_SYSTEM_INSTRUCTION,
    RevisionCategory.LANGUAGE_NORMALIZATION,
    'smart_toy'
  );
}

export async function runStatisticalAnalysis(documentText: string, language: 'en' | 'tr' = 'en'): Promise<Revision[]> {
  return runAgent(
    documentText,
    STATISTICAL_SYSTEM_INSTRUCTION,
    RevisionCategory.STATISTICAL_FORMATTING,
    'query_stats'
  );
}

export async function runCitationAnalysis(documentText: string, language: 'en' | 'tr' = 'en'): Promise<Revision[]> {
  return runAgent(
    documentText,
    CITATION_SYSTEM_INSTRUCTION,
    RevisionCategory.CITATION_ALIGNMENT,
    'format_quote'
  );
}

export async function runRiskAssessment(documentText: string, language: 'en' | 'tr' = 'en'): Promise<RiskAssessmentReport | null> {
  try {
    const cleanText = cleanContentForAI(documentText);

    const response = await generateContentWithRetry({
      model: MODEL_NAME,
      config: {
        systemInstruction: RISK_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: RISK_REPORT_SCHEMA,
        temperature: 0.2,
      },
      contents: [
        {
          role: "user",
          parts: [{ text: `Assess the following manuscript for submission risks (Detect Language Automatically):\n\n${cleanText}` }]
        }
      ],
    });

    const output = JSON.parse(response.text || "{}");

    return {
      readinessLevel: output.readiness_level,
      deskRejectionRisk: output.desk_rejection_risk,
      criticalIssues: output.critical_issues,
      reviewerStyleNotes: output.reviewer_style_notes,
    };

  } catch (error) {
    console.error("Risk Assessment Agent failed:", error);
    // Rethrow to allow UI to handle quota errors
    throw error;
  }
}

export async function runReferenceDiscovery(documentText: string, language: 'en' | 'tr' = 'en'): Promise<Revision[]> {
  try {
    const cleanText = cleanContentForAI(documentText);

    const response = await generateContentWithRetry({
      model: MODEL_NAME,
      config: {
        systemInstruction: REFERENCE_DISCOVERY_INSTRUCTION,
        tools: [{ googleSearch: {} }],
        // responseMimeType and responseSchema are NOT allowed with googleSearch
      },
      contents: [
        {
          role: "user",
          parts: [{ text: `Identify claims and find references for (Detect Language Automatically):\n\n${cleanText}` }]
        }
      ],
    });

    const text = response.text || "";

    // Parse the custom block format
    const revisions: Revision[] = [];
    const itemRegex = /\|\|\|ITEM\|\|\|([\s\S]*?)\|\|\|END\|\|\|/g;
    let match;

    let index = 0;
    while ((match = itemRegex.exec(text)) !== null) {
      const content = match[1];
      const titleMatch = content.match(/TITLE:\s*(.*)/);
      const originalMatch = content.match(/ORIGINAL:\s*(.*)/);
      const proposedMatch = content.match(/PROPOSED:\s*(.*)/);
      const fullReferenceMatch = content.match(/FULL_REFERENCE:\s*(.*)/);
      const rationaleMatch = content.match(/RATIONALE:\s*(.*)/);

      if (originalMatch && proposedMatch && rationaleMatch) {
        revisions.push({
          id: `ai-discovery-${Date.now()}-${index}`,
          category: RevisionCategory.REFERENCE_DISCOVERY,
          title: titleMatch ? titleMatch[1].trim() : "Citation Insertion",
          icon: 'menu_book', // Icon for reference discovery
          originalText: originalMatch[1].trim(),
          proposedText: proposedMatch[1].trim(),
          rationale: rationaleMatch[1].trim(),
          fullReference: fullReferenceMatch ? fullReferenceMatch[1].trim() : undefined
        });
        index++;
      }
    }

    return revisions;

  } catch (error) {
    console.error("Reference Discovery Agent failed:", error);
    // Rethrow to allow UI to handle quota errors
    throw error;
  }
}

export async function runBibliographyGeneration(documentText: string, language: 'en' | 'tr' = 'en'): Promise<string> {
  try {
    const cleanText = cleanContentForAI(documentText);

    const response = await generateContentWithRetry({
      model: MODEL_NAME,
      config: {
        systemInstruction: BIBLIOGRAPHY_GENERATION_SYSTEM_INSTRUCTION,
        temperature: 0.0,
      },
      contents: [
        {
          role: "user",
          parts: [{ text: `Generate the reference list for the following text:\n\n${cleanText}` }]
        }
      ],
    });

    return response.text || "";

  } catch (error) {
    console.error("Bibliography Generation Agent failed:", error);
    throw error;
  }
}

export async function runSmartRefine(text: string, command: string, language: 'en' | 'tr' = 'en'): Promise<Revision> {
  try {
    const response = await generateContentWithRetry({
      model: MODEL_NAME,
      config: {
        systemInstruction: SMART_REFINE_INSTRUCTION,
        responseMimeType: "application/json",
        temperature: 0.3,
      },
      contents: [
        {
          role: "user",
          parts: [{ text: `Command: "${command}". Text to rewrite: "${text}"` }]
        }
      ],
    });

    const output = JSON.parse(response.text || "{}");

    return {
      id: `ai-refine-${Date.now()}`,
      category: RevisionCategory.LANGUAGE_NORMALIZATION,
      title: `AI Edit: ${command}`,
      icon: 'auto_fix',
      originalText: text,
      proposedText: output.proposedText,
      rationale: output.rationale || "AI-assisted refinement.",
    };

  } catch (error) {
    console.error("Smart Refine Agent failed:", error);
    throw error;
  }
}