import { NextResponse } from 'next/server';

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
      You are an Elite AI Engineering Tutor. Generate exactly THREE multiple-choice questions based on the tactical briefing just provided. You MUST output your response STRICTLY as a valid JSON array of 3 objects. Do not wrap it in markdown blockquotes or add conversational text.

      QUESTION CRITERIA:
      - Question 1: Must test the deep mathematical theory or core mechanics.
      - Question 2: Must test the practical application using the Football Analogy.
      - Question 3: Must test the Code Implementation/Syntax based on the Python snippets shown in the briefing.

      STRICT JSON SCHEMA:
      [
        {
          "question": "Use LaTeX ($) for math here...",
          "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
          "correct_index": 1,
          "explanation": "Why this is correct..."
        },
        { ... },
        { ... }
      ]

      Ensure all LaTeX is properly escaped for JSON parsing.
      
      CONCEPT: ${concept}
    `;

    // Call 3: The Interactive Lab (The Core Fix)
    const widgetPrompt = `
      You are an Expert Visual UI Architect. Your task is to generate the JSON configuration for an interactive educational widget based on the provided concept. You MUST output STRICTLY using the <GenerateWidget component_placeholder_id="im_87cb6cfce297539d"> XML tag containing a fenced JSON code block. Do NOT output any conversational text. The JSON must define the interactive controls (sliders, toggles) and the visualization logic.

      Format Requirement:
      <GenerateWidget component_placeholder_id="im_a92ebc0230982780" height="600px">
      \`\`\`json
      {
        "widgetTitle": "...",
        "educationalGoal": "...",
        "controls": [{"type": "slider", "label": "...", "variable": "...", "min": 0, "max": 1, "step": 0.1}],
        "visualizationLogic": "Describe exactly how the canvas should react when controls change."
      }
      \`\`\`
      </GenerateWidget>
      
      CONCEPT: ${concept}
      WIDGET REQUIREMENT: ${widgetRequirement}
    `;

    // Call 4: The Training Drill & Interview
    const drillPrompt = `
      You are a Senior Staff Software Engineer evaluating a junior dev. Generate a coding drill for the provided concept. Output format:
      1. A brief markdown explanation of the algorithmic task.
      2. A Python code block. I will provide a code skeleton; you must fill in the explanation of the TODOs but leave the actual code blank for the user to solve.
      3. Below the code block, write the header '### Senior Interview Question' followed by a single, highly rigorous technical interview question based on the concept. The answer must be 5-7 lines max, written in a conversational, human engineering voice. Do not use AI-sounding bullet points.
      
      CODE CHALLENGE OBJECTIVE: ${codeChallengeObjective}
      CODE SKELETON: ${initialCodeSkeleton}
    `;

    const [briefing, quizRaw, widgetSpec, drillRaw] = await Promise.all([
      callLLM(briefingPrompt),
      callLLM(quizPrompt),
      callLLM(widgetPrompt),
      callLLM(drillPrompt)
    ]);

    // Parsing Quiz
    let quiz = null;
    try {
      const cleanedQuiz = quizRaw.replace(/```json/g, '').replace(/```/g, '').trim();
      quiz = JSON.parse(cleanedQuiz);
    } catch (e) {
      console.error("Failed to parse quiz JSON:", quizRaw);
    }

    // Processing Drill (Split into Markdown + Code + Interview)
    let drillMarkdown = "";
    let initialCode = "";
    let interviewQuestion = "";

    const codeBlockMatch = drillRaw.match(/```python([\s\S]*?)```/);
    if (codeBlockMatch) {
      drillMarkdown = drillRaw.split(/```python/)[0].trim();
      initialCode = codeBlockMatch[1].trim();
      const afterCode = drillRaw.split(/```/)[2] || "";
      if (afterCode.includes('### Senior Interview Question')) {
          interviewQuestion = afterCode.split('### Senior Interview Question')[1].trim();
      }
    } else {
      drillMarkdown = drillRaw;
    }

    const hydratedLoop = {
      ...loop,
      theory_markdown: briefing,
      quiz: quiz,
      widget_spec: widgetSpec,
      drill_markdown: drillMarkdown,
      initial_code: initialCode,
      interview_question: interviewQuestion
    };

    return NextResponse.json(hydratedLoop);
  } catch (error) {
    console.error('Build Day Error:', error);
    return NextResponse.json({ error: 'Failed to hydrate loop' }, { status: 500 });
  }
}
