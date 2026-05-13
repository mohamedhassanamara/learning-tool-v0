import { NextResponse } from 'next/server';

const OLLAMA_URL = 'http://localhost:11434/api/chat';

export async function POST(req: Request) {
  try {
    const { code, loopContext } = await req.json();

    const systemPrompt = `
      You are an expert AI Engineering Coach. Your task is to evaluate a student's Python code based on a specific "Training Drill" from an AI Masterclass.
      
      STUDENT CODE:
      \`\`\`python
      ${code}
      \`\`\`
      
      DRILL CONTEXT:
      - Concept: ${loopContext.concept}
      - Task: ${loopContext.drill_markdown}
      - Expected Outcome: ${loopContext.expected_output_description}
      
      EVALUATION RULES:
      1. Be strict but encouraging.
      2. Check if the code logically achieves the task.
      3. Ensure the code is idiomatic and handles potential edge cases mentioned in the context.
      4. You MUST respond in valid JSON format only. Do not include any other text.
      
      RESPONSE FORMAT:
      {
        "pass": boolean,
        "feedback": "A concise, technical, sports-analogy-infused feedback string (max 2 sentences)."
      }
    `;

    const response = await fetch(OLLAMA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama3', // Or any other local model the user has
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: "Evaluate my drill execution." }
        ],
        stream: false,
        format: 'json'
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama API returned ${response.status}`);
    }

    const data = await response.json();
    const evaluation = JSON.parse(data.message.content);

    return NextResponse.json(evaluation);
  } catch (error) {
    console.error('LLM Evaluation Error:', error);
    return NextResponse.json(
      { 
        pass: false, 
        feedback: "The coaching staff is offline. Ensure Ollama is running locally with 'llama3' model." 
      },
      { status: 500 }
    );
  }
}
