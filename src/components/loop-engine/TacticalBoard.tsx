'use client';

import React, { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import mermaid from 'mermaid';
import { Loop } from '@/types';
import { ChevronRight } from 'lucide-react';
import { WidgetRegistry } from './WidgetRegistry';

mermaid.initialize({
  startOnLoad: true,
  theme: 'base',
  themeVariables: {
    primaryColor: '#00b853',
    primaryTextColor: '#fff',
    lineColor: '#1e293b',
    secondaryColor: '#f8fafc',
    tertiaryColor: '#fff',
  }
});

interface MermaidProps {
  chart: string;
}

const Mermaid: React.FC<MermaidProps> = ({ chart }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current) {
      mermaid.contentLoaded();
      mermaid.render('mermaid-svg', chart).then((res) => {
        if (ref.current) {
          ref.current.innerHTML = res.svg;
        }
      });
    }
  }, [chart]);

  return <div key={chart} ref={ref} className="flex justify-center p-8 bg-slate-50 rounded-xl border border-slate-100 my-6" />;
};

interface TacticalBoardProps {
  loop: Loop;
  onComplete: () => void;
}

export function TacticalBoard({ loop, onComplete }: TacticalBoardProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
      <div className="concept-card prose prose-slate max-w-none prose-headings:text-deep-slate prose-headings:font-black prose-headings:uppercase prose-headings:tracking-tight">
        <ReactMarkdown 
          remarkPlugins={[remarkMath]} 
          rehypePlugins={[rehypeKatex]}
        >
          {loop.theory_markdown}
        </ReactMarkdown>
        
        <WidgetRegistry trigger={loop.widget_trigger} />
        
        <div className="mt-12 flex justify-end">
          <button
            onClick={onComplete}
            className="flex items-center gap-2 px-8 py-3 bg-pitch-green text-white font-black rounded-lg hover:bg-[#00a349] transition-all shadow-md active:transform active:scale-95"
          >
            COMMENCE DRILL <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Visual Tactical Blueprint</h4>
        {loop.requires_mermaid && loop.mermaid_code ? (
          <Mermaid chart={loop.mermaid_code} />
        ) : (
          <div className="h-full flex items-center justify-center bg-slate-50 border border-dashed border-slate-200 rounded-xl text-slate-400 text-sm italic">
            Visual aid not required for this loop
          </div>
        )}
      </div>
    </div>
  );
}
