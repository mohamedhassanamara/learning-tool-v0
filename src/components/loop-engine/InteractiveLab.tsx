'use client';

import React, { useState, useMemo } from 'react';
import { Loop } from '@/types';
import { Microscope, Play, Settings2, Activity, Info, Zap } from 'lucide-react';
import { clsx } from 'clsx';

interface InteractiveLabProps {
  loop: Loop;
  onComplete: () => void;
}

interface DynamicControl {
  type: 'slider' | 'toggle';
  label: string;
  variable: string;
  min?: number;
  max?: number;
  step?: number;
}

interface DynamicWidgetConfig {
  widgetTitle: string;
  educationalGoal: string;
  controls: DynamicControl[];
  visualizationLogic: string;
}

export function InteractiveLab({ loop, onComplete }: InteractiveLabProps) {
  const parseDynamicSpec = (spec?: string) => {
    if (!spec) return null;
    
    try {
      // Parse <GenerateWidget ...> tag
      const match = spec.match(/<GenerateWidget[^>]*>([\s\S]*?)<\/GenerateWidget>/);
      if (!match) return null;

      const innerContent = match[1];
      const jsonMatch = innerContent.match(/```json([\s\S]*?)```/);
      if (!jsonMatch) return null;

      return JSON.parse(jsonMatch[1].trim()) as DynamicWidgetConfig;
    } catch (e) {
      console.error("Failed to parse dynamic widget spec:", e);
      return null;
    }
  };

  const config = useMemo(() => parseDynamicSpec(loop.widget_spec), [loop.widget_spec]);

  // Initial state for dynamic variables
  const [variables, setVariables] = useState<Record<string, any>>(() => {
    const initial: Record<string, any> = {};
    config?.controls.forEach(c => {
      if (c.type === 'slider') initial[c.variable] = c.min ?? 0;
      if (c.type === 'toggle') initial[c.variable] = false;
    });
    return initial;
  });

  const handleUpdate = (variable: string, value: any) => {
    setVariables(prev => ({ ...prev, [variable]: value }));
  };

  if (!config) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-20 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
         <Microscope className="w-12 h-12 text-slate-300 mb-4" />
         <h4 className="text-xl font-bold text-slate-400 uppercase">Dynamic Lab Unavailable</h4>
         <p className="text-slate-400 mt-2">The AI Architect is preparing the interactive specification...</p>
         <button onClick={onComplete} className="mt-6 px-8 py-3 bg-deep-slate text-white rounded-lg font-black text-sm uppercase">Skip to Drill</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 w-full animate-in fade-in zoom-in-95 duration-500">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-pitch-green/10 rounded-lg flex items-center justify-center">
            <Zap className="w-5 h-5 text-pitch-green" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-deep-slate">{config.widgetTitle}</h3>
            <p className="text-xs text-slate-500 font-medium">{config.educationalGoal}</p>
          </div>
        </div>
        
        <button
          onClick={onComplete}
          className="flex items-center gap-2 px-6 py-2 bg-deep-slate text-white rounded-md font-black text-sm hover:bg-slate-800 transition-all shadow-lg"
        >
          PROCEED TO TRAINING DRILL <Play className="w-4 h-4 fill-white" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-[500px]">
        {/* Controls Panel */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
              <Settings2 className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-black text-slate-500 uppercase tracking-widest text-pitch-green">Tactical Controls</span>
            </div>

            <div className="space-y-6">
              {config.controls.map((c, i) => (
                <div key={i} className="space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-600 uppercase">{c.label}</label>
                    <span className="text-xs font-mono font-bold text-pitch-green bg-pitch-green/10 px-2 py-0.5 rounded">
                      {variables[c.variable]?.toString()}
                    </span>
                  </div>
                  {c.type === 'slider' ? (
                    <input 
                      type="range"
                      min={c.min}
                      max={c.max}
                      step={c.step}
                      value={variables[c.variable] || 0}
                      onChange={(e) => handleUpdate(c.variable, parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-pitch-green"
                    />
                  ) : (
                    <button 
                      onClick={() => handleUpdate(c.variable, !variables[c.variable])}
                      className={clsx(
                        "w-full py-2 rounded-md border-2 transition-all font-bold text-xs uppercase",
                        variables[c.variable] ? "bg-pitch-green border-pitch-green text-white" : "border-slate-100 text-slate-400"
                      )}
                    >
                      {variables[c.variable] ? 'Enabled' : 'Disabled'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Visualization Canvas */}
        <div className="lg:col-span-2 bg-slate-900 rounded-xl p-8 shadow-2xl flex flex-col relative overflow-hidden group">
           <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <Activity className="w-40 h-40 text-pitch-green" />
           </div>

           <div className="relative z-10 flex flex-col h-full">
              <div className="flex items-center gap-2 mb-8">
                <div className="w-2 h-2 rounded-full bg-pitch-green animate-pulse" />
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Neural Engine Simulation</span>
              </div>

              <div className="flex-1 flex flex-col justify-center items-center text-center space-y-8">
                 <div className="space-y-4 max-w-md">
                    <h4 className="text-2xl font-black text-white uppercase tracking-tighter">Visualization Engine</h4>
                    <p className="text-sm text-slate-400 leading-relaxed italic">
                      "{config.visualizationLogic}"
                    </p>
                 </div>

                 <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
                    {Object.entries(variables).map(([key, val], i) => (
                      <div key={i} className="p-4 bg-white/5 border border-white/10 rounded-lg animate-in zoom-in-90 duration-300">
                         <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">{key}</p>
                         <p className="text-xl font-black text-pitch-green tabular-nums">{val}</p>
                      </div>
                    ))}
                 </div>
              </div>

              <div className="mt-auto p-4 bg-white/5 border border-white/10 rounded-lg flex items-start gap-3">
                 <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                 <p className="text-[11px] text-slate-400 leading-relaxed">
                   This interactive lab is dynamically generated by the LLM. The controls on the left update the state variables in real-time, simulating the mathematical concept described in the tactical briefing.
                 </p>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
