'use client';

import React, { useState } from 'react';
import { Loop, QuizQuestion } from '@/types';
import { CheckCircle2, XCircle, ArrowRight, ChevronRight, ChevronLeft } from 'lucide-react';
import { clsx } from 'clsx';

interface QuizProps {
  loop: Loop;
  onPass: () => void;
}

export function Quiz({ loop, onPass }: QuizProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<number, number>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  
  const quiz = (loop.quiz || []) as QuizQuestion[];

  if (quiz.length === 0) {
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

  const currentQuestion = quiz[currentQuestionIndex];
  const totalQuestions = quiz.length;
  const isAllAnswered = Object.keys(selectedOptions).length === totalQuestions;

  const handleOptionSelect = (optionIndex: number) => {
    if (isSubmitted) return;
    setSelectedOptions(prev => ({ ...prev, [currentQuestionIndex]: optionIndex }));
  };

  const handleNext = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleSubmit = () => {
    setIsSubmitted(true);
  };

  const score = quiz.reduce((acc, q, idx) => {
    return acc + (selectedOptions[idx] === q.correct_index ? 1 : 0);
  }, 0);

  const isPassed = score === totalQuestions;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200">
        {!isSubmitted ? (
          <>
            <div className="mb-6 flex justify-between items-center">
              <div>
                <span className="text-[10px] font-black text-pitch-green uppercase tracking-widest bg-pitch-green/10 px-2 py-1 rounded">
                  Knowledge Check {currentQuestionIndex + 1}/{totalQuestions}
                </span>
                <h3 className="mt-4 text-xl font-bold text-deep-slate">{currentQuestion.question}</h3>
              </div>
            </div>

            <div className="space-y-3">
              {currentQuestion.options.map((option, idx) => (
                <button
                  key={idx}
                  onClick={() => handleOptionSelect(idx)}
                  className={clsx(
                    "w-full text-left p-4 rounded-lg border-2 transition-all font-medium",
                    selectedOptions[currentQuestionIndex] === idx 
                      ? "border-deep-slate bg-slate-50 text-deep-slate"
                      : "border-slate-100 hover:border-slate-300 text-slate-600"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span>{String.fromCharCode(65 + idx)}. {option}</span>
                    {selectedOptions[currentQuestionIndex] === idx && <div className="w-2 h-2 rounded-full bg-pitch-green" />}
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-8 flex items-center justify-between">
              <button
                onClick={handlePrev}
                disabled={currentQuestionIndex === 0}
                className="p-2 text-slate-400 hover:text-slate-600 disabled:opacity-0"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              
              {currentQuestionIndex === totalQuestions - 1 ? (
                <button
                  disabled={!isAllAnswered}
                  onClick={handleSubmit}
                  className="px-8 py-3 bg-deep-slate text-white rounded-lg font-black tracking-tight uppercase hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                >
                  Final Grading
                </button>
              ) : (
                <button
                  disabled={selectedOptions[currentQuestionIndex] === undefined}
                  onClick={handleNext}
                  className="px-8 py-3 bg-slate-100 text-deep-slate rounded-lg font-black tracking-tight uppercase hover:bg-slate-200 disabled:opacity-30 transition-all flex items-center gap-2"
                >
                  Next Question <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="text-center py-4">
            <div className="mb-6">
              <div className={clsx(
                "inline-flex items-center justify-center w-20 h-20 rounded-full mb-4",
                isPassed ? "bg-pitch-green/10 text-pitch-green" : "bg-red-50 text-red-500"
              )}>
                {isPassed ? <CheckCircle2 className="w-12 h-12" /> : <XCircle className="w-12 h-12" />}
              </div>
              <h3 className="text-2xl font-black text-deep-slate uppercase">
                {isPassed ? "Tactical Mastery!" : "Offside!"}
              </h3>
              <p className="text-slate-500 font-medium mt-2">
                You scored {score} out of {totalQuestions} correct.
              </p>
            </div>

            {!isPassed && (
              <div className="space-y-4 text-left mb-8">
                {quiz.map((q, idx) => {
                  const isCorrect = selectedOptions[idx] === q.correct_index;
                  if (isCorrect) return null;
                  return (
                    <div key={idx} className="p-4 bg-red-50 border border-red-100 rounded-lg">
                      <p className="text-xs font-black text-red-600 uppercase mb-1">Question {idx + 1} Review</p>
                      <p className="text-sm font-bold text-red-900 mb-2">{q.question}</p>
                      <p className="text-xs text-red-700 italic">"{q.explanation}"</p>
                    </div>
                  );
                })}
              </div>
            )}

            {isPassed ? (
              <button
                onClick={onPass}
                className="w-full flex items-center justify-center gap-2 bg-pitch-green text-white py-4 rounded-lg font-black text-lg uppercase hover:bg-[#00a349] shadow-xl shadow-pitch-green/20"
              >
                UNLOCK INTERACTIVE LAB <ArrowRight className="w-5 h-5" />
              </button>
            ) : (
              <button
                onClick={() => {
                  setIsSubmitted(false);
                  setSelectedOptions({});
                  setCurrentQuestionIndex(0);
                }}
                className="w-full py-4 border-2 border-red-200 text-red-600 rounded-lg font-black text-lg uppercase hover:bg-red-50"
              >
                Retry Drill
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
