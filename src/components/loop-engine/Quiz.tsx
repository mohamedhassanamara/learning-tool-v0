'use client';

import React, { useState } from 'react';
import { Loop } from '@/types';
import { CheckCircle2, XCircle, ArrowRight } from 'lucide-react';
import { clsx } from 'clsx';

interface QuizProps {
  loop: Loop;
  onPass: () => void;
}

export function Quiz({ loop, onPass }: QuizProps) {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  
  const quiz = loop.quiz;

  if (!quiz) {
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

  const isCorrect = selectedOption === quiz.correct_index;

  const handleSubmit = () => {
    setIsSubmitted(true);
  };

  return (
    <div className="max-w-2xl mx-auto bg-white p-8 rounded-xl shadow-sm border border-slate-200">
      <div className="mb-6">
        <span className="text-[10px] font-black text-pitch-green uppercase tracking-widest bg-pitch-green/10 px-2 py-1 rounded">Knowledge Check</span>
        <h3 className="mt-4 text-xl font-bold text-deep-slate">{quiz.question}</h3>
      </div>

      <div className="space-y-3">
        {quiz.options.map((option, idx) => (
          <button
            key={idx}
            disabled={isSubmitted}
            onClick={() => setSelectedOption(idx)}
            className={clsx(
              "w-full text-left p-4 rounded-lg border-2 transition-all font-medium",
              selectedOption === idx 
                ? isSubmitted 
                  ? isCorrect 
                    ? "border-pitch-green bg-pitch-green/5 text-pitch-green" 
                    : "border-red-500 bg-red-50 text-red-500"
                  : "border-deep-slate bg-slate-50 text-deep-slate"
                : "border-slate-100 hover:border-slate-300 text-slate-600"
            )}
          >
            <div className="flex items-center justify-between">
              <span>{String.fromCharCode(65 + idx)}. {option}</span>
              {isSubmitted && selectedOption === idx && (
                isCorrect ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />
              )}
            </div>
          </button>
        ))}
      </div>

      {isSubmitted && (
        <div className={clsx(
          "mt-6 p-4 rounded-lg animate-in fade-in slide-in-from-top-2",
          isCorrect ? "bg-pitch-green/10 text-pitch-green" : "bg-red-50 text-red-600"
        )}>
          <p className="text-sm font-bold">
            {isCorrect ? "TACTICAL MASTERY! You've cleared the theory barrier." : "OFFSIDE! Review the tactical briefing and try again."}
          </p>
          <p className="mt-2 text-xs italic opacity-80">"{quiz.explanation}"</p>
          
          {isCorrect && (
            <button
              onClick={onPass}
              className="mt-4 w-full flex items-center justify-center gap-2 bg-pitch-green text-white py-3 rounded-lg font-black text-sm hover:bg-[#00a349] transition-all"
            >
              UNLOCK INTERACTIVE LAB <ArrowRight className="w-4 h-4" />
            </button>
          )}
          {!isCorrect && (
            <button
              onClick={() => { setIsSubmitted(false); setSelectedOption(null); }}
              className="mt-4 w-full py-3 border-2 border-red-200 text-red-600 rounded-lg font-black text-sm hover:bg-red-50 transition-all"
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
          className="mt-8 w-full bg-deep-slate text-white py-4 rounded-lg font-black tracking-tight uppercase hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-lg"
        >
          Submit for Grading
        </button>
      )}
    </div>
  );
}
