import { NextResponse } from 'next/server';
import { sanitizeLLMJSON } from '../utils';

const OLLAMA_URL = 'http://localhost:11434/api/chat';

async function callLLM(systemPrompt: string) {
  const response = await fetch(OLLAMA_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gemma4',
      messages: [{ role: 'system', content: systemPrompt }],
      stream: false,
      options: {
        num_ctx: 4096,
        num_predict: 2048
      }
    }),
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
      (A markdown table detailing 3 real-world, non-football industry applications of this concept. Format as a proper markdown table with columns: Industry | Application | Technical Impact).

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
      You are an Elite Data Visualization Engineer specializing in sports analytics. Your task is to generate a single, standalone HTML file that acts as an interactive educational widget for a machine learning concept.

      CRITICAL INSTRUCTIONS:
      1. Output EXACTLY AND ONLY raw HTML code. Do NOT wrap the code in markdown fences. Start immediately with <!DOCTYPE html>. Do not add introductory or concluding text.
      2. The widget MUST be fully functional and self-contained. You MUST use the Chart.js library via CDN (<script src='https://cdn.jsdelivr.net/npm/chart.js'></script>).
      3. The UI MUST include a <canvas> element where the actual mathematical chart is rendered. Do NOT leave the chart area blank or just provide CSS mockups.
      4. You MUST write the custom JavaScript that:
      a) Generates meaningful dummy data related to the concept (e.g., scatter points representing 'Goals' and 'Misses').
      b) Initializes the Chart.js instance.
      c) Listens to the HTML slider inputs and dynamically updates the chart's datasets, boundary lines, or curves in real-time when the sliders move.
      5. Theme Constraints: Clean, modern 'Light Theme'. Use a white background, dark slate text, and 'Pitch Green' (#00b853) for primary accents or data lines. Map the math to football/soccer terminology (e.g., use 'Shot Distance' instead of 'X1').

      Widget Requirement to Build: ${widgetRequirement}
      CONCEPT: ${concept}
    `;

    // Call 4: The Training Drill & Interview
    const drillPrompt = `
      You are a Senior Staff Software Engineer assigning a coding drill. Generate the setup instructions.

      FORMATTING RULES:
      - Use markdown backticks to format all variable names inline (e.g., \`manager_threshold\`).
      - For LaTeX math inside the strings, you MUST double-escape the backslashes (e.g., \\\\log(y)).

      You MUST output STRICTLY a naked JSON object matching this schema. Do NOT wrap the output in \`\`\`json fences. Start directly with the { brace:
      {
        "technical_briefing": "A Markdown explanation of the algorithmic task.",
        "expected_outcome": "Specific bullet points describing exactly what the function should return. Provide actual technical hints."
      }
      
      CODE CHALLENGE OBJECTIVE: ${codeChallengeObjective}
      CODE SKELETON: ${initialCodeSkeleton}
    `;

    const [briefing, quizRaw, widgetRaw, drillRaw] = await Promise.all([
      callLLM(briefingPrompt),
      callLLM(quizPrompt),
      callLLM(widgetPrompt),
      callLLM(drillPrompt)
    ]);

    // Parsing Quiz
    let quiz = null;
    try {
      const cleanedQuiz = sanitizeLLMJSON(quizRaw);
      quiz = JSON.parse(cleanedQuiz);
    } catch (e) {
      console.error("Failed to parse quiz JSON:", quizRaw);
    }

    // Extracting HTML from Widget (Defensive passing of raw string)
    const widgetHtml = widgetRaw.trim();

    // Processing Drill (Split into Markdown + Expected Outcome)
    let drillMarkdown = "";
    let expectedOutcome = "TBD";

    try {
      const cleanedDrill = sanitizeLLMJSON(drillRaw);
      const drillData = JSON.parse(cleanedDrill);
      drillMarkdown = drillData.technical_briefing || drillRaw;
      expectedOutcome = drillData.expected_outcome || "TBD";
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
