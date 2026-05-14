'use client';

import React, { useState, useMemo } from 'react';
import { Loop } from '@/types';
import { Microscope, Play, Settings2, BarChart3, Info } from 'lucide-react';
import { clsx } from 'clsx';

interface InteractiveLabProps {
  loop: Loop;
  onComplete: () => void;
}

interface WidgetControl {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

interface WidgetMetric {
  label: string;
  formula: string;
}

interface WidgetChart {
  type: 'bar' | 'line';
  xAxisLabel: string;
  yAxisLabel: string;
  dataFormula: string;
}

interface WidgetConfig {
  title: string;
  description: string;
  controls: WidgetControl[];
  metrics: WidgetMetric[];
  chart?: WidgetChart;
}

export function InteractiveLab({ loop, onComplete }: InteractiveLabProps) {
  const parseWidgetSpec = (spec?: string) => {
    if (!spec) return null;
    try {
      const match = spec.match(/<GenerateWidget[^>]*>([\s\S]*?)<\/GenerateWidget>/);
      if (!match) return null;
      const innerContent = match[1];
      const jsonMatch = innerContent.match(/```json([\s\S]*?)```/);
      if (!jsonMatch) return null;
      return JSON.parse(jsonMatch[1].trim()) as WidgetConfig;
    } catch (e) {
      console.error("Failed to parse widget spec:", e);
      return null;
    }
  };

  const widgetConfig = useMemo(() => parseWidgetSpec(loop.widget_spec), [loop.widget_spec]);
  
  // Initialize state with default values
  const [controlValues, setControlValues] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    if (widgetConfig?.controls) {
      widgetConfig.controls.forEach(c => {
        if (c && c.id) {
          initial[c.id] = c.defaultValue ?? 0;
        }
      });
    }
    return initial;
  });

  const handleControlChange = (id: string, value: number) => {
    setControlValues(prev => ({ ...prev, [id]: value }));
  };

  const evaluateFormula = (formula: string, values: Record<string, number>) => {
    if (!formula) return 0;
    try {
      // Create a function that takes the control keys as arguments
      const keys = Object.keys(values);
      const vals = Object.values(values);
      const fn = new Function(...keys, `return ${formula}`);
      return fn(...vals);
    } catch (e) {
      console.error("Formula evaluation failed:", formula, e);
      return 0;
    }
  };

  const metrics = useMemo(() => {
    return (widgetConfig?.metrics || []).map(m => ({
      label: m.label || 'Metric',
      value: evaluateFormula(m.formula, controlValues)
    }));
  }, [widgetConfig, controlValues]);

  const chartData = useMemo(() => {
    if (!widgetConfig?.chart?.dataFormula) return [];
    const rawData = evaluateFormula(widgetConfig.chart.dataFormula, controlValues);
    return Array.isArray(rawData) ? rawData : [];
  }, [widgetConfig, controlValues]);

  if (!widgetConfig) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-20 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
         <Microscope className="w-12 h-12 text-slate-300 mb-4" />
         <h4 className="text-xl font-bold text-slate-400 uppercase">Interactive Lab Unavailable</h4>
         <p className="text-slate-400 mt-2">No custom widget found for this loop concept.</p>
         <button onClick={onComplete} className="mt-6 px-8 py-3 bg-deep-slate text-white rounded-lg font-black text-sm uppercase">Proceed to Drill</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 w-full animate-in fade-in zoom-in-95 duration-500">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-pitch-green/10 rounded-lg flex items-center justify-center">
            <Microscope className="w-5 h-5 text-pitch-green" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-deep-slate">{widgetConfig.title || 'Interactive Lab'}</h3>
            <p className="text-xs text-slate-500">{widgetConfig.description || 'Dynamic concept simulation'}</p>
          </div>
        </div>
        
        <button
          onClick={onComplete}
          className="flex items-center gap-2 px-6 py-2 bg-deep-slate text-white rounded-md font-black text-sm hover:bg-slate-800 transition-all shadow-lg"
        >
          PROCEED TO TRAINING DRILL <Play className="w-4 h-4 fill-white" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-[600px]">
        {/* Left Panel: Controls */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
              <Settings2 className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-black text-slate-500 uppercase tracking-widest">Tactical Adjustments</span>
            </div>
            
            <div className="space-y-6">
              {(widgetConfig.controls || []).map((control) => (
                <div key={control.id} className="space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-600 uppercase tracking-tight">{control.label}</label>
                    <span className="text-xs font-mono font-bold text-pitch-green bg-pitch-green/10 px-2 py-0.5 rounded">
                      {controlValues[control.id] ?? control.defaultValue ?? 0}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={control.min ?? 0}
                    max={control.max ?? 100}
                    step={control.step ?? 1}
                    value={controlValues[control.id] ?? control.defaultValue ?? 0}
                    onChange={(e) => handleControlChange(control.id, parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-pitch-green"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                    <span>{control.min ?? 0}</span>
                    <span>{control.max ?? 100}</span>
                  </div>
                </div>
              ))}
              {(!widgetConfig.controls || widgetConfig.controls.length === 0) && (
                <p className="text-xs text-slate-400 italic">No manual controls defined.</p>
              )}
            </div>
          </div>

          <div className="bg-deep-slate rounded-xl p-6 text-white shadow-xl">
            <div className="flex items-center gap-2 mb-6 border-b border-slate-700 pb-4">
              <BarChart3 className="w-4 h-4 text-pitch-green" />
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Live Metrics</span>
            </div>
            <div className="grid grid-cols-1 gap-4">
              {metrics.map((metric, i) => (
                <div key={i} className="p-4 bg-white/5 rounded-lg border border-white/10">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">{metric.label}</p>
                  <p className="text-2xl font-black text-pitch-green tabular-nums">
                    {typeof metric.value === 'number' ? metric.value.toLocaleString(undefined, { maximumFractionDigits: 2 }) : metric.value}
                  </p>
                </div>
              ))}
              {metrics.length === 0 && (
                <p className="text-xs text-slate-500 italic">No live metrics available.</p>
              )}
            </div>
          </div>
        </div>

        {/* Main Panel: Visualization */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-8 shadow-sm flex flex-col relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Microscope className="w-32 h-32 text-slate-400" />
          </div>

          <div className="relative z-10 flex flex-col h-full">
            <div className="flex items-center gap-2 mb-8">
              <div className="w-2 h-2 rounded-full bg-pitch-green animate-pulse" />
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Dynamic Simulation Active</span>
            </div>

            {widgetConfig.chart && chartData.length > 0 ? (
              <div className="flex-1 flex flex-col">
                <div className="flex-1 relative mt-4 mb-8">
                   {/* Simple SVG Chart */}
                   <svg className="w-full h-full" viewBox="0 0 400 200" preserveAspectRatio="none">
                      {/* Grid Lines */}
                      <line x1="0" y1="0" x2="0" y2="200" stroke="#f1f5f9" strokeWidth="2" />
                      <line x1="0" y1="200" x2="400" y2="200" stroke="#f1f5f9" strokeWidth="2" />
                      
                      {widgetConfig.chart.type === 'line' ? (
                        <polyline
                          fill="none"
                          stroke="#00b853"
                          strokeWidth="3"
                          strokeLinejoin="round"
                          points={chartData.map((d: any, i: number) => {
                            const x = (i / (Math.max(chartData.length - 1, 1))) * 400;
                            // Normalize y between 0 and 200
                            const maxY = Math.max(...chartData.map((p: any) => p.y), 1);
                            const y = 200 - (d.y / maxY) * 180;
                            return `${x},${y}`;
                          }).join(' ')}
                          className="transition-all duration-300"
                        />
                      ) : (
                        chartData.map((d: any, i: number) => {
                          const barWidth = 400 / chartData.length;
                          const x = i * barWidth + barWidth * 0.1;
                          const maxY = Math.max(...chartData.map((p: any) => p.y), 1);
                          const h = (d.y / maxY) * 180;
                          return (
                            <rect
                              key={i}
                              x={x}
                              y={200 - h}
                              width={barWidth * 0.8}
                              height={h}
                              fill="#00b853"
                              rx="2"
                              className="transition-all duration-300 hover:fill-deep-slate"
                            />
                          );
                        })
                      )}
                   </svg>
                   
                   {/* Labels */}
                   <div className="absolute -bottom-6 left-0 w-full flex justify-between text-[10px] text-slate-400 font-bold uppercase tracking-tight">
                      <span>{widgetConfig.chart.xAxisLabel || 'X Axis'}</span>
                   </div>
                   <div className="absolute -left-8 top-1/2 -rotate-90 text-[10px] text-slate-400 font-bold uppercase tracking-tight">
                      {widgetConfig.chart.yAxisLabel || 'Y Axis'}
                   </div>
                </div>

                <div className="mt-auto p-4 bg-slate-50 border border-slate-100 rounded-lg flex items-start gap-3">
                   <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                   <p className="text-[11px] text-slate-500 leading-relaxed italic">
                     This tactical simulation is driven by real-time mathematical formulas provided by the curriculum engine. Adjust the controls to see how variables impact the model's output.
                   </p>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center border-2 border-dashed border-slate-100 rounded-2xl">
                <p className="text-slate-300 font-bold italic">
                   {widgetConfig.chart ? 'Chart Data Initializing...' : 'Visualization Engine Initializing...'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
