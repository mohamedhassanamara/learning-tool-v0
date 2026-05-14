/**
 * Sanitizes LLM responses by removing markdown code fences and trimming whitespace.
 * This ensures that the response can be safely passed to JSON.parse().
 */
export function sanitizeLLMJSON(rawText: string): string {
  let cleanText = rawText.trim();
  
  // Remove starting ```json or ```
  cleanText = cleanText.replace(/^```(json)?\n?/i, '');
  
  // Remove trailing ```
  cleanText = cleanText.replace(/\n?```$/i, '');
  
  return cleanText.trim();
}
