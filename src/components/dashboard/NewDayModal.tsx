'use client';

import React, { useState } from 'react';
import { useCourseStore } from '@/store/useCourseStore';
import { DayBlueprint, Loop } from '@/types';
import { X, Sparkles } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface NewDayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NewDayModal({ isOpen, onClose }: NewDayModalProps) {
  const { curriculum, updateCurriculum } = useCourseStore();
  const [jsonInput, setJsonInput] = useState('');
  const [isBuilding, setIsBuilding] = useState(false);
  const [error, setError] = useState('');
  const [progressInfo, setProgressInfo] = useState({ current: 0, total: 0, status: '' });

  if (!isOpen) return null;

  const sanitizeLoop = (l: Record<string, unknown>, index: number): Loop => ({
    loop_id: (l.loop_id as number) || (l.loop_number as number) || (index + 1),
    concept: (l.concept as string) || 'Undefined Concept',
    football_analogy: (l.football_analogy as string) || 'TBD',
    theory_markdown: (l.theory_markdown as string) || (l.theory_focus as string) || 'Content pending generation...',
    drill_markdown: (l.drill_markdown as string) || (l.code_challenge_objective as string) || 'Challenge pending...',
    initial_code: (l.initial_code as string) || 'import numpy as np\n# TODO: Implement',
    expected_output_description: (l.expected_output_description as string) || 'TBD',
    interview_question: (l.interview_question as string) || (l.interview_question_topic as string) || 'TBD',
    widget_requirement: (l.widget_requirement as string) || (l.widget_trigger as string) || null,
    ...l
  } as Loop);

  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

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

  const handleSubmit = async () => {
    try {
      setIsBuilding(true);
      setError('');
      
      const parsed = JSON.parse(jsonInput);
      
      if (!parsed.day || !parsed.topic || !Array.isArray(parsed.loops)) {
        throw new Error('Invalid Day JSON structure. Must have day, topic, and loops.');
      }

      const totalLoops = parsed.loops.length;
      setProgressInfo({ current: 0, total: totalLoops });

      const dayId = `day-${parsed.day}-${Date.now()}`;
      const folderId = curriculum.folders[0]?.id || null;
      
      const hydratedLoops: Loop[] = [];

      // Generate each loop one by one
      for (let i = 0; i < totalLoops; i++) {
        const loopSkeleton = sanitizeLoop(parsed.loops[i], i);
        setProgressInfo({ current: i + 1, total: totalLoops });

        try {
          // Call 1: Build the core loop (Briefing, Quiz, Drill)
          const response = await fetch('/api/build-day', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              dayBlueprint: { topic: parsed.topic }, 
              singleLoop: loopSkeleton 
            }),
          });

          if (response.ok) {
            let hydratedLoop = await response.json();
            
            // COOLDOWN after main loop generation
            setProgressInfo(prev => ({ ...prev, status: 'Cooling down (30s)...' }));
            await sleep(30000);
            
            // Call 2: Build the widget in 3 sequential/parallel steps
            const widgetRequirement = loopSkeleton.widget_requirement || loopSkeleton.concept;
            
            try {
              // Step 3A: HTML
              setProgressInfo(prev => ({ ...prev, status: 'Architecting Widget HTML...' }));
              const { content: htmlCode } = await fetchWithRetry(() => fetch('/api/build-widget', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ task: 'html', widgetRequirement }),
              }));

              // COOLDOWN after HTML
              setProgressInfo(prev => ({ ...prev, status: 'Cooling down (30s)...' }));
              await sleep(30000);

              // Step 3B: CSS
              setProgressInfo(prev => ({ ...prev, status: 'Designing Widget CSS...' }));
              const { content: cssCode } = await fetchWithRetry(() => fetch('/api/build-widget', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ task: 'css', widgetRequirement, htmlContext: htmlCode }),
              }));

              setProgressInfo(prev => ({ ...prev, status: 'Cooling down (15s)...' }));
              await sleep(15000);

              // Step 3C: JS Logic
              setProgressInfo(prev => ({ ...prev, status: 'Engineering JS Logic...' }));
              const { content: jsLogic } = await fetchWithRetry(() => fetch('/api/build-widget', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ task: 'js_logic', widgetRequirement, htmlContext: htmlCode }),
              }));

              setProgressInfo(prev => ({ ...prev, status: 'Cooling down (15s)...' }));
              await sleep(15000);

              // Step 3D: JS Viz
              setProgressInfo(prev => ({ ...prev, status: 'Synthesizing JS Visualization...' }));
              const { content: jsViz } = await fetchWithRetry(() => fetch('/api/build-widget', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                  task: 'js_viz', 
                  widgetRequirement, 
                  htmlContext: htmlCode,
                  jsLogicContext: jsLogic
                }),
              }));

              const jsCode = `${jsLogic}\n\n// --- Visualization ---\n\n${jsViz}`;

              // Step 4: Stitch with modular scripts
              const finalWidgetHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js" crossorigin="anonymous"></script>
  <script src="https://cdn.plot.ly/plotly-2.24.1.min.js" crossorigin="anonymous"></script>
  <style>
    body { display: flex; font-family: ui-sans-serif, system-ui, sans-serif; margin: 0; height: 100vh; overflow: hidden; background: #ffffff; color: #1e293b; }
    #visualization-pane { flex: 1; height: 100vh; padding: 20px; overflow-y: auto; }
    #control-pane { width: 350px; border-left: 1px solid #e2e8f0; padding: 20px; background: #f8fafc; overflow-y: auto; }
    #error-log { color: #ef4444; position: fixed; bottom: 10px; left: 10px; font-family: monospace; font-size: 11px; z-index: 9999; background: rgba(255,255,255,0.9); padding: 4px 8px; border-radius: 4px; border: 1px solid #fee2e2; }
    .math-readout { font-family: monospace; background: #f1f5f9; padding: 10px; border-radius: 6px; margin: 10px 0; font-size: 13px; border: 1px solid #e2e8f0; }
    .control-group { margin-bottom: 20px; }
    label { display: block; font-weight: bold; margin-bottom: 5px; font-size: 12px; color: #475569; }
    input[type="range"] { width: 100%; accent-color: #00b853; }
    ${cssCode}
  </style>
</head>
<body>
  ${htmlCode}
  <div id="error-log" style="display: none;"></div>
  
  <script id="logic-engine">
    try {
      ${jsLogic.replace(/<\/script>/gi, '<\\/script>')}
    } catch(err) {
      document.getElementById('error-log').style.display = 'block';
      document.getElementById('error-log').innerText = 'Logic Error: ' + err.message;
    }
  </script>

  <script id="viz-layer">
    try {
      ${jsViz.replace(/<\/script>/gi, '<\\/script>')}
    } catch(err) {
      document.getElementById('error-log').style.display = 'block';
      document.getElementById('error-log').innerText = 'Viz Error: ' + err.message;
    }
  </script>

  <script id="global-error-handler">
    window.onerror = function(msg, url, lineNo, columnNo, error) {
      const log = document.getElementById('error-log');
      log.style.display = 'block';
      log.innerText = 'Runtime Error: ' + msg + ' (Line: ' + lineNo + ')';
      return false;
    };
  </script>
</body>
</html>
              `.trim();

              hydratedLoop.widget_html = htmlCode;
              hydratedLoop.widget_css = cssCode;
              hydratedLoop.widget_js = jsCode;
              hydratedLoop.widget_js_logic = jsLogic;
              hydratedLoop.widget_js_viz = jsViz;
              hydratedLoop.widget_spec = finalWidgetHtml;
            } catch (widgetError) {
              console.error("Widget generation failed:", widgetError);
            }

            hydratedLoops.push(hydratedLoop);
            
            // COOLDOWN after full loop completion
            if (i < totalLoops - 1) {
              setProgressInfo(prev => ({ ...prev, status: 'Final cooldown before next loop (30s)...' }));
              await sleep(30000);
            }
          } else {
            console.warn(`Hydration failed for loop ${i + 1}, using skeleton.`);
            hydratedLoops.push(loopSkeleton);
          }
        } catch (e) {
          console.error(`Hydration error for loop ${i + 1}:`, e);
          hydratedLoops.push(loopSkeleton);
        }
      }

      const finalDay: DayBlueprint = {
        id: dayId,
        folderId,
        ...parsed,
        loops: hydratedLoops
      };

      const newCurriculum = {
        ...curriculum,
        days: [...curriculum.days, finalDay]
      };

      await updateCurriculum(newCurriculum);
      onClose();
      setJsonInput('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to parse JSON');
    } finally {
      setIsBuilding(false);
      setProgressInfo({ current: 0, total: 0 });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-border flex items-center justify-between">
          <h2 className="text-xl font-bold text-deep-slate flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-pitch-green" />
            Import & Tactical Builder
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="p-6 flex-1 overflow-y-auto space-y-4">
          {!isBuilding ? (
            <>
              <p className="text-sm text-slate-600">
                Paste the blueprint. Our <strong>Sequential Builder</strong> will generate each tactical loop one by one to ensure maximum reliability and depth.
              </p>
              
              <textarea
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder='{ "day": 3, "topic": "...", "loops": [...] }'
                className="w-full h-96 p-4 font-mono text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-pitch-green focus:border-transparent outline-none resize-none bg-slate-50"
              />
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 space-y-6">
              <div className="relative">
                <div className="w-24 h-24 border-4 border-slate-100 border-t-pitch-green rounded-full animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-sm font-black text-pitch-green">
                    {Math.round((progressInfo.current / progressInfo.total) * 100)}%
                  </span>
                </div>
              </div>
              <div className="text-center">
                <h3 className="text-lg font-bold text-deep-slate uppercase tracking-tighter">
                  Hydrating Tactical Loop {progressInfo.current} / {progressInfo.total}
                </h3>
                <p className="text-xs text-slate-500 mt-2 font-black uppercase tracking-widest text-pitch-green">
                  {progressInfo.status || 'Processing tactical expansion...'}
                </p>
                <p className="text-[10px] text-slate-400 mt-1 font-medium">Stabilizing LLM Context via Sequential Deployment</p>
                <div className="mt-6 flex gap-1 justify-center">
                  {Array.from({ length: progressInfo.total }).map((_, i) => (
                    <div 
                      key={i} 
                      className={cn(
                        "w-2 h-2 rounded-full transition-all duration-500",
                        i < progressInfo.current ? "bg-pitch-green scale-110" : "bg-slate-200"
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-md">
              {error}
            </div>
          )}
        </div>

        {!isBuilding && (
          <div className="p-6 border-t border-border flex justify-end gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 rounded-md transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              className="px-6 py-2 text-sm font-semibold text-white bg-pitch-green hover:bg-pitch-green/90 rounded-md shadow-lg shadow-pitch-green/20 transition-all flex items-center gap-2"
            >
              START SEQUENTIAL BUILD
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
