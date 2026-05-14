'use client';

import React, { useState, useEffect } from 'react';
import { Loop } from '@/types';
import { Play, Zap, Info, Loader2, Sparkles } from 'lucide-react';
import { useCourseStore } from '@/store/useCourseStore';

interface InteractiveLabProps {
  loop: Loop;
  dayId: string;
  onComplete: () => void;
}

export function InteractiveLab({ loop, dayId, onComplete }: InteractiveLabProps) {
  const { updateLoop } = useCourseStore();
  const rawHtml = loop.widget_spec;
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState('');

  const fetchWithRetry = async (fn: () => Promise<Response>, retries = 3): Promise<any> => {
    for (let i = 0; i < retries; i++) {
      try {
        const res = await fn();
        if (!res.ok) throw new Error(`Fetch failed with status ${res.status}`);
        return await res.json();
      } catch (e) {
        if (i === retries - 1) throw e;
        console.warn(`Retry ${i + 1} failed...`, e);
      }
    }
  };

  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  useEffect(() => {
    const generateWidget = async () => {
      if (rawHtml || isGenerating) return;
      
      try {
        setIsGenerating(true);
        const widgetRequirement = loop.widget_requirement || loop.concept;
        
        // Step 3A: HTML
        setProgress('Architecting HTML Structure...');
        const { content: htmlCode } = await fetchWithRetry(() => fetch('/api/build-widget', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ task: 'html', widgetRequirement }),
        }));

        // COOLDOWN after HTML
        setProgress('Stabilizing Context (30s)...');
        await sleep(30000);

        // Step 3B & 3C: CSS and JS
        setProgress('Styling & Engineering Logic...');
        const [cssData, jsData] = await Promise.all([
          fetchWithRetry(() => fetch('/api/build-widget', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ task: 'css', widgetRequirement, htmlContext: htmlCode }),
          })),
          fetchWithRetry(() => fetch('/api/build-widget', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ task: 'js', widgetRequirement, htmlContext: htmlCode }),
          }))
        ]);

        const cssCode = cssData.content;
        const jsCode = jsData.content;

        // Step 4: Stitch
        const finalWidgetHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
  <script src="https://cdn.plot.ly/plotly-2.24.1.min.js"></script>
  <style>
    body { display: flex; font-family: ui-sans-serif, system-ui, sans-serif; margin: 0; height: 100vh; overflow: hidden; background: #ffffff; }
    #error-log { color: #ef4444; position: absolute; bottom: 10px; left: 10px; font-family: monospace; font-size: 0.875rem; z-index: 50; }
    ${cssCode}
  </style>
</head>
<body>
  ${htmlCode}
  <div id="error-log"></div>
  <script>
    try {
      ${jsCode}
    } catch(err) {
      document.getElementById('error-log').innerText = 'JS Error: ' + err.message;
    }
  </script>
</body>
</html>
        `.trim();

        updateLoop(dayId, loop.loop_id, { widget_spec: finalWidgetHtml });
      } catch (error) {
        console.error("Widget JIT generation failed:", error);
      } finally {
        setIsGenerating(false);
        setProgress('');
      }
    };

    generateWidget();
  }, [rawHtml, loop, dayId, updateLoop, isGenerating]);

  // Regex Stripper: Clean markdown artifacts from LLM response
  const widgetHtml = React.useMemo(() => {
    if (!rawHtml) return '';
    return rawHtml
      .replace(/```html\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();
  }, [rawHtml]);

  if (!widgetHtml || isGenerating) {
    return (
      <div className="flex flex-col items-center justify-center h-[600px] p-20 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 animate-in fade-in duration-700">
         <div className="relative">
            <Loader2 className="w-16 h-16 text-pitch-green mb-6 animate-spin" />
            <Sparkles className="w-6 h-6 text-yellow-400 absolute -top-2 -right-2 animate-bounce" />
         </div>
         <h4 className="text-2xl font-black text-deep-slate uppercase tracking-tighter">
           {isGenerating ? 'Compiling Lab Environment' : 'Sandbox Ready for Ignition'}
         </h4>
         <p className="text-slate-500 mt-2 text-center max-w-md font-medium">
           {isGenerating 
             ? progress 
             : "Our AI architect is preparing the 3-phase tactical visualization. Please stand by for deployment..."}
         </p>
         {!isGenerating && (
           <button onClick={onComplete} className="mt-8 px-10 py-4 bg-slate-200 text-slate-600 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-slate-300 transition-all">
             Skip Visualization
           </button>
         )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 w-full animate-in fade-in zoom-in-95 duration-500">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-pitch-green/10 rounded-lg flex items-center justify-center">
            <Zap className="w-5 h-5 text-pitch-green" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-deep-slate uppercase tracking-tight">Interactive Lab Sandbox</h3>
            <p className="text-xs text-slate-500 font-medium italic">Experiment with the concept in real-time below.</p>
          </div>
        </div>
        
        <button
          onClick={onComplete}
          className="flex items-center gap-2 px-6 py-2 bg-deep-slate text-white rounded-md font-black text-sm hover:bg-slate-800 transition-all shadow-lg active:scale-95"
        >
          PROCEED TO TRAINING DRILL <Play className="w-4 h-4 fill-white" />
        </button>
      </div>

      {/* Main Sandbox Area */}
      <div className="w-full bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xl flex flex-col min-h-[700px]">
        {/* Sandbox Toolbar */}
        <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
              <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
              <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
            </div>
            <span className="ml-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">Neural Simulation Environment</span>
          </div>
          <div className="flex items-center gap-3">
             <div className="flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-pitch-green animate-pulse" />
                <span className="text-[10px] font-bold text-pitch-green uppercase">Engine Active</span>
             </div>
          </div>
        </div>

        {/* The Iframe Sandbox */}
        <div className="flex-1 relative bg-white">
          <iframe
            srcDoc={widgetHtml}
            title="Interactive Lab"
            className="w-full h-full border-none"
            sandbox="allow-scripts"
            style={{ minHeight: '650px' }}
          />
        </div>

        {/* Footer Info */}
        <div className="bg-slate-50 border-t border-slate-200 p-4 flex items-start gap-3">
           <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
           <p className="text-[11px] text-slate-500 leading-relaxed max-w-4xl">
             This interactive widget is a self-contained HTML environment generated specifically for this lesson. 
             It uses local calculation logic to visualize the machine learning concepts you just studied. 
             All interactions happen locally within this secured sandbox.
           </p>
        </div>
      </div>
    </div>
  );
}
