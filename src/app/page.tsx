'use client';

import { GamePlan } from "@/components/dashboard/GamePlan";
import { LoopEngine } from "@/components/loop-engine/LoopEngine";
import { useCourseStore } from "@/store/useCourseStore";

export default function Home() {
  const { progress } = useCourseStore();
  
  return (
    <div className="max-w-6xl mx-auto p-8 space-y-12">
      <GamePlan />
      <hr className="border-slate-200" />
      <LoopEngine key={`${progress.activeDayId}-${progress.activeLoop}`} />
    </div>
  );
}
