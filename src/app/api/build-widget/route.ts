import { NextResponse } from 'next/server';

const OLLAMA_URL = 'http://localhost:11434/api/chat';

interface OllamaBody {
  model: string;
  messages: { role: string; content: string }[];
  stream: boolean;
  options: {
    num_ctx: number;
    num_predict: number;
  };
}

async function callLLM(systemPrompt: string) {
  const body: OllamaBody = {
    model: 'gemma4:31b-cloud',
    messages: [{ role: 'system', content: systemPrompt }],
    stream: false,
    options: {
      num_ctx: 4096,
      num_predict: 2048
    }
  };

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
    const { task, widgetRequirement, htmlContext } = await req.json();

    let systemPrompt = '';

    if (task === 'html') {
      systemPrompt = `
        You are an Elite UI Developer. Based on the provided widget requirement, generate ONLY the raw HTML body content. 
        RULES:
        - DO NOT output <!DOCTYPE html>, <html>, <head>, <style>, or <script> tags.
        - Output EXACTLY two main containers: <div id='visualization'> (for canvas/charts) and <div id='controls'> (for inputs/sliders).
        - Use semantic, clean HTML with descriptive IDs.
        - DO NOT wrap in markdown fences. Output naked HTML.
        Requirement: ${widgetRequirement}
      `;
    } else if (task === 'css') {
      systemPrompt = `
        You are an Elite CSS Designer. I will provide the HTML structure for an educational widget. You must generate ONLY the raw CSS to style it. 
        RULES:
        - Use a clean, modern 'Light Theme'. Primary accent color is #00b853 (Pitch Green).
        - #visualization should take up 2/3 of the screen width, #controls should take 1/3.
        - Make controls look like a modern dashboard.
        - DO NOT output <style> tags. DO NOT output markdown fences. Output naked CSS.
        Requirement: ${widgetRequirement}
        HTML Context: ${htmlContext}
      `;
    } else if (task === 'js') {
      systemPrompt = `
        You are an Elite JavaScript Data Scientist. I will provide the HTML structure for an educational widget. You must generate ONLY the raw JavaScript to make it functional. 
        RULES:
        - Chart.js and Plotly.js are already loaded via CDN.
        - DO NOT output <script> tags. DO NOT output markdown fences. Output naked JavaScript.
        - You MUST initialize dummy data immediately so the chart is never blank.
        - Attach event listeners to the inputs in the provided HTML to dynamically update the math and redraw the visualization.
        Requirement: ${widgetRequirement}
        HTML Context: ${htmlContext}
      `;
    } else {
      return NextResponse.json({ error: 'Invalid task' }, { status: 400 });
    }

    const content = await callLLM(systemPrompt);
    
    // Clean any accidental markdown fences
    const cleanContent = content
      .replace(/```(html|css|javascript|js)?\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();

    return NextResponse.json({ content: cleanContent });
  } catch (error) {
    console.error('Widget Builder Error:', error);
    return NextResponse.json({ error: 'Failed to generate widget component' }, { status: 500 });
  }
}
