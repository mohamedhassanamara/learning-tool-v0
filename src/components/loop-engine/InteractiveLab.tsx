'use client';

import React from 'react';
import { Loop } from '@/types';
import { Play, Zap, Info, Loader2 } from 'lucide-react';

interface InteractiveLabProps {
  loop: Loop;
  onComplete: () => void;
}

export function InteractiveLab({ loop, onComplete }: InteractiveLabProps) {
  const rawHtml = loop.widget_spec;

  // Regex Stripper: Clean markdown artifacts from LLM response
  const widgetHtml = React.useMemo(() => {
    if (!rawHtml) return '';
    return rawHtml
      .replace(/```html\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();
  }, [rawHtml]);

  if (!widgetHtml) {
    return (
      <div className="flex flex-col items-center justify-center h-[600px] p-20 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
         <Loader2 className="w-12 h-12 text-slate-300 mb-4 animate-spin" />
         <h4 className="text-xl font-bold text-slate-400 uppercase">Generating Lab Sandbox</h4>
         <p className="text-slate-400 mt-2 text-center max-w-md">The AI Architect is crafting your custom interactive simulation. This will only take a moment...</p>
         <button onClick={onComplete} className="mt-6 px-8 py-3 bg-deep-slate text-white rounded-lg font-black text-sm uppercase">Skip to Drill</button>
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
