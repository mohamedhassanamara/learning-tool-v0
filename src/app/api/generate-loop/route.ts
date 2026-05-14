import { NextResponse } from 'next/server';

const OLLAMA_URL = 'http://localhost:11434/api/chat';

export async function POST(req: Request) {
  try {
    const { topic, phase, difficulty } = await req.json();

    const systemPrompt = `
      You are an elite AI Curriculum Architect and Football Analytics Expert. 
      Your task is to generate a single "Learning Loop" for an AI Masterclass.
      
      TOPIC: ${topic}
      PHASE: ${phase}
      DIFFICULTY: ${difficulty} (e.g., Senior Engineer)

      REQUIREMENTS FOR THE GENERATED CONTENT:
      1. TACTICAL BRIEFING (Theory): Use deep football analogies to explain complex AI concepts.
      2. KNOWLEDGE CHECK (Quiz): Generate a challenging Multiple-Choice Quiz with 4 options and 1 correct answer.
      3. INTERACTIVE LAB: Suggest a 'widget_trigger' ID for a visualization (e.g., 'gradient_descent_pitch').
      4. TRAINING DRILL (Code): Provide a Python coding task that requires algorithmic thinking, optimization, or handling complex data structures. The TODO should not be a basic syntax filler. It must require the student to implement a logic flow, handle edge cases (e.g., empty tensors, nan values), or optimize a specific calculation.
      5. INTERVIEW POST-MORTEM: Generate one high-level, text-based "Senior Engineer" interview question that probes deep architectural understanding or system-wide implications of the concept.

      RESPONSE FORMAT (STRICT JSON ONLY):
      {
        "loop_id": number,
        "concept": "string",
        "football_analogy": "string",
        "theory_markdown": "string (Markdown)",
        "quiz": {
          "question": "string",
          "options": ["string", "string", "string", "string"],
          "answer": "string (one of the options)"
        },
        "widget_trigger": "string",
        "drill_markdown": "string (Markdown)",
        "initial_code": "string (Python boilerplate with TODO)",
        "expected_output_description": "string",
        "interview_question": "string"
      }

      Ensure the code is idiomatic and the football analogies are consistent with the "Sports Analytics" brand.
    `;

    const response = await fetch(OLLAMA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gemma4:31b-cloud',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Generate a loop for ${topic}.` }
        ],
        stream: false,
        format: 'json'
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama API returned ${response.status}`);
    }

    const data = await response.json();
    const generatedLoop = JSON.parse(data.message.content);

    return NextResponse.json(generatedLoop);
  } catch (error) {
    console.error('Builder API Error:', error);
    return NextResponse.json(
      { error: "Failed to generate tactical loop. Ensure Ollama is running with gemma4:31b-cloud." },
      { status: 500 }
    );
  }
}
