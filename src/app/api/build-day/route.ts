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

    // Call 1: The Tactical Briefing
    const briefingPrompt = `
      You are an Expert AI Engineering Tutor. Your task is to generate the 'Tactical Briefing' (Theory) for a specific concept. 
      You must explain the concept deeply using a strict Football (Soccer) analogy. Provide real-world production use cases. 
      Output STRICTLY in Markdown. Use LaTeX for any mathematical formulas using $ for inline and $$ for block equations. 
      Do NOT generate quizzes or code here.
      
      TOPIC: ${topic}
      CONCEPT: ${concept}
      FOOTBALL ANALOGY REQUIREMENT: ${analogy}
    `;

    // Call 2: The Knowledge Check (JSON Enforcement)
    const quizPrompt = `
      You are an Expert AI Engineering Tutor. Based on the concept '${concept}' explained with the analogy '${analogy}', generate a 3-question Multiple Choice Quiz. 
      You MUST output your response STRICTLY as a valid JSON array of objects. Do not wrap it in markdown blockquotes. 
      Schema: [{ "question": "...", "options": ["A", "B", "C", "D"], "correct_index": 1, "explanation": "..." }]
    `;

    // Call 3: The Interactive Lab (Widget Generation)
    const widgetPrompt = `
      You are an Expert Visual Educator. Generate an interactive widget specification for the concept '${concept}'. 
      You MUST output STRICTLY using the <GenerateWidget height='600px'> XML tag containing a fenced \`\`\`json code block. 
      Do NOT output any conversational text. 
      
      THE JSON SCHEMA IS STRICT:
      {
        "title": "Widget Title",
        "description": "Short explanation of what to interact with",
        "controls": [
          { "id": "val1", "label": "Label Name", "min": 0, "max": 100, "step": 1, "defaultValue": 50 }
        ],
        "metrics": [
          { "label": "Output Name", "formula": "val1 * 0.5" }
        ],
        "chart": {
          "type": "bar | line",
          "xAxisLabel": "X Axis",
          "yAxisLabel": "Y Axis",
          "dataFormula": "[{ 'x': 1, 'y': val1 * 1 }, { 'x': 2, 'y': val1 * 1.5 }]"
        }
      }
      
      Structure:
      <GenerateWidget height='600px'>
      \`\`\`json
      { ... }
      \`\`\`
      </GenerateWidget>
    `;

    // Call 4: The Training Drill & Interview
    const drillPrompt = `
      You are a Senior Staff Software Engineer. Generate a coding drill for the concept '${concept}'. 
      Output format: 
      1. A brief markdown explanation of the algorithmic task. 
      2. A Python code block with complex, algorithmic TODO comments (do not just ask for syntax, ask for logic). 
      3. Below the code block, write the header '### Senior Interview Question' followed by a single, highly rigorous interview question. 
      The answer must be 5-7 lines max, written in a conversational, human engineering voice.
    `;

    const [briefing, quizRaw, widgetSpec, drillRaw] = await Promise.all([
      callLLM(briefingPrompt),
      callLLM(quizPrompt),
      callLLM(widgetPrompt),
      callLLM(drillPrompt)
    ]);

    // Parsing Quiz
    let quiz = [];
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
