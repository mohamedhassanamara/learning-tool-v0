export type LoopStatus = 'locked' | 'active' | 'completed';

export interface QuizQuestion {
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface Loop {
  loop_id: number;
  concept: string;
  football_analogy: string;
  theory_markdown: string;
  requires_mermaid?: boolean;
  mermaid_code?: string;
  widget_requirement?: string; // Selected from local registry
  widget_spec?: string; // Dynamic JSON/XML payload from LLM
  widget_html?: string;
  widget_css?: string;
  widget_js?: string;
  widget_js_logic?: string;
  widget_js_viz?: string;
  quiz?: QuizQuestion[]; // Array of 3 rigorous questions
  drill_markdown: string;
  initial_code: string;
  expected_output_description: string;
  interview_question?: string;
}

export interface Folder {
  id: string;
  name: string;
}

export interface DayBlueprint {
  id: string;
  folderId: string | null;
  day: number;
  phase: number;
  topic: string;
  required_foundation: string;
  loops: Loop[];
}

export interface Curriculum {
  folders: Folder[];
  days: DayBlueprint[];
}

export type DayStatus = 'Available' | 'In-Progress' | 'Mastered';

export interface CourseProgress {
  completedDayIds: string[];
  completedLoops: Record<string, number[]>; // dayId -> array of loop_ids
  activeDayId: string;
  activeLoop: number;
}

export interface CourseStore {
  curriculum: Curriculum;
  progress: CourseProgress;
  
  // Actions
  fetchCurriculum: () => Promise<void>;
  updateCurriculum: (curriculum: Curriculum) => Promise<void>;
  setActiveDay: (dayId: string) => void;
  setActiveLoop: (loopId: number) => void;
  completeLoop: (dayId: string, loopId: number) => void;
  completeDay: (dayId: string) => void;
  updateLoop: (dayId: string, loopId: number, updates: Partial<Loop>) => void;
  
  // Getters
  getDayStatus: (dayId: string) => DayStatus;
}
