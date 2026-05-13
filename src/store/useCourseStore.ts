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
        set((state) => ({
          progress: { ...state.progress, activeDay: day, activeLoop: 1 },
        }));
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
        
        return 'Available';
      },
    }),
    {
      name: 'ai-masterclass-storage',
    }
  )
);
