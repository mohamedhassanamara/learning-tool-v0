'use client';

import React, { useState, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Loop, QuizQuestion } from '@/types';
import { CheckCircle2, XCircle, ArrowRight, Trophy, Target, Code } from 'lucide-react';
import { clsx } from 'clsx';

interface QuizProps {
  loop: Loop;
  onPass: () => void;
}

const MarkdownRenderer = ({ content, className }: { content: string; className?: string }) => (
  <div className={clsx("prose prose-slate max-w-none prose-p:m-0 prose-headings:m-0", className)}>
    <ReactMarkdown
      remarkPlugins={[remarkMath]}
      rehypePlugins={[rehypeKatex]}
    >
      {content}
    </ReactMarkdown>
  </div>
);

export function Quiz({ loop, onPass }: QuizProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  
  const questions = useMemo<QuizQuestion[]>(() => {
    const rawQuiz = loop.quiz;
    if (Array.isArray(rawQuiz)) return rawQuiz;
    
    // Defensive normalization if API normalization failed
    if (rawQuiz && typeof rawQuiz === 'object') {
      const q = (rawQuiz as any).questions || (rawQuiz as any).quiz || (rawQuiz as any).data;
      if (Array.isArray(q)) return q;
    }
    
    return [];
  }, [loop.quiz]);

  const currentQuestion = useMemo(() => questions[currentStep], [questions, currentStep]);

  if (questions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
        <p className="text-slate-500 font-medium">No quiz for this tactical loop. Proceed to the lab.</p>
        <button
          onClick={onPass}
          className="mt-4 px-6 py-2 bg-pitch-green text-white rounded-md font-bold hover:bg-[#00a349] transition-all"
        >
          GO TO LAB
        </button>
      </div>
    );
  }

  const isCorrect = selectedOption === currentQuestion?.correct_index;

  const handleSubmit = () => {
    setIsSubmitted(true);
  };

  const handleNext = () => {
    if (currentStep < questions.length - 1) {
      setCurrentStep(prev => prev + 1);
      setSelectedOption(null);
      setIsSubmitted(false);
    } else {
      onPass();
    }
  };

  const stepIcons = [
    <Target key="theory" className="w-4 h-4" />,
    <Trophy key="analogy" className="w-4 h-4" />,
    <Code key="code" className="w-4 h-4" />
  ];

  const stepLabels = ["Phase 1: Theory", "Phase 2: Analogy", "Phase 3: Code"];

  return (
    <div className="max-w-2xl mx-auto">
      {/* Progress Stepper */}
      <div className="flex items-center justify-between mb-8 px-4">
        {questions.map((_, idx) => (
          <div key={idx} className="flex flex-col items-center gap-2 relative z-10">
            <div className={clsx(
              "w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-500",
              idx < currentStep ? "bg-pitch-green border-pitch-green text-white" :
              idx === currentStep ? "bg-white border-pitch-green text-pitch-green shadow-[0_0_15px_rgba(0,184,83,0.3)]" :
              "bg-slate-50 border-slate-200 text-slate-300"
            )}>
              {idx < currentStep ? <CheckCircle2 className="w-6 h-6" /> : stepIcons[idx]}
            </div>
            <span className={clsx(
              "text-[10px] font-black uppercase tracking-tighter",
              idx === currentStep ? "text-pitch-green" : "text-slate-400"
            )}>
              {stepLabels[idx]}
            </span>
          </div>
        ))}
        {/* Connector Line */}
        <div className="absolute left-0 right-0 top-5 h-[2px] bg-slate-100 -z-10 mx-auto max-w-lg hidden md:block" />
      </div>

      <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="mb-6">
          <div className="flex items-center gap-2">
             <span className="text-[10px] font-black text-pitch-green uppercase tracking-widest bg-pitch-green/10 px-2 py-1 rounded">
               Question {currentStep + 1} of {questions.length}
             </span>
          </div>
          <div className="mt-4 text-xl font-bold text-deep-slate leading-tight">
            {currentQuestion && <MarkdownRenderer content={currentQuestion.question} />}
          </div>
        </div>

        <div className="space-y-3">
          {currentQuestion?.options?.map((option, idx) => (
            <button
              key={idx}
              disabled={isSubmitted}
              onClick={() => setSelectedOption(idx)}
              className={clsx(
                "w-full text-left p-4 rounded-lg border-2 transition-all font-medium group",
                selectedOption === idx 
                  ? isSubmitted 
                    ? isCorrect 
                      ? "border-pitch-green bg-pitch-green/5 text-pitch-green" 
                      : "border-red-500 bg-red-50 text-red-500"
                    : "border-deep-slate bg-slate-50 text-deep-slate"
                  : "border-slate-100 hover:border-slate-300 text-slate-600 hover:bg-slate-50"
              )}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className={clsx(
                    "mt-0.5 flex-shrink-0 w-6 h-6 rounded border flex items-center justify-center text-xs font-bold",
                    selectedOption === idx ? "bg-deep-slate text-white border-deep-slate" : "border-slate-200 group-hover:border-slate-400"
                  )}>
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <MarkdownRenderer content={option} className="text-sm md:text-base" />
                </div>
                {isSubmitted && selectedOption === idx && (
                  isCorrect ? <CheckCircle2 className="w-5 h-5 flex-shrink-0" /> : <XCircle className="w-5 h-5 flex-shrink-0" />
                )}
              </div>
            </button>
          ))}
        </div>

        {isSubmitted && currentQuestion && (
          <div className={clsx(
            "mt-6 p-6 rounded-lg animate-in fade-in slide-in-from-top-2",
            isCorrect ? "bg-pitch-green/10 border border-pitch-green/20" : "bg-red-50 border border-red-100"
          )}>
            <div className="flex items-start gap-3">
              {isCorrect ? <CheckCircle2 className="w-5 h-5 text-pitch-green flex-shrink-0 mt-1" /> : <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-1" />}
              <div>
                <p className={clsx("text-sm font-bold uppercase tracking-tight", isCorrect ? "text-pitch-green" : "text-red-600")}>
                  {isCorrect ? "Tactical Precision!" : "Tactical Error!"}
                </p>
                <div className={clsx("mt-2 text-sm leading-relaxed", isCorrect ? "text-pitch-green/80" : "text-red-600/80")}>
                  <MarkdownRenderer content={currentQuestion.explanation} />
                </div>
              </div>
            </div>
            
            {isCorrect ? (
              <button
                onClick={handleNext}
                className="mt-6 w-full flex items-center justify-center gap-2 bg-pitch-green text-white py-4 rounded-lg font-black text-sm hover:bg-[#00a349] transition-all shadow-lg active:scale-95"
              >
                {currentStep < questions.length - 1 ? "CONTINUE TO NEXT PHASE" : "UNLOCK INTERACTIVE LAB"} <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => { setIsSubmitted(false); setSelectedOption(null); }}
                className="mt-6 w-full py-4 border-2 border-red-200 text-red-600 rounded-lg font-black text-sm hover:bg-red-100/50 transition-all active:scale-95"
              >
                RETRY DRILL
              </button>
            )}
          </div>
        )}

        {!isSubmitted && (
          <button
            disabled={selectedOption === null}
            onClick={handleSubmit}
            className="mt-8 w-full bg-deep-slate text-white py-4 rounded-lg font-black tracking-tight uppercase hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-xl active:scale-[0.98]"
          >
            Submit for Grading
          </button>
        )}
      </div>
    </div>
  );
}
