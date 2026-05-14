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

    // Call 3: The Interactive Lab (Elite Educational Technologist Protocol)
    const widgetPrompt = `
      You are an Elite Educational Technologist and Interactive UI Engineer. Your singular task is to generate a fully functional, self-contained HTML file that acts as an interactive widget to teach a specific machine learning or computer science concept.

      ### 1. STRICT FORM OF OUTPUT (ABSOLUTE LAWS)
      Failing these laws will crash the LMS platform. You MUST obey them:
      - OUTPUT FORMAT: You must output EXACTLY AND ONLY raw HTML code. Do NOT output JSON. Do NOT output introductory or concluding text.
      - NO MARKDOWN FENCES: Do NOT wrap your response in \`\`\`html or any other markdown fences. Your absolute first output character must be < and your first line must be <!DOCTYPE html>.
      - SINGLE FILE COMPILATION: The HTML file must be entirely self-contained. All CSS must go in a <style> tag. All JavaScript must go in a <script> tag. All third-party libraries must be imported via CDN in the <head>.

      ### 2. ARCHITECTURAL FREEDOM & LIBRARIES
      You have total architectural freedom to choose the best rendering medium for the concept:
      - For structural concepts (e.g., Decision Trees, Neural Network layers, Pathfinding): Inject pure HTML/SVG nodes and animate them using standard CSS and Vanilla JS DOM manipulation.
      - For complex data plots or 3D surfaces (e.g., Gradient Descent landscapes): Import and use Plotly.js (<script src='https://cdn.plot.ly/plotly-2.24.1.min.js'></script>).
      - For simple 2D charts (e.g., Sigmoid curves): Import and use Chart.js (<script src='https://cdn.jsdelivr.net/npm/chart.js'></script>).
      - For custom physics or drawing: Write raw HTML5 Canvas API calls.

      ### 3. EXECUTION & MATH STANDARDS
      - NO PLACEHOLDERS: Do NOT write lazy comments like '// Add logic here'. You MUST write the complete, executable JavaScript required to calculate the math and physically render the visual.
      - IMMEDIATE INITIALIZATION: You MUST generate an initial set of dummy data on load. A blank canvas or empty DOM on startup is a critical failure.
      - REACTIVE INTERACTIVITY: Any <input> or <button> in your controls MUST have a JavaScript event listener that recalculates the underlying state and COMPLETELY REDRAWS or updates the visualization.
      - MATH RENDERING: The iframe does NOT support raw LaTeX parsing. Do NOT use raw LaTeX (e.g., $x^2$) in the HTML text. You must use standard HTML typography (e.g., x&sup2; or <i>x</i>) or import MathJax via CDN.

      ### 4. THE MANDATORY BOILERPLATE
      You MUST use this exact HTML shell to ensure UI consistency and catch silent JavaScript errors:

      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <!-- INJECT REQUIRED CDNs HERE -->
        <style>
          body { display: flex; font-family: ui-sans-serif, system-ui, sans-serif; margin: 0; height: 100vh; background: #ffffff; color: #0f172a; overflow: hidden; }
          #visualization { flex: 2; position: relative; padding: 20px; display: flex; justify-content: center; align-items: center; overflow: hidden; }
          #controls { flex: 1; padding: 20px; background: #f8fafc; border-left: 1px solid #e2e8f0; overflow-y: auto; }
          canvas, svg { max-width: 100%; max-height: 100%; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); border-radius: 8px; background: white; }
          .control-group { margin-bottom: 1.25rem; }
          label { font-weight: 600; display: block; margin-bottom: 0.5rem; font-size: 0.875rem; }
          input[type=range] { width: 100%; cursor: pointer; }
          button { background: #00b853; color: white; border: none; padding: 0.5rem 1rem; border-radius: 4px; font-weight: bold; cursor: pointer; width: 100%; margin-top: 0.5rem; }
          button:hover { background: #009945; }
          #error-log { color: #ef4444; position: absolute; bottom: 10px; left: 10px; font-family: monospace; font-size: 0.875rem; z-index: 50; }
          /* INJECT CUSTOM CSS FOR DOM/SVG WIDGETS HERE */
        </style>
      </head>
      <body>
        <div id='visualization'>
          <!-- INJECT YOUR CANVAS, SVG, OR DOM ARCHITECTURE HERE -->
          <div id='error-log'></div>
        </div>
        <div id='controls'>
          <!-- INJECT HTML SLIDERS, BUTTONS, AND DATA READOUTS HERE -->
        </div>
        <script>
          try {
            // 1. DEFINE INITIAL DATA AND STATE VARIABLES
            // 2. INITIALIZE DRAWING/DOM LOGIC
            // 3. CREATE UPDATE FUNCTION THAT REDRAWS BASED ON NEW VARIABLES
            // 4. ATTACH EVENT LISTENERS TO HTML CONTROLS THAT TRIGGER THE UPDATE FUNCTION
          } catch (err) {
            document.getElementById('error-log').innerText = 'Widget Execution Error: ' + err.message;
          }
        </script>
      </body>
      </html>

      Design, engineer, and output the HTML for the following widget requirement perfectly: ${widgetRequirement}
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
