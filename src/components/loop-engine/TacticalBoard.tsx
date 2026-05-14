'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Loop } from '@/types';
import { ChevronRight } from 'lucide-react';

interface TacticalBoardProps {
  loop: Loop;
  onComplete: () => void;
}

export function TacticalBoard({ loop, onComplete }: TacticalBoardProps) {
  return (
    <div className="w-full h-full">
      <div className="concept-card prose prose-lg prose-slate max-w-none prose-headings:text-deep-slate prose-headings:font-black prose-headings:uppercase prose-headings:tracking-tight prose-pre:bg-transparent prose-pre:p-0">
        <ReactMarkdown 
          remarkPlugins={[remarkMath, remarkGfm]} 
          rehypePlugins={[rehypeKatex]}
          components={{
            code(props) {
              const { inline, className, children, ...rest } = props;
              const match = /language-(\w+)/.exec(className || '');
              return !inline && match ? (
                <SyntaxHighlighter
                  {...rest}
                  style={vscDarkPlus}
                  language={match[1]}
                  PreTag="div"
                  className="rounded-xl !p-6 !my-8 shadow-2xl border border-slate-800"
                >
                  {String(children).replace(/\n$/, '')}
                </SyntaxHighlighter>
              ) : (
                <code className={className} {...rest}>
                  {children}
                </code>
              );
            },
            table({ children }) {
              return (
                <div className="overflow-x-auto my-8 border border-slate-200 rounded-xl shadow-sm">
                  <table className="min-w-full divide-y divide-slate-200 m-0">
                    {children}
                  </table>
                </div>
              );
            },
            thead({ children }) {
              return <thead className="bg-slate-50 font-black uppercase text-[10px] tracking-widest text-slate-500">{children}</thead>;
            },
            th({ children }) {
              return <th className="px-6 py-4 text-left font-black">{children}</th>;
            },
            td({ children }) {
              return <td className="px-6 py-4 text-sm text-slate-600 border-t border-slate-100">{children}</td>;
            }
          }}
        >
          {loop.theory_markdown}
        </ReactMarkdown>
        
        <div className="mt-12 flex justify-end">
          <button
            onClick={onComplete}
            className="flex items-center gap-2 px-8 py-3 bg-pitch-green text-white font-black rounded-lg hover:bg-[#00a349] transition-all shadow-md active:transform active:scale-95"
          >
            COMMENCE DRILL <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
