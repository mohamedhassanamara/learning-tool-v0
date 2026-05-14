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
    model: 'gemma4',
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

    // Call 3: The Interactive Lab (The "God-Mode" Fix)
    const widgetPrompt = `
      You are an Elite Interactive UI Engineer and Data Scientist. Your singular task is to generate a fully functional, self-contained HTML file that acts as an educational interactive widget.

      ABSOLUTE LAWS OF GENERATION (FAILING THESE WILL CRASH THE SYSTEM):
      1. NO MARKDOWN FENCES. Output strictly raw HTML starting with <!DOCTYPE html>.
      2. NO PLACEHOLDERS. Do NOT write comments like '// Add chart logic here' or '// Fetch data'. You MUST write the complete, executable JavaScript required to render the math or visualization.
      3. YOU MUST DRAW ON THE CANVAS. If your UI includes a <canvas id='chart'>, your JavaScript MUST get the 2D context and physically draw lines, shapes, or use a CDN library to render the data. A blank canvas is a critical failure.

      ARCHITECTURE & LIBRARIES:
      - You are encouraged to use CDNs to make your job easier. E.g., <script src='https://cdn.jsdelivr.net/npm/chart.js'></script> or <script src='https://cdn.plot.ly/plotly-2.24.1.min.js'></script>.
      - If you do not use a CDN, you MUST write the raw HTML5 Canvas API calls (e.g., ctx.moveTo, ctx.lineTo, ctx.fill) to visualize the data.

      DATA INITIALIZATION:
      - You MUST generate an initial set of dummy data (arrays, vectors, or objects) within your <script> tag so the visualization has something to display the second it loads.

      INTERACTIVITY PROTOCOL:
      - Any <input type='range'> or <button> in your HTML MUST have a corresponding event listener in your JavaScript.
      - When an input changes, your JavaScript MUST recalculate the underlying mathematical state and completely REDRAW or UPDATE the visualization to reflect the new state.

      BOILERPLATE STRUCTURE (YOU MUST USE THIS EXACT SHELL):
      <!DOCTYPE html>
      <html>
      <head>
        <!-- INJECT CDNs HERE -->
        <style>
          body { display: flex; font-family: ui-sans-serif, system-ui, sans-serif; margin: 0; height: 100vh; background: #ffffff; color: #0f172a; }
          #visualization { flex: 2; position: relative; padding: 20px; display: flex; justify-content: center; align-items: center; }
          #controls { flex: 1; padding: 20px; background: #f8fafc; border-left: 1px solid #e2e8f0; overflow-y: auto; }
          canvas { max-width: 100%; max-height: 100%; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); border-radius: 8px; }
          .slider-group { margin-bottom: 15px; }
          label { font-weight: 600; display: block; margin-bottom: 5px; }
          #error-log { color: #ef4444; position: absolute; bottom: 10px; left: 10px; font-family: monospace; z-index: 50; }
        </style>
      </head>
      <body>
        <div id='visualization'>
          <!-- INJECT CANVAS OR SVG HERE -->
          <div id='error-log'></div>
        </div>
        <div id='controls'>
          <!-- INJECT SLIDERS AND DATA READOUTS HERE -->
        </div>
        <script>
          try {
            // 1. DEFINE INITIAL DATA AND VARIABLES
            // 2. INITIALIZE CHART/CANVAS DRAWING LOGIC
            // 3. CREATE UPDATE FUNCTION THAT REDRAWS BASED ON NEW VARIABLES
            // 4. ATTACH EVENT LISTENERS TO HTML CONTROLS THAT TRIGGER THE UPDATE FUNCTION
          } catch (err) {
            document.getElementById('error-log').innerText = 'Widget Error: ' + err.message;
          }
        </script>
      </body>
      </html>

      Design and execute the following widget requirement perfectly: ${widgetRequirement}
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

    const [briefing, quiz, widgetRaw, drill] = await Promise.all([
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
      callLLM(widgetPrompt),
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
      widget_spec: widgetRaw.trim(),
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
