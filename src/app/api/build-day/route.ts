import { NextResponse } from 'next/server';
import { robustJSONParse } from '../utils';

const OLLAMA_URL = 'http://localhost:11434/api/chat';

async function callLLM(systemPrompt: string, useJson: boolean = false) {
  const body: any = {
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

export async function POST(req: Request) {
  try {
    const { dayBlueprint, singleLoop } = await req.json();
    const loop = singleLoop;
    const topic = dayBlueprint.topic;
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
      (Detail 3 real-world, non-football industry applications of this concept. You MUST format this as a strict markdown table. You MUST include hard line breaks (\n) after every single row. Do not output the table on a single line.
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
      Because this is a JSON string, you MUST double-escape all LaTeX backslashes. For example, you must write \\\\frac{1}{2} instead of \\frac{1}{2}, and \\\\hat{y} instead of \\hat{y}. If you do not double-escape, the JSON parser will crash.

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

    // Call 3: The Interactive Lab (The Core Fix)
    const widgetPrompt = `
      You are an Elite Interactive UI Engineer. Generate a single, standalone HTML file that acts as an interactive educational widget.

      CRITICAL INSTRUCTIONS:
      1. Output EXACTLY AND ONLY raw HTML code. Start immediately with <!DOCTYPE html>. NO markdown fences.
      2. You are free to choose the best rendering method for the concept (Vanilla JS DOM manipulation, Canvas, SVG, or importing CDNs like D3.js, Chart.js, or Three.js).
      3. You MUST use this exact boilerplate structure to ensure layout consistency and catch silent JavaScript errors:

      <!DOCTYPE html>
      <html>
      <head>
        <!-- IMPORT ANY REQUIRED CDNs HERE -->
        <style>
          /* YOUR CSS HERE: Use Light Theme, #00b853 for primary accents, clean sans-serif fonts */
          body { display: flex; font-family: sans-serif; margin: 0; height: 100vh; overflow: hidden; }
          #visualization-container { flex: 2; padding: 20px; position: relative; display: flex; justify-content: center; align-items: center; }
          #controls-container { flex: 1; padding: 20px; background: #f8fafc; border-left: 1px solid #e2e8f0; overflow-y: auto; }
          #error-log { color: red; position: absolute; bottom: 10px; left: 10px; font-family: monospace; }
        </style>
      </head>
      <body>
        <div id='visualization-container'>
          <!-- INJECT YOUR CANVAS, SVG, OR DIV ARCHITECTURE HERE -->
          <div id='error-log'></div>
        </div>
        <div id='controls-container'>
          <!-- INJECT YOUR HTML SLIDERS, BUTTONS, AND LABELS HERE -->
        </div>
        <script>
          try {
            // YOUR CUSTOM JAVASCRIPT LOGIC HERE
            // 1. Initialize data
            // 2. Setup visualization
            // 3. Attach event listeners to controls that dynamically update the visualization
          } catch (error) {
            document.getElementById('error-log').innerText = 'Widget Execution Error: ' + error.message;
          }
        </script>
      </body>
      </html>

      Widget Requirement to Build: ${widgetRequirement}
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

    const [briefing, quizRaw, widgetRaw, drillRaw] = await Promise.all([
      callLLM(briefingPrompt),
      callLLM(quizPrompt, true),
      callLLM(widgetPrompt),
      callLLM(drillPrompt, true)
    ]);

    // Parsing Quiz
    let quiz = null;
    try {
      quiz = robustJSONParse(quizRaw);
    } catch (e) {
      console.error("Failed to parse quiz JSON:", quizRaw);
    }

    // Extracting HTML from Widget (Defensive passing of raw string)
    const widgetHtml = widgetRaw.trim();

    // Processing Drill (Split into Markdown + Expected Outcome)
    let drillMarkdown = "";
    let expectedOutcome = "TBD";

    try {
      const drillData = robustJSONParse(drillRaw);
      drillMarkdown = drillData.technical_briefing || drillRaw;
      expectedOutcome = drillData.expected_outcome || "TBD";
      
      // Normalize expectedOutcome to string if LLM returned an array
      if (Array.isArray(expectedOutcome)) {
        expectedOutcome = expectedOutcome.map(o => `• ${o}`).join('\n');
      }
    } catch (e) {
      console.error("Failed to parse drill JSON:", drillRaw);
      drillMarkdown = drillRaw;
    }

    const hydratedLoop = {
      ...loop,
      theory_markdown: briefing,
      quiz: quiz,
      widget_spec: widgetHtml,
      drill_markdown: drillMarkdown,
      initial_code: initialCodeSkeleton,
      expected_output_description: expectedOutcome,
      interview_question: "" // Generated during evaluation
    };

    return NextResponse.json(hydratedLoop);
  } catch (error) {
    console.error('Build Day Error:', error);
    return NextResponse.json({ error: 'Failed to hydrate loop' }, { status: 500 });
  }
}
