'use client';

import React, { useState } from 'react';
import Editor from '@monaco-editor/react';
import ReactMarkdown from 'react-markdown';
import { Loop } from '@/types';
import { useCourseStore } from '@/store/useCourseStore';
import { Play, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { clsx } from 'clsx';

interface TrainingDrillProps {
  loop: Loop;
  onComplete: () => void;
}

export function TrainingDrill({ loop, onComplete }: TrainingDrillProps) {
  const [code, setCode] = useState(loop.initial_code);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState<{ pass: boolean; feedback: string } | null>(null);
  const { completeLoop, progress } = useCourseStore();

  const handleSubmit = async () => {
    setIsEvaluating(true);
    setEvaluationResult(null);

    try {
      const response = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          loopContext: loop,
        }),
      });

      const result = await response.json();
      setEvaluationResult(result);

      if (result.pass) {
        completeLoop(progress.activeDay, loop.loop_id);
      }
    } catch (error) {
      console.error('Evaluation failed:', error);
      setEvaluationResult({ pass: false, feedback: 'Connection to Local LLM failed. Ensure Ollama is running.' });
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xl h-[600px]">
      <div className="flex flex-col h-full border-r border-slate-200">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
          <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Technical Briefing</span>
        </div>
        <div className="flex-1 overflow-y-auto p-6 prose prose-slate max-w-none">
          <ReactMarkdown>{loop.drill_markdown}</ReactMarkdown>
          <div className="mt-8 p-4 bg-blue-50 border border-blue-100 rounded-lg">
            <h5 className="text-xs font-bold text-blue-600 uppercase mb-2">Expected Outcome</h5>
            <p className="text-sm text-blue-800 italic">{loop.expected_output_description}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col h-full bg-[#1e1e1e]">
        <div className="p-4 bg-[#252526] border-b border-[#333] flex justify-between items-center">
          <span className="text-xs font-bold text-slate-400 uppercase">drill_execution.py</span>
          <div className="flex items-center gap-2">
            {evaluationResult && (
              <span className={clsx(
                "text-[10px] font-bold px-2 py-0.5 rounded uppercase",
                evaluationResult.pass ? "bg-pitch-green/20 text-pitch-green" : "bg-red-500/20 text-red-400"
              )}>
                {evaluationResult.pass ? "PASS" : "FAIL"}
              </span>
            )}
          </div>
        </div>
        <div className="flex-1">
          <Editor
            height="100%"
            defaultLanguage="python"
            theme="vs-dark"
            value={code}
            onChange={(v) => setCode(v || '')}
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              fontFamily: 'var(--font-mono)',
              padding: { top: 20 },
              scrollBeyondLastLine: false,
            }}
          />
        </div>
        <div className="p-4 bg-[#252526] border-t border-[#333] flex items-center justify-between gap-4">
          <div className="flex-1 overflow-hidden">
             {evaluationResult && (
               <p className={clsx(
                 "text-xs truncate",
                 evaluationResult.pass ? "text-pitch-green" : "text-red-400"
               )}>
                 {evaluationResult.feedback}
               </p>
             )}
          </div>
          <button
            onClick={handleSubmit}
            disabled={isEvaluating}
            className={clsx(
              "flex items-center gap-2 px-6 py-2 rounded-md font-black text-sm transition-all",
              isEvaluating 
                ? "bg-slate-700 text-slate-400 cursor-not-allowed" 
                : evaluationResult?.pass 
                  ? "bg-pitch-green text-white hover:bg-[#00a349]"
                  : "bg-white text-deep-slate hover:bg-slate-100"
            )}
          >
            {isEvaluating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> EVALUATING...
              </>
            ) : evaluationResult?.pass ? (
              <>
                <CheckCircle className="w-4 h-4" /> DRILL COMPLETED
              </>
            ) : (
              <>
                <Play className="w-4 h-4" /> SUBMIT FOR GRADING
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
