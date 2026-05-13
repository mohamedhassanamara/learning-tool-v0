export type LoopStatus = 'locked' | 'active' | 'completed';

export interface Loop {
  loop_id: number;
  concept: string;
  football_analogy: string;
  theory_markdown: string;
  requires_mermaid?: boolean;
  mermaid_code?: string;
  widget_trigger?: string;
  quiz?: {
    question: string;
    options: string[];
    answer: string;
  };
  drill_markdown: string;
  initial_code: string;
  expected_output_description: string;
  interview_question?: string;
}

export interface DayBlueprint {
  day: number;
  phase: number;
  topic: string;
  required_foundation: string;
  loops: Loop[];
}

export type DayStatus = 'Available' | 'In-Progress' | 'Mastered';

export interface CourseProgress {
  completedDays: number[];
  completedLoops: Record<number, number[]>; // day -> array of loop_ids
  activeDay: number;
  activeLoop: number;
}

export interface CourseStore {
  blueprint: DayBlueprint[];
  progress: CourseProgress;
  
  // Actions
  setBlueprint: (blueprint: DayBlueprint[]) => void;
  setActiveDay: (day: number) => void;
  setActiveLoop: (loopId: number) => void;
  completeLoop: (day: number, loopId: number) => void;
  completeDay: (day: number) => void;
  
  // Getters
  getDayStatus: (day: number) => DayStatus;
}
