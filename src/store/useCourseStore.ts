import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CourseStore, DayStatus, Curriculum } from '@/types';

export const useCourseStore = create<CourseStore>()(
  persist(
    (set, get) => ({
      curriculum: { folders: [], days: [] },
      progress: {
        completedDayIds: [],
        completedLoops: {},
        activeDayId: 'day-1',
        activeLoop: 1,
      },

      fetchCurriculum: async () => {
        try {
          const res = await fetch('/api/curriculum');
          const data = await res.json();
          set({ curriculum: data });
          
          // Fallback to first day if current activeDayId is missing from new curriculum
          const currentProgress = get().progress;
          const activeDayId = currentProgress?.activeDayId;
          
          if (data.days.length > 0 && (!activeDayId || !data.days.find((d: { id: string }) => d.id === activeDayId))) {
            set((state) => ({
              progress: { 
                ...state.progress, 
                activeDayId: data.days[0].id,
                completedDayIds: state.progress?.completedDayIds || [],
                completedLoops: state.progress?.completedLoops || {},
                activeLoop: state.progress?.activeLoop || 1
              }
            }));
          }
        } catch (error) {
          console.error('Failed to fetch curriculum:', error);
        }
      },

      updateCurriculum: async (curriculum: Curriculum) => {
        try {
          await fetch('/api/curriculum', {
            method: 'POST',
            body: JSON.stringify(curriculum),
            headers: { 'Content-Type': 'application/json' },
          });
          set({ curriculum });
        } catch (error) {
          console.error('Failed to update curriculum:', error);
        }
      },

      setActiveDay: (dayId: string) => {
        set((state) => ({
          progress: { ...state.progress, activeDayId: dayId, activeLoop: 1 },
        }));
      },

      setActiveLoop: (loopId: number) => {
        set((state) => ({
          progress: { ...state.progress, activeLoop: loopId },
        }));
      },

      completeLoop: (dayId: string, loopId: number) => {
        set((state) => {
          const dayLoops = state.progress?.completedLoops?.[dayId] || [];
          if (dayLoops.includes(loopId)) return state;

          const updatedLoops = {
            ...(state.progress?.completedLoops || {}),
            [dayId]: [...dayLoops, loopId],
          };

          const dayBlueprint = state.curriculum.days.find((d) => d.id === dayId);
          const totalLoops = dayBlueprint?.loops.length || 0;
          const isDayComplete = updatedLoops[dayId].length === totalLoops;

          let updatedCompletedDayIds = state.progress?.completedDayIds || [];
          if (isDayComplete && !updatedCompletedDayIds.includes(dayId)) {
            updatedCompletedDayIds = [...updatedCompletedDayIds, dayId];
          }

          return {
            progress: {
              ...state.progress,
              completedLoops: updatedLoops,
              completedDayIds: updatedCompletedDayIds,
              activeDayId: state.progress?.activeDayId || 'day-1',
              activeLoop: state.progress?.activeLoop || 1
            },
          };
        });
      },

      completeDay: (dayId: string) => {
        set((state) => {
          const completedDayIds = state.progress?.completedDayIds || [];
          if (completedDayIds.includes(dayId)) return state;
          return {
            progress: {
              ...state.progress,
              completedDayIds: [...completedDayIds, dayId],
              activeDayId: state.progress?.activeDayId || 'day-1',
              activeLoop: state.progress?.activeLoop || 1,
              completedLoops: state.progress?.completedLoops || {}
            },
          };
        });
      },

      updateLoop: (dayId: string, loopId: number, updates: Partial<Loop>) => {
        set((state) => {
          const updatedDays = state.curriculum.days.map((day) => {
            if (day.id !== dayId) return day;
            return {
              ...day,
              loops: day.loops.map((loop) => {
                if (loop.loop_id !== loopId) return loop;
                return { ...loop, ...updates };
              }),
            };
          });

          const newCurriculum = {
            ...state.curriculum,
            days: updatedDays,
          };

          // Also trigger a background save to the backend
          fetch('/api/curriculum', {
            method: 'POST',
            body: JSON.stringify(newCurriculum),
            headers: { 'Content-Type': 'application/json' },
          }).catch(err => console.error('Failed to auto-save loop update:', err));

          return { curriculum: newCurriculum };
        });
      },

      getDayStatus: (dayId: string): DayStatus => {
        const progress = get().progress;
        if (!progress) return 'Available';

        const completedDayIds = progress.completedDayIds || [];
        const activeDayId = progress.activeDayId;
        
        if (completedDayIds.includes(dayId)) return 'Mastered';
        if (dayId === activeDayId) return 'In-Progress';
        
        return 'Available';
      },
    }),
    {
      name: 'ai-masterclass-storage',
      partialize: (state) => ({ progress: state.progress }),
    }
  )
);
