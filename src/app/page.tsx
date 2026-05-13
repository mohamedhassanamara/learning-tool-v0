'use client';

import { GamePlan } from "@/components/dashboard/GamePlan";
import { LoopEngine } from "@/components/loop-engine/LoopEngine";

export default function Home() {
  return (
    <div className="max-w-6xl mx-auto p-8 space-y-12">
      <GamePlan />
      <hr className="border-slate-200" />
      <LoopEngine />
    </div>
  );
}
