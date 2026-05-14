/**
 * Sanitizes LLM responses by removing markdown code fences and trimming whitespace.
 */
export function sanitizeLLMJSON(rawText: string): string {
  let cleanText = rawText.trim();
  
  // Remove starting ```json or ```
  cleanText = cleanText.replace(/^```(json)?\n?/i, '');
  
  // Remove trailing ```
  cleanText = cleanText.replace(/\n?```$/i, '');
  
  // Extract content between first { or [ and last } or ]
  const startBrace = cleanText.indexOf('{');
  const startBracket = cleanText.indexOf('[');
  const start = (startBrace !== -1 && (startBracket === -1 || startBrace < startBracket)) ? startBrace : startBracket;
  
  const endBrace = cleanText.lastIndexOf('}');
  const endBracket = cleanText.lastIndexOf(']');
  const end = (endBrace !== -1 && (endBracket === -1 || endBrace > endBracket)) ? endBrace : endBracket;
  
  if (start !== -1 && end !== -1 && end > start) {
    cleanText = cleanText.substring(start, end + 1);
  }
  
  return cleanText.trim();
}

/**
 * Robustly extracts a code block from LLM output.
 * If triple backticks exist, it takes the content of the first block.
 * Otherwise, it attempts to clean common conversational filler.
 */
export function extractCodeBlock(rawText: string): string {
  const trimmed = rawText.trim();
  
  // Pattern to match ```lang ... ``` blocks
  const codeBlockRegex = /```(?:[a-zA-Z]*)\n?([\s\S]*?)\n?```/g;
  const match = codeBlockRegex.exec(trimmed);
  
  if (match && match[1]) {
    return match[1].trim();
  }
  
  // If no code blocks found, try to strip any remaining backticks and return the whole thing
  // but only if it doesn't look like it's just a conversation.
  // Many LLMs start with "Certainly! ..." if they don't follow the "ONLY" instruction.
  
  let clean = trimmed;
  
  // Remove common conversational prefixes
  const prefixes = [
    /^Here is the (?:.*) code:?\s*/i,
    /^Certainly! (?:.*):?\s*/i,
    /^Sure! (?:.*):?\s*/i,
    /^Below is the (?:.*):?\s*/i
  ];
  
  for (const prefix of prefixes) {
    clean = clean.replace(prefix, '');
  }
  
  // Remove any stray markdown fences
  clean = clean.replace(/```[a-z]*\n?/gi, '').replace(/```/g, '');
  
  return clean.trim();
}

/**
 * A robust JSON parser that attempts to fix common LLM formatting errors,
 * such as unescaped backslashes in LaTeX math, literal newlines, and trailing commas.
 */
export function robustJSONParse(rawText: string): unknown {
  const sanitized = sanitizeLLMJSON(rawText);
  
  // Stage 1: Standard Parse
  try {
    return JSON.parse(sanitized);
  } catch (e1) {
    console.warn("Standard JSON.parse failed, moving to Stage 2 recovery...");
    
    // Stage 2: Handle unescaped backslashes and literal newlines in strings
    try {
      let stage2 = sanitized;
      
      // Fix unescaped backslashes: 
      // Replace any \ that isn't followed by a valid JSON escape character with \\
      stage2 = stage2.replace(/\\(?!"|\\|\/|b|f|n|r|t|u[0-9a-fA-F]{4})/g, '\\\\');
      
      // Fix literal newlines:
      // This is tricky. We only want to replace newlines that are INSIDE quotes.
      // But a simple approach is to replace ALL literal newlines that aren't part of JSON structure.
      // However, LLMs usually output pretty-printed JSON.
      // Let's try to just fix literal newlines in values by looking for strings spanning multiple lines.
      // For now, let's use a simpler heuristic: if it fails, try stripping newlines entirely from values (risky).
      
      return JSON.parse(stage2);
    } catch (e2) {
      console.warn("Stage 2 recovery failed, moving to Stage 3 (Nuclear)...");
      
      // Stage 3: Aggressive cleaning
      try {
        let stage3 = sanitized;
        
        // 1. Replace literal newlines with \n ONLY if they are inside what looks like a string
        // We do this by iterating through the string and tracking if we are inside quotes.
        let inString = false;
        let escaped = false;
        let result = "";
        for (let i = 0; i < stage3.length; i++) {
          const char = stage3[i];
          if (char === '"' && !escaped) {
            inString = !inString;
          }
          if (inString && char === '\n') {
            result += "\\n";
          } else if (inString && char === '\r') {
            result += "\\r";
          } else if (inString && char === '\t') {
            result += "\\t";
          } else {
            result += char;
          }
          escaped = (char === '\\' && !escaped);
        }
        stage3 = result;
        
        // 2. Fix backslashes again on the cleaned string
        stage3 = stage3.replace(/\\(?!"|\\|\/|b|f|n|r|t|u[0-9a-fA-F]{4})/g, '\\\\');
        
        // 3. Strip trailing commas
        stage3 = stage3.replace(/,(\s*[\]}])/g, '$1');
        
        return JSON.parse(stage3);
      } catch (e3) {
        console.error("Stage 3 (Nuclear) recovery failed.");
        throw e1; // Throw original error for better debugging
      }
    }
  }
}
