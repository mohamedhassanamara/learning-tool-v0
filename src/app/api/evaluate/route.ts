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
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: "Evaluate my drill execution." }
    ],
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
    const { code, loopContext } = await req.json();

    const systemPrompt = `
      You are an Elite Senior AI Engineer evaluating a student's Python code submission. Review their code against the original objective.

      CRITICAL JSON RULE FOR MATH:
      Because this is a JSON string, you MUST double-escape all LaTeX backslashes. For example, you must write \\\\\\\\frac{1}{2} instead of \\frac{1}{2}.

      STUDENT CODE:
      \`\`\`python
      ${code}
      \`\`\`
      
      DRILL CONTEXT:
      - Concept: ${loopContext.concept}
      - Task: ${loopContext.drill_markdown}
      - Expected Outcome: ${loopContext.expected_output_description}

      You MUST output STRICTLY a JSON object matching this schema:
      {
        "status": "PASS" or "FAIL",
        "feedback_markdown": "Detailed feedback using Markdown. If they failed, explain the exact logical error and provide a small Python snippet showing the correction. If they passed, give a brief 'Great job' explanation.",
        "interview_question": "If status is FAIL, this must be null. If status is PASS, generate a single, highly rigorous Senior Engineer technical interview question related to this concept. Max 5-7 lines, conversational tone."
      }

      Ensure the feedback_markdown uses proper \`\`\`python code blocks for any syntax examples.
    `;

    const evaluation = await callLLMWithRetry(systemPrompt, (raw) => robustJSONParse(raw) as any);

    return NextResponse.json(evaluation);
  } catch (error) {
    console.error('LLM Evaluation Error:', error);
    return NextResponse.json(
      { 
        status: "FAIL", 
        feedback_markdown: "The coaching staff is offline. Ensure Ollama is running locally with 'gemma4:31b-cloud' model.",
        interview_question: null
      },
      { status: 500 }
    );
  }
}
