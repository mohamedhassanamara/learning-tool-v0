'use client';

import React, { useState, useEffect } from 'react';
import { useCourseStore } from '@/store/useCourseStore';
import { TacticalBoard } from './TacticalBoard';
import { Quiz } from './Quiz';
import { InteractiveLab } from './InteractiveLab';
import { TrainingDrill } from './TrainingDrill';
import { ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { clsx } from 'clsx';

type SubStep = 'theory' | 'quiz' | 'lab' | 'drill';

export function LoopEngine() {
  const { blueprint, progress, setActiveLoop } = useCourseStore();
  const activeDayBlueprint = blueprint.find((d) => d.day === progress.activeDay);
  
  const [subStep, setSubStep] = useState<SubStep>('theory');
  const [quizPassed, setQuizPassed] = useState(false);

  // Reset quiz state when active loop changes
  useEffect(() => {
    setQuizPassed(false);
    setSubStep('theory');
  }, [progress.activeLoop, progress.activeDay]);

  if (!activeDayBlueprint) return null;

  const activeLoop = activeDayBlueprint.loops.find(
    (l) => l.loop_id === progress.activeLoop
  ) || activeDayBlueprint.loops[0];

  const isLastLoop = activeLoop.loop_id === activeDayBlueprint.loops.length;
  const isFirstLoop = activeLoop.loop_id === 1;

  const handleNextLoop = () => {
    if (activeLoop.loop_id < activeDayBlueprint.loops.length) {
      setActiveLoop(activeLoop.loop_id + 1);
    }
  };

  const handlePrevLoop = () => {
    if (activeLoop.loop_id > 1) {
      setActiveLoop(activeLoop.loop_id - 1);
    }
  };

  const tabs: { id: SubStep; label: string; locked?: boolean }[] = [
    { id: 'theory', label: '1. TACTICAL BRIEFING' },
    { id: 'quiz', label: '2. KNOWLEDGE CHECK' },
    { id: 'lab', label: '3. INTERACTIVE LAB', locked: !quizPassed },
    { id: 'drill', label: '4. TRAINING DRILL' },
  ];

  return (
    <div className="space-y-8 pb-20">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-deep-slate text-white rounded-lg flex items-center justify-center font-black text-xl shadow-lg border-b-4 border-pitch-green">
            {activeLoop.loop_id}
          </div>
          <div>
            <h3 className="text-xl font-bold text-deep-slate">{activeLoop.concept}</h3>
            <p className="text-sm text-slate-500 italic">" {activeLoop.football_analogy} "</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrevLoop}
            disabled={isFirstLoop}
            className="p-2 border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-30 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="text-xs font-bold text-slate-400 w-16 text-center">
            LOOP {activeLoop.loop_id} / {activeDayBlueprint.loops.length}
          </div>
          <button
            onClick={handleNextLoop}
            disabled={isLastLoop}
            className="p-2 border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-30 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg w-full md:w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSubStep(tab.id)}
            className={clsx(
              "px-6 py-2 text-[10px] md:text-sm font-black rounded-md transition-all flex items-center gap-2",
              subStep === tab.id 
                ? "bg-white text-deep-slate shadow-sm" 
                : "text-slate-500 hover:text-slate-700",
              tab.locked && subStep !== tab.id && "opacity-50"
            )}
          >
            {tab.label}
            {tab.locked && <Lock className="w-3 h-3" />}
          </button>
        ))}
      </div>

      <div className="min-h-[600px] animate-in fade-in slide-in-from-bottom-2 duration-500">
        {subStep === 'theory' && <TacticalBoard loop={activeLoop} onComplete={() => setSubStep('quiz')} />}
        {subStep === 'quiz' && <Quiz loop={activeLoop} onPass={() => { setQuizPassed(true); setSubStep('lab'); }} />}
        {subStep === 'lab' && (
          quizPassed ? (
            <InteractiveLab loop={activeLoop} onComplete={() => setSubStep('drill')} />
          ) : (
            <div className="flex flex-col items-center justify-center h-full p-20 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
               <Lock className="w-12 h-12 text-slate-300 mb-4" />
               <h4 className="text-xl font-bold text-slate-400 uppercase">Lab Access Denied</h4>
               <p className="text-slate-400 mt-2">Pass the Knowledge Check to unlock the high-performance visualizer.</p>
               <button onClick={() => setSubStep('quiz')} className="mt-6 px-8 py-3 bg-deep-slate text-white rounded-lg font-black text-sm uppercase">Enter Knowledge Check</button>
            </div>
          )
        )}
        {subStep === 'drill' && <TrainingDrill loop={activeLoop} onComplete={handleNextLoop} />}
      </div>
    </div>
  );
}
