/**
 * Sanitizes LLM responses by removing markdown code fences and trimming whitespace.
 */
export function sanitizeLLMJSON(rawText: string): string {
  let cleanText = rawText.trim();
  
  // Remove starting ```json or ```
  cleanText = cleanText.replace(/^```(json)?\n?/i, '');
  
  // Remove trailing ```
  cleanText = cleanText.replace(/\n?```$/i, '');
  
  return cleanText.trim();
}

/**
 * A robust JSON parser that attempts to fix common LLM formatting errors,
 * such as unescaped backslashes in LaTeX math.
 */
export function robustJSONParse(rawText: string): any {
  const sanitized = sanitizeLLMJSON(rawText);
  
  try {
    return JSON.parse(sanitized);
  } catch (initialError) {
    console.warn("Standard JSON.parse failed, attempting recovery...", initialError);
    
    try {
      // Recovery Attempt 1: Fix unescaped backslashes.
      // We look for backslashes that are NOT followed by a valid JSON escape character (", \, /, b, f, n, r, t, u)
      // and double them. This is crucial for LaTeX math like \frac or \mathbf.
      const fixedBackslashes = sanitized.replace(/\\(?!"|\\|\/|b|f|n|r|t|u[0-9a-fA-F]{4})/g, '\\\\');
      return JSON.parse(fixedBackslashes);
    } catch (recoveryError) {
      console.error("Robust recovery failed:", recoveryError);
      
      // If recovery fails, we try one last ditch effort: just stripping all non-JSON artifacts
      // and finding the first { or [ and last } or ]
      try {
        const startBrace = sanitized.indexOf('{');
        const startBracket = sanitized.indexOf('[');
        const start = (startBrace !== -1 && (startBracket === -1 || startBrace < startBracket)) ? startBrace : startBracket;
        
        const endBrace = sanitized.lastIndexOf('}');
        const endBracket = sanitized.lastIndexOf(']');
        const end = (endBrace !== -1 && (endBracket === -1 || endBrace > endBracket)) ? endBrace : endBracket;
        
        if (start !== -1 && end !== -1 && end > start) {
          const extracted = sanitized.substring(start, end + 1);
          return JSON.parse(extracted.replace(/\\(?!"|\\|\/|b|f|n|r|t|u[0-9a-fA-F]{4})/g, '\\\\'));
        }
      } catch (finalError) {
        console.error("Final extraction attempt failed.");
      }
      
      throw initialError;
    }
  }
}
