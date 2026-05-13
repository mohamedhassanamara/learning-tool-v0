'use client';

import React from 'react';

// Example Widget: Tensor Shape Explorer
const TensorExplorer = () => (
  <div className="p-6 bg-slate-900 rounded-lg text-white font-mono text-xs">
    <div className="flex justify-between mb-4 border-b border-slate-700 pb-2">
      <span className="text-pitch-green font-bold">TENSOR_EXPLORER_V1</span>
      <span className="text-slate-500">Live Simulation</span>
    </div>
    <div className="grid grid-cols-3 gap-2 text-center">
      {[...Array(9)].map((_, i) => (
        <div key={i} className="aspect-square bg-slate-800 rounded flex items-center justify-center border border-slate-700 hover:border-pitch-green transition-colors cursor-pointer">
          {Math.floor(Math.random() * 10)}
        </div>
      ))}
    </div>
    <div className="mt-4 text-[10px] text-slate-400">
      Shape: (3, 3) | Dtype: float32 | Device: CPU
    </div>
  </div>
);

const WIDGETS: Record<string, React.FC> = {
  'tensor_explorer': TensorExplorer,
};

interface WidgetRegistryProps {
  trigger?: string;
}

export function WidgetRegistry({ trigger }: WidgetRegistryProps) {
  if (!trigger || !WIDGETS[trigger]) return null;

  const Widget = WIDGETS[trigger];

  return (
    <div className="mt-6 border-2 border-pitch-green rounded-xl p-1 bg-white shadow-lg overflow-hidden">
      <div className="px-3 py-1 bg-pitch-green text-[10px] font-black text-white uppercase tracking-widest w-fit rounded-br-lg">
        Interactive Simulation
      </div>
      <div className="p-4">
        <Widget />
      </div>
    </div>
  );
}
