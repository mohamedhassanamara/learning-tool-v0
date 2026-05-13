'use client';

import React, { useState, useEffect } from 'react';
import { useCourseStore } from '@/store/useCourseStore';
import { TacticalBoard } from './TacticalBoard';
import { TrainingDrill } from './TrainingDrill';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { clsx } from 'clsx';

export function LoopEngine() {
  const { blueprint, progress, setActiveLoop } = useCourseStore();
  const activeDayBlueprint = blueprint.find((d) => d.day === progress.activeDay);
  
  const [subStep, setSubStep] = useState<'theory' | 'drill'>('theory');

  if (!activeDayBlueprint) return null;

  const activeLoop = activeDayBlueprint.loops.find(
    (l) => l.loop_id === progress.activeLoop
  ) || activeDayBlueprint.loops[0];

  const isLastLoop = activeLoop.loop_id === activeDayBlueprint.loops.length;
  const isFirstLoop = activeLoop.loop_id === 1;

  const handleNextLoop = () => {
    if (activeLoop.loop_id < activeDayBlueprint.loops.length) {
      setActiveLoop(activeLoop.loop_id + 1);
      setSubStep('theory');
    }
  };

  const handlePrevLoop = () => {
    if (activeLoop.loop_id > 1) {
      setActiveLoop(activeLoop.loop_id - 1);
      setSubStep('theory');
    }
  };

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

      <div className="flex gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        <button
          onClick={() => setSubStep('theory')}
          className={clsx(
            "px-6 py-2 text-sm font-bold rounded-md transition-all",
            subStep === 'theory' ? "bg-white text-deep-slate shadow-sm" : "text-slate-500 hover:text-slate-700"
          )}
        >
          1. TACTICAL BOARD
        </button>
        <button
          onClick={() => setSubStep('drill')}
          className={clsx(
            "px-6 py-2 text-sm font-bold rounded-md transition-all",
            subStep === 'drill' ? "bg-white text-deep-slate shadow-sm" : "text-slate-500 hover:text-slate-700"
          )}
        >
          2. TRAINING DRILL
        </button>
      </div>

      <div className="min-h-[500px] animate-in fade-in slide-in-from-bottom-2 duration-500">
        {subStep === 'theory' ? (
          <TacticalBoard loop={activeLoop} onComplete={() => setSubStep('drill')} />
        ) : (
          <TrainingDrill loop={activeLoop} onComplete={handleNextLoop} />
        )}
      </div>
    </div>
  );
}
