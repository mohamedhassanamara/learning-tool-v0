'use client';

import React from 'react';
import { useCourseStore } from '@/store/useCourseStore';
import { DayStatus } from '@/types';
import { Lock, CheckCircle2, PlayCircle, ChevronRight, ChevronDown } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const PHASES = [
  { id: 1, name: 'Phase 1: Kickoff & Fundamentals' },
  { id: 2, name: 'Phase 2: Neural Network Tactics' },
  { id: 3, name: 'Phase 3: Data Scouting & Processing' },
  { id: 4, name: 'Phase 4: Advanced Formations (CNNs/RNNs)' },
  { id: 5, name: 'Phase 5: The Transfer Market (NLP & Transformers)' },
  { id: 6, name: 'Phase 6: Coaching & Optimization' },
  { id: 7, name: 'Phase 7: System Deployment' },
  { id: 8, name: 'Phase 8: Final Match Day' },
];

export function Sidebar() {
  const { blueprint, progress, getDayStatus, setActiveDay } = useCourseStore();
  const [expandedPhases, setExpandedPhases] = React.useState<number[]>([1]);

  const togglePhase = (phaseId: number) => {
    setExpandedPhases((prev) =>
      prev.includes(phaseId) ? prev.filter((id) => id !== phaseId) : [...prev, phaseId]
    );
  };

  const getStatusIcon = (status: DayStatus) => {
    switch (status) {
      case 'Mastered':
        return <CheckCircle2 className="w-4 h-4 text-pitch-green" />;
      case 'In-Progress':
        return <PlayCircle className="w-4 h-4 text-pitch-green" />;
      case 'Locked':
        return <Lock className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <aside className="w-72 h-screen border-r border-border bg-white flex flex-col overflow-hidden">
      <div className="p-6 border-b border-border">
        <h1 className="text-xl font-bold text-deep-slate flex items-center gap-2">
          <div className="w-2 h-6 bg-pitch-green rounded-full" />
          AI MASTERCLASS
        </h1>
        <p className="text-xs text-slate-500 mt-1 uppercase tracking-wider font-semibold">
          Command Center
        </p>
      </div>

      <nav className="flex-1 overflow-y-auto p-4 space-y-2">
        {PHASES.map((phase) => {
          const isExpanded = expandedPhases.includes(phase.id);
          const phaseDays = blueprint.filter((d) => d.phase === phase.id);

          if (phaseDays.length === 0) return null;

          return (
            <div key={phase.id} className="space-y-1">
              <button
                onClick={() => togglePhase(phase.id)}
                className="w-full flex items-center justify-between p-2 text-sm font-bold text-slate-700 hover:bg-slate-50 rounded-md transition-colors"
              >
                <span className="truncate">{phase.name}</span>
                {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>

              {isExpanded && (
                <div className="ml-2 space-y-1 border-l-2 border-slate-100 pl-2">
                  {phaseDays.map((day) => {
                    const status = getDayStatus(day.day);
                    const isActive = progress.activeDay === day.day;

                    return (
                      <button
                        key={day.day}
                        disabled={status === 'Locked'}
                        onClick={() => setActiveDay(day.day)}
                        className={cn(
                          'w-full flex items-center gap-3 p-2 text-sm rounded-md transition-all',
                          isActive
                            ? 'bg-slate-100 text-deep-slate font-semibold'
                            : 'text-slate-500 hover:bg-slate-50',
                          status === 'Locked' && 'opacity-50 cursor-not-allowed'
                        )}
                      >
                        {getStatusIcon(status)}
                        <span className="truncate text-left">Day {day.day}: {day.topic}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border bg-slate-50">
        <div className="text-xs font-bold text-slate-400 uppercase mb-2">Overall Progress</div>
        <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-pitch-green transition-all duration-500"
            style={{
              width: `${(progress.completedDays.length / (blueprint.length || 1)) * 100}%`,
            }}
          />
        </div>
        <div className="mt-2 text-[10px] text-slate-500 flex justify-between">
          <span>{progress.completedDays.length} / {blueprint.length} Days Mastered</span>
          <span>{Math.round((progress.completedDays.length / (blueprint.length || 1)) * 100)}%</span>
        </div>
      </div>
    </aside>
  );
}
