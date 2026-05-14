import { NextResponse } from 'next/server';
import { robustJSONParse } from '../utils';

const OLLAMA_URL = 'http://localhost:11434/api/chat';

interface OllamaBody {
  model: string;
  messages: { role: string; content: string }[];
  stream: boolean;
  options: {
    num_ctx: number;
    num_predict: number;
  };
  format?: 'json';
}

async function callLLM(systemPrompt: string, useJson: boolean = false) {
  const body: OllamaBody = {
    model: 'gemma4:31b-cloud',
    messages: [{ role: 'system', content: systemPrompt }],
    stream: false,
    options: {
      num_ctx: 4096,
      num_predict: 2048
    }
  };

  if (useJson) {
    body.format = 'json';
  }

  const response = await fetch(OLLAMA_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`LLM Call failed: ${response.statusText}`);
  }

  const data = await response.json();
  return data.message.content;
}

/**
 * Self-healing wrapper that retries LLM calls if JSON parsing fails.
 */
async function callLLMWithRetry<T>(systemPrompt: string, parser: (raw: string) => T, maxRetries = 3): Promise<T> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const rawResponse = await callLLM(systemPrompt, true);
      return parser(rawResponse);
    } catch (error) {
      console.warn(`Attempt ${i + 1} failed. Retrying...`, error);
      if (i === maxRetries - 1) throw new Error("Max retries reached. LLM failed to return valid JSON.");
    }
  }
  throw new Error("Impossible state reached in callLLMWithRetry");
}

export async function POST(req: Request) {
  try {
    const { singleLoop } = await req.json();
    const loop = singleLoop;
    const concept = loop.concept;
    const analogy = loop.football_analogy;
    const theoryFocus = loop.theory_focus || concept;
    const widgetRequirement = loop.widget_requirement || concept;
    const codeChallengeObjective = loop.code_challenge_objective || concept;
    const initialCodeSkeleton = loop.initial_code || "";

    // Call 1: The Tactical Briefing
    const briefingPrompt = `
      You are an Elite AI Engineering Tutor. Your task is to generate the 'Tactical Briefing' for a specific machine learning concept. You MUST structure your response strictly using the sequence of headers below. Use a highly detailed, professional Football (Soccer) analogy.

      REQUIRED STRUCTURE:
      ### 🏟️ Kickoff: Match Preview
      (A welcoming, engaging 2-sentence introduction setting the stage for what we will learn today and why it matters).

      ### 🧠 The Tactical Board: Theory & Mechanics
      (Deep, rigorous explanation of the core concept. Use LaTeX for all mathematical formulas: use $ for inline and $$ for display equations).

      ### ⚽ The Football Analogy
      (A grounded, professional football analogy mapping the theory to a pitch scenario).

      ### 💻 Playbook Implementation
      (Provide clean, well-commented Python/NumPy/PyTorch code snippets demonstrating exactly how this concept is implemented in practice. Explain the syntax line-by-line. This is an example, NOT an exercise, so provide the complete, working snippet).

      ### 🏭 Production Pitch: Real-World Use Cases
      (Detail 3 real-world, non-football industry applications of this concept. You MUST format this as a strict markdown table. You MUST include hard line breaks (\\n) after every single row. Do not output the table on a single line.
      Example format:
      | Industry | Application | Technical Impact |
      | :--- | :--- | :--- |
      | Healthcare | ... | ... |)

      ### ⏱️ Full-Time Whistle
      (A punchy, 1-sentence concluding thought to wrap up the briefing).

      TONE: Direct, authoritative, and insightful. Do not use robotic bullet points unless necessary. Output STRICTLY in Markdown.

      CONCEPT: ${concept}
      FOOTBALL ANALOGY: ${analogy}
      THEORY FOCUS: ${theoryFocus}
    `;

    // Call 2: The Knowledge Check
    const quizPrompt = `
      You are an Elite AI Engineering Tutor. Generate exactly THREE multiple-choice questions based on the tactical briefing just provided. You MUST output your response STRICTLY as a valid JSON array of 3 objects.

      CRITICAL JSON RULE FOR MATH:
      Because this is a JSON string, you MUST double-escape all LaTeX backslashes. For example, you must write \\\\\\\\frac{1}{2} instead of \\frac{1}{2}, and \\\\\\\\hat{y} instead of \\hat{y}. If you do not double-escape, the JSON parser will crash.

      QUESTION CRITERIA:
      - Question 1: Must test the deep mathematical theory or core mechanics.
      - Question 2: Must test the practical application (Football Analogy).
      - Question 3: Must test the Code Implementation syntax based on the Python snippets shown in the briefing.

      STRICT JSON SCHEMA:
      [
        {
          "question": "Use double-escaped LaTeX ($) for math here...",
          "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
          "correct_index": 1,
          "explanation": "Why this is correct..."
        }
      ]
      Do NOT wrap the array in markdown backticks.

      CONCEPT: ${concept}
    `;

    // Call 4: The Training Drill & Interview
    const drillPrompt = `
      You are a Senior Staff Software Engineer assigning a coding drill. Generate the setup instructions.

      CRITICAL RULES:
      1. INLINE CODE: Use markdown backticks to format all variable names inline (e.g., \`manager_threshold\`). 
      2. LATEX ESCAPING: For LaTeX math inside the JSON, you MUST double-escape the backslashes (e.g., \\\\mathbf{w} and \\\\cdot). If you do not double-escape, the math will break.

      You MUST output STRICTLY a naked JSON object matching this exact schema. Do NOT wrap the output in \`\`\`json fences. 
      {   
        "technical_briefing": "A Markdown explanation of the algorithmic task.",   
        "expected_outcome": "A SINGLE STRING containing bullet points describing exactly what the function should return. DO NOT output a JSON array here. Use \\n- to create bullets within the string." 
      }
      
      CODE CHALLENGE OBJECTIVE: ${codeChallengeObjective}
      CODE SKELETON: ${initialCodeSkeleton}
    `;

    const [briefing, quiz, drill] = await Promise.all([
      callLLM(briefingPrompt),
      callLLMWithRetry(quizPrompt, (raw) => {
        const parsed = robustJSONParse(raw) as any;
        if (Array.isArray(parsed)) return parsed;
        if (parsed && typeof parsed === 'object') {
          if (Array.isArray(parsed.questions)) return parsed.questions;
          if (Array.isArray(parsed.quiz)) return parsed.quiz;
          if (Array.isArray(parsed.data)) return parsed.data;
        }
        return [];
      }),
      callLLMWithRetry(drillPrompt, (raw) => {
        const parsed = robustJSONParse(raw) as any;
        if (Array.isArray(parsed.expected_outcome)) {
          parsed.expected_outcome = parsed.expected_outcome.map((o: any) => `- ${o}`).join('\n');
        }
        return parsed;
      })
    ]);

    const hydratedLoop = {
      ...loop,
      theory_markdown: briefing,
      quiz: quiz,
      widget_spec: "", // Generated separately in frontend
      drill_markdown: drill.technical_briefing || drill.toString(),
      initial_code: initialCodeSkeleton,
      expected_output_description: drill.expected_outcome || "TBD",
      interview_question: "" // Generated during evaluation
    };

    return NextResponse.json(hydratedLoop);
  } catch (error) {
    console.error('Build Day Error:', error);
    return NextResponse.json({ error: 'Failed to hydrate loop' }, { status: 500 });
  }
}
