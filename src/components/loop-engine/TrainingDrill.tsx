'use client';

import React, { useState, useMemo } from 'react';
import Editor from '@monaco-editor/react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Loop } from '@/types';
import { useCourseStore } from '@/store/useCourseStore';
import { Play, CheckCircle, Loader2, Send } from 'lucide-react';
import { clsx } from 'clsx';
import { sanitizeLLMJSON } from '@/app/api/utils';

interface TrainingDrillProps {
  loop: Loop;
  onComplete: () => void;
}

export function TrainingDrill({ loop, onComplete }: TrainingDrillProps) {
  const [code, setCode] = useState(loop.initial_code);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState<{ status: string; feedback_markdown: string; interview_question: string | null } | null>(null);
  const [interviewAnswer, setInterviewAnswer] = useState('');
  const [isInterviewSubmitted, setIsInterviewSubmitted] = useState(false);
  
  const { completeLoop, progress } = useCourseStore();

  // Robust Parsing for technical_briefing and expected_outcome
  const parsedDrillData = useMemo(() => {
    const rawMarkdown = loop.drill_markdown;
    const rawOutcome = loop.expected_output_description;

    try {
      // Check if it's a JSON string or contains JSON-like content
      const sanitized = sanitizeLLMJSON(rawMarkdown);
      if (sanitized.trim().startsWith('{')) {
        const parsed = JSON.parse(sanitized);
        
        // Handle potential array hallucination for outcome
        const outcomeText = Array.isArray(parsed.expected_outcome) 
          ? '- ' + parsed.expected_outcome.join('\n- ') 
          : (parsed.expected_outcome || rawOutcome);

        return {
          briefing: parsed.technical_briefing || "No briefing provided.",
          outcome: outcomeText || "No hints provided."
        };
      }
    } catch {
      console.error("JSON Parsing failed in TrainingDrill");
      // Do NOT set raw text if it looks like failed JSON. 
      if (rawMarkdown.trim().startsWith('{')) {
        return {
          briefing: "Error parsing technical briefing. Please regenerate the day.",
          outcome: "Error parsing expected outcome."
        };
      }
    }

    return {
      briefing: rawMarkdown,
      outcome: rawOutcome
    };
  }, [loop.drill_markdown, loop.expected_output_description]);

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

      if (result.status === 'PASS') {
        // We don't complete the loop yet, wait for interview
      }
    } catch (error) {
      console.error('Evaluation failed:', error);
      setEvaluationResult({ 
        status: 'FAIL', 
        feedback_markdown: 'Connection to Local LLM failed. Ensure Ollama is running.',
        interview_question: null 
      });
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleCompleteLoop = () => {
    completeLoop(progress.activeDayId, loop.loop_id);
    onComplete();
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xl h-[700px]">
        <div className="flex flex-col h-full border-r border-slate-200 overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center shrink-0">
            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Technical Briefing</span>
          </div>
          <div className="flex-1 overflow-y-auto p-6 prose prose-slate max-w-none prose-pre:bg-transparent prose-pre:p-0">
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
                      className="rounded-lg border border-slate-800 !my-6 shadow-sm"
                    >
                      {String(children).replace(/\n$/, '')}
                    </SyntaxHighlighter>
                  ) : (
                    <code className={clsx(className, "bg-slate-100 px-1 py-0.5 rounded text-slate-900")} {...rest}>
                      {children}
                    </code>
                  );
                }
              }}
            >
              {parsedDrillData.briefing}
            </ReactMarkdown>
            <div className="mt-8 p-4 bg-blue-50 border border-blue-100 rounded-lg">
              <h5 className="text-xs font-bold text-blue-600 uppercase mb-2">Expected Outcome</h5>
              <div className="text-sm text-blue-800 italic prose prose-sm prose-blue max-w-none">
                <ReactMarkdown 
                  remarkPlugins={[remarkMath, remarkGfm]} 
                  rehypePlugins={[rehypeKatex]}
                >
                  {typeof parsedDrillData.outcome === 'string' ? parsedDrillData.outcome : JSON.stringify(parsedDrillData.outcome)}
                </ReactMarkdown>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col h-full bg-[#1e1e1e] overflow-hidden">
          <div className="p-4 bg-[#252526] border-b border-[#333] flex justify-between items-center shrink-0">
            <span className="text-xs font-bold text-slate-400 uppercase">drill_execution.py</span>
            <div className="flex items-center gap-2">
              {evaluationResult && (
                <span className={clsx(
                  "text-[10px] font-bold px-2 py-0.5 rounded uppercase",
                  evaluationResult.status === 'PASS' ? "bg-pitch-green/20 text-pitch-green" : "bg-red-500/20 text-red-400"
                )}>
                  {evaluationResult.status}
                </span>
              )}
            </div>
          </div>
          <div className="flex-1 overflow-hidden relative">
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
                automaticLayout: true,
              }}
            />
          </div>
          <div className="p-4 bg-[#252526] border-t border-[#333] flex items-center justify-between gap-4 shrink-0">
            <div className="flex-1 overflow-hidden">
               {evaluationResult && (
                 <p className={clsx(
                   "text-xs truncate font-mono",
                   evaluationResult.status === 'PASS' ? "text-pitch-green" : "text-red-400"
                 )}>
                   {evaluationResult.status === 'PASS' ? "Code verified successfully." : "Execution failed. Check console for details."}
                 </p>
               )}
            </div>
            {(!evaluationResult || evaluationResult.status !== 'PASS') && (
              <button
                onClick={handleSubmit}
                disabled={isEvaluating}
                className={clsx(
                  "flex items-center gap-2 px-6 py-2 rounded-md font-black text-sm transition-all",
                  isEvaluating 
                    ? "bg-slate-700 text-slate-400 cursor-not-allowed" 
                    : "bg-white text-deep-slate hover:bg-slate-100"
                )}
              >
                {isEvaluating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> EVALUATING...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" /> SUBMIT FOR GRADING
                  </>
                )}
              </button>
            )}
            {evaluationResult?.status === 'PASS' && (
              <div className="flex items-center gap-2 px-4 py-2 bg-pitch-green/10 text-pitch-green rounded-md font-black text-xs uppercase">
                <CheckCircle className="w-4 h-4" /> Code Verified
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Logs/Console Area */}
      {(!evaluationResult || evaluationResult.status !== 'PASS') && (
        <div className="bg-deep-slate rounded-xl p-6 border border-slate-800 shadow-2xl">
          <div className="flex items-center justify-between mb-4 border-b border-slate-700 pb-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Execution Logs / System Console</span>
            <div className="flex gap-1">
              <div className="w-2 h-2 rounded-full bg-red-500/50" />
              <div className="w-2 h-2 rounded-full bg-yellow-500/50" />
              <div className="w-2 h-2 rounded-full bg-green-500/50" />
            </div>
          </div>
          <div className="font-mono text-sm space-y-2">
            <div className="text-slate-500">Ready for execution...</div>
            {isEvaluating && <div className="text-pitch-green animate-pulse">Running local evaluation via Ollama (gemma4:31b-cloud)...</div>}
            {evaluationResult && (
              <div className={clsx(
                "p-4 rounded-lg bg-black/40 border border-white/5",
                evaluationResult.status === 'PASS' ? "border-l-4 border-l-pitch-green text-pitch-green" : "border-l-4 border-l-red-500 text-slate-300"
              )}>
                <div className="font-bold mb-2 text-red-400">
                  {evaluationResult.status === 'PASS' ? "[SUCCESS]" : "[FAILURE]"}
                </div>
                <div className="prose prose-invert prose-sm max-w-none prose-pre:bg-[#1e1e1e] prose-pre:border prose-pre:border-slate-800">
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
                            className="rounded-md !my-4 !bg-[#1e1e1e]"
                          >
                            {String(children).replace(/\n$/, '')}
                          </SyntaxHighlighter>
                        ) : (
                          <code className={clsx(className, "bg-white/10 px-1 py-0.5 rounded")} {...rest}>
                            {children}
                          </code>
                        );
                      }
                    }}
                  >
                    {evaluationResult.feedback_markdown}
                  </ReactMarkdown>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Interview Post-Mortem */}
      {evaluationResult?.status === 'PASS' && evaluationResult.interview_question && (
        <div className="bg-white border-2 border-pitch-green rounded-xl p-8 shadow-xl animate-in slide-in-from-bottom-4 duration-700">
           <div className="flex flex-col gap-6">
              <div className="flex items-start gap-6">
                <div className="w-16 h-16 rounded-full bg-slate-100 border-2 border-pitch-green flex items-center justify-center shrink-0">
                  <span className="text-2xl">👔</span>
                </div>
                <div className="flex-1">
                  <span className="text-[10px] font-black text-pitch-green uppercase tracking-widest bg-pitch-green/10 px-2 py-1 rounded">Senior Engineer Interview Phase</span>
                  <h4 className="mt-4 text-xl font-bold text-deep-slate italic leading-relaxed">
                    &ldquo;{evaluationResult.interview_question}&rdquo;
                  </h4>
                </div>
              </div>

              {!isInterviewSubmitted ? (
                <div className="space-y-4">
                  <textarea
                    value={interviewAnswer}
                    onChange={(e) => setInterviewAnswer(e.target.value)}
                    placeholder="Provide your high-level architectural reasoning here..."
                    className="w-full h-32 p-4 border border-slate-200 rounded-lg focus:ring-2 focus:ring-pitch-green focus:border-transparent outline-none resize-none bg-slate-50 text-sm"
                  />
                  <div className="flex justify-end">
                    <button
                      onClick={() => setIsInterviewSubmitted(true)}
                      disabled={interviewAnswer.length < 10}
                      className="flex items-center gap-2 px-8 py-3 bg-deep-slate text-white rounded-lg font-black text-sm uppercase hover:bg-slate-800 disabled:opacity-50 transition-all shadow-lg"
                    >
                      SUBMIT INTERVIEW RESPONSE <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6 animate-in fade-in duration-500">
                   <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
                      <h5 className="text-[10px] font-black text-slate-400 uppercase mb-2">Your Response</h5>
                      <p className="text-slate-600 text-sm italic">&ldquo;{interviewAnswer}&rdquo;</p>
                   </div>
                   <div className="flex justify-center">
                      <button
                        onClick={handleCompleteLoop}
                        className="group flex items-center gap-3 px-12 py-4 bg-pitch-green text-white rounded-full font-black text-lg uppercase hover:scale-105 active:scale-95 transition-all shadow-xl shadow-pitch-green/20"
                      >
                        MASTER LOOP COMPLETED <CheckCircle className="w-6 h-6 group-hover:rotate-12 transition-transform" />
                      </button>
                   </div>
                </div>
              )}
           </div>
        </div>
      )}
    </div>
  );
}
