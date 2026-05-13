'use client';

import React from 'react';
import { Loop } from '@/types';
import { Microscope, Play } from 'lucide-react';

interface InteractiveLabProps {
  loop: Loop;
  onComplete: () => void;
}

export function InteractiveLab({ loop, onComplete }: InteractiveLabProps) {
  return (
    <div className="flex flex-col gap-6 w-full animate-in fade-in zoom-in-95 duration-500">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-pitch-green/10 rounded-lg flex items-center justify-center">
            <Microscope className="w-5 h-5 text-pitch-green" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-deep-slate">Interactive Tactical Lab</h3>
            <p className="text-xs text-slate-500">High-fidelity visualization for: {loop.concept}</p>
          </div>
        </div>
        
        <button
          onClick={onComplete}
          className="flex items-center gap-2 px-6 py-2 bg-deep-slate text-white rounded-md font-black text-sm hover:bg-slate-800 transition-all shadow-lg"
        >
          PROCEED TO TRAINING DRILL <Play className="w-4 h-4 fill-white" />
        </button>
      </div>

      <div className="w-full min-h-[600px] bg-slate-50 border border-slate-200 rounded-2xl shadow-inner relative overflow-hidden flex items-center justify-center">
        {/* Component Registry Placeholder */}
        <div className="text-center p-12">
           <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-slate-100 border-4 border-white shadow-sm mb-6">
              <span className="text-2xl font-black text-slate-300">{loop.widget_trigger || 'GEN'}</span>
           </div>
           <h4 className="text-xl font-black text-slate-400 uppercase tracking-tighter">
             Widget Registry: {loop.widget_trigger || 'Standard Visualizer'}
           </h4>
           <p className="max-w-md mx-auto mt-2 text-sm text-slate-400 font-medium">
             This full-width canvas is isolated from the theory text to ensure maximum rendering performance for complex SVG/Canvas football analytics.
           </p>
        </div>
        
        {/* In a real implementation, we would use a dynamic loader here:
            <WidgetRegistry trigger={loop.widget_trigger} />
        */}
      </div>
    </div>
  );
}
