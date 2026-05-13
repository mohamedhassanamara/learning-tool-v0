'use client';

import React from 'react';
import { useCourseStore } from '@/store/useCourseStore';
import { Target, Shield, Trophy } from 'lucide-react';

export function GamePlan() {
  const { blueprint, progress } = useCourseStore();
  
  const activeDayBlueprint = blueprint.find((d) => d.day === progress.activeDay);
  
  if (!activeDayBlueprint) return null;

  const completedLoopsCount = (progress.completedLoops[progress.activeDay] || []).length;
  const totalLoops = activeDayBlueprint.loops.length;
  const progressPercentage = (completedLoopsCount / totalLoops) * 100;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="text-3xl font-black text-deep-slate tracking-tight uppercase">
            Day {activeDayBlueprint.day}: {activeDayBlueprint.topic}
          </h2>
          <div className="flex items-center gap-4 mt-2">
            <div className="flex items-center gap-1.5 text-slate-500 text-sm font-medium">
              <Shield className="w-4 h-4 text-pitch-green" />
              Foundation: {activeDayBlueprint.required_foundation}
            </div>
            <div className="flex items-center gap-1.5 text-slate-500 text-sm font-medium">
              <Target className="w-4 h-4 text-pitch-green" />
              Match Day: {activeDayBlueprint.match_day_project}
            </div>
          </div>
        </div>

        <div className="w-full md:w-64 space-y-2">
          <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
            <span>Daily Training Progress</span>
            <span>{completedLoopsCount} / {totalLoops} Loops</span>
          </div>
          <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200">
            <div
              className="h-full bg-pitch-green transition-all duration-700 ease-out"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="concept-card flex items-start gap-4">
          <div className="w-10 h-10 rounded-lg bg-slate-50 flex items-center justify-center shrink-0 border border-slate-100">
            <Trophy className="w-5 h-5 text-pitch-green" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-400 uppercase mb-1">Objective</h4>
            <p className="text-sm text-slate-700 leading-snug">
              Master the core tactical principles of {activeDayBlueprint.topic} through 10 intensive loops.
            </p>
          </div>
        </div>
        {/* Add more info cards if needed */}
      </div>
    </div>
  );
}
