'use client';

import React, { useState, useEffect, useCallback } from 'react';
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
  
  const { 
    widget_html: savedHtml, 
    widget_css: savedCss, 
    widget_js_logic: savedLogic, 
    widget_js_viz: savedViz, 
    widget_spec: stitchedHtml 
  } = loop;
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState('');
  
  // Virtual File System (Blob URLs)
  const [sandboxUrl, setSandboxUrl] = useState<string>('');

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

  const stitchWidget = useCallback((html: string, css: string, logic: string, viz: string) => {
    // We create separate blobs for the "linked files"
    const cssBlob = new Blob([css], { type: 'text/css' });
    const logicBlob = new Blob([logic], { type: 'application/javascript' });
    const vizBlob = new Blob([viz], { type: 'application/javascript' });

    const cssUrl = URL.createObjectURL(cssBlob);
    const logicUrl = URL.createObjectURL(logicBlob);
    const vizUrl = URL.createObjectURL(vizBlob);

    const fullHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Lab Simulation</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js" crossorigin="anonymous"></script>
  <script src="https://cdn.plot.ly/plotly-2.24.1.min.js" crossorigin="anonymous"></script>
  
  <!-- Linked CSS File -->
  <link rel="stylesheet" href="${cssUrl}">
  
  <style>
    body { display: flex; font-family: ui-sans-serif, system-ui, sans-serif; margin: 0; height: 100vh; overflow: hidden; background: #ffffff; color: #1e293b; }
    #visualization-pane { flex: 1; height: 100vh; padding: 20px; overflow-y: auto; }
    #control-pane { width: 350px; border-left: 1px solid #e2e8f0; padding: 20px; background: #f8fafc; overflow-y: auto; }
    #error-log { color: #ef4444; position: fixed; bottom: 10px; left: 10px; font-family: monospace; font-size: 11px; z-index: 9999; background: rgba(255,255,255,0.9); padding: 4px 8px; border-radius: 4px; border: 1px solid #fee2e2; }
    .math-readout { font-family: monospace; background: #f1f5f9; padding: 10px; border-radius: 6px; margin: 10px 0; font-size: 13px; border: 1px solid #e2e8f0; }
    .control-group { margin-bottom: 20px; }
    label { display: block; font-weight: bold; margin-bottom: 5px; font-size: 12px; color: #475569; }
    input[type="range"] { width: 100%; accent-color: #00b853; }
  </style>
</head>
<body>
  ${html}
  <div id="error-log" style="display: none;"></div>
  
  <!-- Linked JS Files -->
  <script src="${logicUrl}"></script>
  <script src="${vizUrl}"></script>

  <script id="global-error-handler">
    window.onerror = function(msg, url, lineNo, columnNo, error) {
      const log = document.getElementById('error-log');
      if (log) {
        log.style.display = 'block';
        log.innerText = 'Runtime Error: ' + msg + ' (Line: ' + lineNo + ')';
      }
      return false;
    };
  </script>
</body>
</html>
    `.trim();

    const htmlBlob = new Blob([fullHtml], { type: 'text/html' });
    return {
       url: URL.createObjectURL(htmlBlob),
       dependencies: [cssUrl, logicUrl, vizUrl]
    };
  }, []);

  const handleRegenerate = () => {
    if (isGenerating) return;
    updateLoop(dayId, loop.loop_id, { 
      widget_spec: "", 
      widget_html: "", 
      widget_css: "", 
      widget_js: "",
      widget_js_logic: "",
      widget_js_viz: ""
    });
  };

  const handleRegenerateJS = async () => {
    if (isGenerating || !savedHtml) return;
    setIsGenerating(true);
    setProgress('Engineering Core Logic...');
    try {
      const widgetRequirement = loop.widget_requirement || loop.concept;
      
      const logicData = await fetchWithRetry(() => fetch('/api/build-widget', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task: 'js_logic', widgetRequirement, htmlContext: savedHtml }),
      }));
      const jsLogic = logicData.content;

      setProgress('Validating Algorithms (10s)...');
      await sleep(10000);

      setProgress('Synthesizing Visualization...');
      const vizData = await fetchWithRetry(() => fetch('/api/build-widget', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          task: 'js_viz', 
          widgetRequirement, 
          htmlContext: savedHtml,
          jsLogicContext: jsLogic 
        }),
      }));
      const jsViz = vizData.content;
      
      const { url } = stitchWidget(savedHtml, savedCss || '', jsLogic, jsViz);
      
      updateLoop(dayId, loop.loop_id, { 
        widget_js_logic: jsLogic,
        widget_js_viz: jsViz,
        widget_spec: url // Storing the BLOB URL is fine for current session, but spec should really be the HTML string
      });
      setSandboxUrl(url);
    } catch (error) {
      console.error("JS Regeneration failed:", error);
    } finally {
      setIsGenerating(false);
      setProgress('');
    }
  };

  // Effect to manage sandbox URL lifecycle
  useEffect(() => {
    if (savedHtml && savedLogic && savedViz) {
       const { url, dependencies } = stitchWidget(savedHtml, savedCss || '', savedLogic, savedViz);
       setSandboxUrl(url);
       
       return () => {
          // Cleanup on unmount or re-render
          URL.revokeObjectURL(url);
          dependencies.forEach(depUrl => URL.revokeObjectURL(depUrl));
       };
    }
  }, [savedHtml, savedCss, savedLogic, savedViz, stitchWidget]);

  useEffect(() => {
    const generateWidget = async () => {
      if (stitchedHtml || isGenerating) return;
      
      try {
        setIsGenerating(true);
        const widgetRequirement = loop.widget_requirement || loop.concept;
        
        // Step 1: HTML
        setProgress('Architecting HTML Structure...');
        const htmlData = await fetchWithRetry(() => fetch('/api/build-widget', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ task: 'html', widgetRequirement }),
        }));
        const htmlCode = htmlData.content;

        setProgress('Stabilizing (15s)...');
        await sleep(15000);

        // Step 2: CSS
        setProgress('Designing Aesthetic Skins...');
        const cssData = await fetchWithRetry(() => fetch('/api/build-widget', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ task: 'css', widgetRequirement, htmlContext: htmlCode }),
        }));
        const cssCode = cssData.content;

        setProgress('Preparing Logic Engine (15s)...');
        await sleep(15000);

        // Step 3: JS Logic
        setProgress('Engineering Core Logic...');
        const logicData = await fetchWithRetry(() => fetch('/api/build-widget', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ task: 'js_logic', widgetRequirement, htmlContext: htmlCode }),
        }));
        const jsLogic = logicData.content;

        setProgress('Synthesizing Viz (15s)...');
        await sleep(15000);

        // Step 4: JS Viz
        setProgress('Finalizing Visualization...');
        const vizData = await fetchWithRetry(() => fetch('/api/build-widget', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            task: 'js_viz', 
            widgetRequirement, 
            htmlContext: htmlCode,
            jsLogicContext: jsLogic
          }),
        }));
        const jsViz = vizData.content;

        updateLoop(dayId, loop.loop_id, { 
          widget_html: htmlCode,
          widget_css: cssCode,
          widget_js_logic: jsLogic,
          widget_js_viz: jsViz,
          widget_spec: "GENERATED" // Marker that it's ready
        });
      } catch (error) {
        console.error("Widget JIT generation failed:", error);
      } finally {
        setIsGenerating(false);
        setProgress('');
      }
    };

    generateWidget();
  }, [loop.loop_id, stitchedHtml, dayId, updateLoop]);

  if (isGenerating || !sandboxUrl) {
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
             <button 
               onClick={handleRegenerateJS}
               disabled={isGenerating}
               className="flex items-center gap-1.5 px-3 py-1 bg-white border border-slate-200 rounded-md text-[10px] font-bold text-slate-500 hover:bg-slate-50 transition-all disabled:opacity-50"
             >
               <Zap className={`w-3 h-3 ${isGenerating ? 'animate-spin' : ''}`} />
               FIX LOGIC
             </button>
             <button 
               onClick={handleRegenerate}
               disabled={isGenerating}
               className="flex items-center gap-1.5 px-3 py-1 bg-white border border-slate-200 rounded-md text-[10px] font-bold text-slate-500 hover:bg-slate-50 transition-all disabled:opacity-50"
             >
               <Sparkles className={`w-3 h-3 ${isGenerating ? 'animate-spin' : ''}`} />
               REGEN ALL
             </button>
             <div className="flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-pitch-green animate-pulse" />
                <span className="text-[10px] font-bold text-pitch-green uppercase">Engine Active</span>
             </div>
          </div>
        </div>

        {/* The Iframe Sandbox */}
        <div className="flex-1 relative bg-white">
          <iframe
            src={sandboxUrl}
            title="Interactive Lab"
            className="w-full h-full border-none"
            sandbox="allow-scripts allow-same-origin allow-forms"
            style={{ minHeight: '650px' }}
          />
        </div>

        {/* Footer Info */}
        <div className="bg-slate-50 border-t border-slate-200 p-4 flex items-start gap-3">
           <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
           <p className="text-[11px] text-slate-500 leading-relaxed max-w-4xl">
             This interactive widget is a self-contained environment linking separate CSS and JS assets. 
             It uses local calculation logic to visualize the machine learning concepts you just studied. 
             All interactions happen locally within this virtualized sandbox.
           </p>
        </div>
      </div>
    </div>
  );
}
