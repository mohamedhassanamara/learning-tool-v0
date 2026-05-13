import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CourseStore, DayBlueprint, DayStatus } from '@/types';

export const useCourseStore = create<CourseStore>()(
  persist(
    (set, get) => ({
      blueprint: [],
      progress: {
        completedDays: [],
        completedLoops: {},
        activeDay: 1,
        activeLoop: 1,
      },

      setBlueprint: (blueprint: DayBlueprint[]) => set({ blueprint }),

      setActiveDay: (day: number) => {
        const status = get().getDayStatus(day);
        if (status !== 'Locked') {
          set((state) => ({
            progress: { ...state.progress, activeDay: day, activeLoop: 1 },
          }));
        }
      },

      setActiveLoop: (loopId: number) => {
        set((state) => ({
          progress: { ...state.progress, activeLoop: loopId },
        }));
      },

      completeLoop: (day: number, loopId: number) => {
        set((state) => {
          const dayLoops = state.progress.completedLoops[day] || [];
          if (dayLoops.includes(loopId)) return state;

          const updatedLoops = {
            ...state.progress.completedLoops,
            [day]: [...dayLoops, loopId],
          };

          const dayBlueprint = state.blueprint.find((d) => d.day === day);
          const totalLoops = dayBlueprint?.loops.length || 0;
          const isDayComplete = updatedLoops[day].length === totalLoops;

          let updatedCompletedDays = state.progress.completedDays;
          if (isDayComplete && !updatedCompletedDays.includes(day)) {
            updatedCompletedDays = [...updatedCompletedDays, day];
          }

          return {
            progress: {
              ...state.progress,
              completedLoops: updatedLoops,
              completedDays: updatedCompletedDays,
            },
          };
        });
      },

      completeDay: (day: number) => {
        set((state) => {
          if (state.progress.completedDays.includes(day)) return state;
          return {
            progress: {
              ...state.progress,
              completedDays: [...state.progress.completedDays, day],
            },
          };
        });
      },

      getDayStatus: (day: number): DayStatus => {
        const { completedDays, activeDay } = get().progress;
        
        if (completedDays.includes(day)) return 'Mastered';
        if (day === activeDay) return 'In-Progress';
        
        // Check if previous day is mastered
        if (day === 1 || completedDays.includes(day - 1)) {
           // If it's not in completedDays and not activeDay, it might be the next one to tackle
           // But according to rules, you can only have one In-Progress? 
           // Let's refine: Day N is Locked if Day N-1 is not Mastered.
           return day <= activeDay ? 'In-Progress' : 'Locked';
        }
        
        return 'Locked';
      },
    }),
    {
      name: 'ai-masterclass-storage',
    }
  )
);
