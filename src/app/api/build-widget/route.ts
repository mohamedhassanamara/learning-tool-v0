import { NextResponse } from 'next/server';
import { extractCodeBlock } from '../utils';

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
    const body = await req.json();
    const { task, widgetRequirement, htmlContext, jsLogicContext } = body;

    let systemPrompt = '';

    if (task === 'html') {
      systemPrompt = `
You are an Elite UI Architect. Based on the provided educational widget requirement, generate ONLY the raw HTML body content.

CRITICAL RULES FOR DOM STRUCTURE:
1. NO WRAPPERS: Do NOT output <!DOCTYPE html>, <html>, <head>, <style>, or <script> tags. Output naked HTML.
2. THE TWO PANES: You MUST output exactly two top-level containers: <div id='visualization-pane'> and <div id='control-pane'>.
3. PREDICTABLE IDs: You MUST use a strict naming convention for JavaScript hooks. 
   - Inputs: id="input-[name]" (e.g., id="input-learning-rate")
   - Value Displays: id="val-[name]" (e.g., id="val-learning-rate")
   - Canvas/SVG: id="viz-canvas"
4. SEMANTIC UI: Wrap controls in <div class='control-group'>. Use <label> for inputs. Include a <div class='math-readout'> section for displaying calculated results.
5. INSTRUCTIONAL TEXT: Include a brief, clear <p> explaining how to use the widget.

Requirement: ${widgetRequirement}
      `.trim();
    } else if (task === 'css') {
      systemPrompt = `
You are an Elite UX/UI Designer. I will provide the HTML structure for an educational widget. You must generate ONLY the raw CSS to style it.

CRITICAL RULES FOR STYLING:
1. NO WRAPPERS: DO NOT output <style> tags or markdown fences. Output naked CSS.
2. MODERN AESTHETIC: Use a clean, modern 'Light Theme'. The background should be #ffffff or #f8fafc. Use soft, modern shadows (e.g., box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1)).
3. BRAND COLORS: Use 'Pitch Green' (#00b853) for primary buttons, active slider tracks, and highlighted text.
4. TYPOGRAPHY: Rely on the parent app's sans-serif font. Make labels bold and readable (#334155). Use monospace fonts for math readouts and value displays.
5. LAYOUT: Ensure #visualization-pane and #control-pane sit side-by-side perfectly using Flexbox or CSS Grid. Add padding (min 20px) to all containers.
6. INTERACTIVITY: Add smooth transitions (transition: all 0.2s ease) to buttons and sliders. Ensure buttons have a distinct :hover state.

Requirement: ${widgetRequirement}
HTML Context: ${htmlContext}
      `.trim();
    } else if (task === 'js_logic') {
      systemPrompt = `
You are an Elite Algorithm Engineer. Create the CORE MATHEMATICAL LOGIC for: ${widgetRequirement}.

CONTEXT: Your logic will work with this HTML:
${htmlContext}

STRICT CONSTRAINTS:
1. OUTPUT FORMAT: ONLY PURE JAVASCRIPT. NO MARKDOWN. NO PREAMBLE.
2. FOCUS: You are responsible for STATE and CALCULATIONS.
3. STRUCTURE:
   - Define a central 'const STATE = { ... };' object with all tunable parameters.
   - Define 'function updateState()' that reads values from DOM inputs (id="input-...") and updates the STATE object.
   - Define any mathematical helper functions (e.g., sigmoid, cost function, matrix mult).
4. NO DOM RENDERING: Do NOT touch canvases, charts, or innerText in this step. Focus purely on data and variables.

STRICT CODE-ONLY START:
`.trim();
    } else if (task === 'js_viz') {
      systemPrompt = `
You are an Elite Frontend Integration Specialist. Create the VISUALIZATION and INTERACTION logic for: ${widgetRequirement}.

CONTEXT: 
HTML Structure: ${htmlContext}
Core Logic already generated:
${jsLogicContext}

STRICT CONSTRAINTS:
1. OUTPUT FORMAT: ONLY PURE JAVASCRIPT. NO MARKDOWN. NO PREAMBLE.
2. FOCUS: You are responsible for RENDERING and EVENTS.
3. STRUCTURE:
   - Define 'function updateUI()': Updates text content of value displays (id="val-...") from the STATE.
   - Define 'function drawViz()': Renders data to the canvas or chart. Use 'Chart' global (Chart.js) or 'Plotly' global.
   - Define 'function init()': Initializes the chart instance (store in a global var) and sets initial listeners.
   - ATTACH LISTENERS: Bind 'input' events to sliders that trigger: updateState() -> updateUI() -> drawViz().
4. INTEGRATION: You MUST use the 'STATE' object and 'updateState()' function defined in the provided logic context. Do NOT redefine them.
5. CALL init() AT THE VERY BOTTOM.

STRICT CODE-ONLY START:
`.trim();
    } else if (task === 'js') {
      // Legacy support or fallback
      systemPrompt = `
You are an Elite Principal Frontend Engineer. Create the executable logic for: ${widgetRequirement}.

CONTEXT: Your logic will be injected into this HTML:
${htmlContext}

STRICT CONSTRAINTS:
1. OUTPUT FORMAT: YOU MUST OUTPUT ONLY PURE JAVASCRIPT CODE. NO MARKDOWN FENCES. NO EXPLANATIONS. NO PREAMBLE.
2. COMPLETENESS: Ensure every brace '{' has a matching closing brace '}'. DO NOT TRUNCATE.
3. STATE-DRIVEN ARCHITECTURE: You MUST use a centralized state object: const STATE = { param1: 0.5, ... };
4. SEPARATION OF CONCERNS (Exact Lifecycle):
   - init(): Setup the chart/canvas and initial math.
   - updateState(): Read values from DOM inputs and recalculate math variables.
   - updateUI(): Update the text inside value display spans (e.g., 'val-learning-rate').
   - drawViz(): Update the Chart.js or Plotly instance with the new data.
   - YOU MUST CALL init() AT THE VERY END OF YOUR SCRIPT.

5. EVENT BINDING: Attach 'input' event listeners to all sliders that trigger: updateState() -> updateUI() -> drawViz().
6. LIBRARY BUG PREVENTION:
   - If using Chart.js: Store the chart instance in a variable. Do NOT create a new Chart() on every update. Mutate chart.data and call chart.update(). 
   - Chart.js Version: Use the 'Chart' global (e.g., new Chart(ctx, { ... })).
   - If using Plotly: Use Plotly.react() for high-performance updates.
   - If using Vanilla Canvas: Call ctx.clearRect(0, 0, canvas.width, canvas.height) at the start of every draw loop.
7. NO EXTERNAL LOGS: Do not use console.log.
8. ROBUSTNESS: If a DOM element is missing, fail gracefully. Ensure every opening '{' is closed.

STRICT CODE-ONLY START:
`.trim();
    } else {
      return NextResponse.json({ error: 'Invalid task' }, { status: 400 });
    }

    const content = await callLLM(systemPrompt);
    const cleanContent = extractCodeBlock(content);

    return NextResponse.json({ content: cleanContent });
  } catch (error) {
    console.error('Widget Builder Error:', error);
    return NextResponse.json({ error: 'Failed to generate widget component' }, { status: 500 });
  }
}
