'use client';

import React, { useState } from 'react';
import { useCourseStore } from '@/store/useCourseStore';
import { DayStatus, Folder } from '@/types';
import { 
  CheckCircle2, 
  PlayCircle, 
  ChevronRight, 
  ChevronDown, 
  Plus, 
  FolderPlus, 
  Edit2,
  Trash2,
  ArrowRightLeft
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

import { NewDayModal } from '../dashboard/NewDayModal';

export function Sidebar() {
  const { curriculum, progress, getDayStatus, setActiveDay, updateCurriculum } = useCourseStore();
  const [expandedFolders, setExpandedFolders] = useState<string[]>(['f1']);
  const [isNewDayModalOpen, setIsNewDayModalOpen] = useState(false);

  const toggleFolder = (folderId: string) => {
    setExpandedFolders((prev) =>
      prev.includes(folderId) ? prev.filter((id) => id !== folderId) : [...prev, folderId]
    );
  };

  const getStatusIcon = (status: DayStatus) => {
    switch (status) {
      case 'Mastered':
        return <CheckCircle2 className="w-4 h-4 text-pitch-green shrink-0" />;
      case 'In-Progress':
        return <PlayCircle className="w-4 h-4 text-pitch-green shrink-0" />;
      case 'Available':
        return <div className="w-4 h-4 rounded-full border-2 border-slate-200 shrink-0" />;
    }
  };

  const handleCreateFolder = async () => {
    const name = prompt('Enter folder name:');
    if (!name) return;

    const newFolder: Folder = {
      id: `f-${Date.now()}`,
      name
    };

    const newCurriculum = {
      ...curriculum,
      folders: [...curriculum.folders, newFolder]
    };

    await updateCurriculum(newCurriculum);
  };

  const handleRenameFolder = async (folderId: string) => {
    const folder = curriculum.folders.find(f => f.id === folderId);
    if (!folder) return;
    
    const name = prompt('Rename folder:', folder.name);
    if (!name || name === folder.name) return;

    const newCurriculum = {
      ...curriculum,
      folders: curriculum.folders.map(f => f.id === folderId ? { ...f, name } : f)
    };

    await updateCurriculum(newCurriculum);
  };

  const handleDeleteFolder = async (folderId: string) => {
    if (!confirm('Are you sure you want to delete this folder? Days inside will be orphaned.')) return;

    const newCurriculum = {
      ...curriculum,
      folders: curriculum.folders.filter(f => f.id !== folderId),
      days: curriculum.days.map(d => d.folderId === folderId ? { ...d, folderId: null } : d)
    };

    await updateCurriculum(newCurriculum);
  };

  const handleMoveDay = async (dayId: string) => {
    const day = curriculum.days.find(d => d.id === dayId);
    if (!day) return;

    const folderId = prompt('Enter Folder ID to move to (or "null" for unorganized):', day.folderId || 'null');
    if (folderId === null) return;

    const finalFolderId = folderId === 'null' ? null : folderId;

    const newCurriculum = {
      ...curriculum,
      days: curriculum.days.map(d => d.id === dayId ? { ...d, folderId: finalFolderId } : d)
    };

    await updateCurriculum(newCurriculum);
  };

  const handleRenameDay = async (dayId: string) => {
    const day = curriculum.days.find(d => d.id === dayId);
    if (!day) return;

    const topic = prompt('Rename Day Topic:', day.topic);
    if (!topic || topic === day.topic) return;

    const newCurriculum = {
      ...curriculum,
      days: curriculum.days.map(d => d.id === dayId ? { ...d, topic } : d)
    };

    await updateCurriculum(newCurriculum);
  };

  const handleDeleteDay = async (dayId: string) => {
    if (!confirm('Are you sure you want to delete this day?')) return;

    const newCurriculum = {
      ...curriculum,
      days: curriculum.days.filter(d => d.id !== dayId)
    };

    await updateCurriculum(newCurriculum);
  };

  return (
    <aside className="w-72 h-screen border-r border-border bg-white flex flex-col overflow-hidden">
      <div className="p-6 border-b border-border shrink-0">
        <h1 className="text-xl font-bold text-deep-slate flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2 h-6 bg-pitch-green rounded-full shrink-0" />
            AI MASTERCLASS
          </div>
          <div className="flex items-center gap-1">
            <button 
              onClick={() => setIsNewDayModalOpen(true)}
              className="p-1 hover:bg-slate-100 rounded-md transition-colors"
              title="New Day"
            >
              <Plus className="w-4 h-4 text-slate-500" />
            </button>
            <button 
              onClick={handleCreateFolder}
              className="p-1 hover:bg-slate-100 rounded-md transition-colors"
              title="New Folder"
            >
              <FolderPlus className="w-4 h-4 text-slate-500" />
            </button>
          </div>
        </h1>
        <p className="text-xs text-slate-500 mt-1 uppercase tracking-wider font-semibold">
          Command Center
        </p>
      </div>

      <nav className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-2 custom-scrollbar">
        {curriculum.folders.map((folder) => {
          const isExpanded = expandedFolders.includes(folder.id);
          const folderDays = curriculum.days.filter((d) => d.folderId === folder.id);

          return (
            <div key={folder.id} className="space-y-1">
              <div className="group flex items-center justify-between p-2 text-sm font-bold text-slate-700 hover:bg-slate-50 rounded-md transition-colors">
                <button
                  onClick={() => toggleFolder(folder.id)}
                  className="flex-1 flex items-center justify-between text-left overflow-hidden"
                >
                  <span className="truncate">{folder.name}</span>
                  {isExpanded ? <ChevronDown className="w-4 h-4 ml-2 shrink-0" /> : <ChevronRight className="w-4 h-4 ml-2 shrink-0" />}
                </button>
                <div className="flex items-center gap-1 ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => handleRenameFolder(folder.id)} title="Rename" className="p-1 hover:bg-slate-200 rounded">
                    <Edit2 className="w-3 h-3 text-slate-400 hover:text-slate-600" />
                  </button>
                  <button onClick={() => handleDeleteFolder(folder.id)} title="Delete" className="p-1 hover:bg-red-50 rounded">
                    <Trash2 className="w-3 h-3 text-slate-400 hover:text-red-600" />
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="ml-2 space-y-1 border-l-2 border-slate-100 pl-2">
                  {folderDays.map((day) => {
                    const status = getDayStatus(day.id);
                    const isActive = progress.activeDayId === day.id;

                    return (
                      <div key={day.id} className="group flex items-center gap-1">
                        <button
                          onClick={() => setActiveDay(day.id)}
                          className={cn(
                            'flex-1 flex items-center gap-3 p-2 text-sm rounded-md transition-all overflow-hidden',
                            isActive
                              ? 'bg-slate-100 text-deep-slate font-semibold'
                              : 'text-slate-500 hover:bg-slate-50'
                          )}
                        >
                          {getStatusIcon(status)}
                          <span className="truncate text-left">Day {day.day}: {day.topic}</span>
                        </button>
                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity pr-1">
                          <button onClick={() => handleMoveDay(day.id)} title="Move" className="p-1 hover:bg-slate-200 rounded">
                            <ArrowRightLeft className="w-3 h-3 text-slate-400 hover:text-slate-600" />
                          </button>
                          <button onClick={() => handleRenameDay(day.id)} title="Rename" className="p-1 hover:bg-slate-200 rounded">
                            <Edit2 className="w-3 h-3 text-slate-400 hover:text-slate-600" />
                          </button>
                          <button onClick={() => handleDeleteDay(day.id)} title="Delete" className="p-1 hover:bg-red-50 rounded">
                            <Trash2 className="w-3 h-3 text-slate-400 hover:text-red-600" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Orphaned Days */}
        {curriculum.days.filter(d => !d.folderId).length > 0 && (
          <div className="space-y-1 mt-4">
            <div className="p-2 text-xs font-bold text-slate-400 uppercase">Unorganized Days</div>
            {curriculum.days.filter(d => !d.folderId).map((day) => {
              const status = getDayStatus(day.id);
              const isActive = progress.activeDayId === day.id;
              return (
                <div key={day.id} className="group flex items-center gap-1">
                  <button
                    onClick={() => setActiveDay(day.id)}
                    className={cn(
                      'flex-1 flex items-center gap-3 p-2 text-sm rounded-md transition-all overflow-hidden',
                      isActive
                        ? 'bg-slate-100 text-deep-slate font-semibold'
                        : 'text-slate-500 hover:bg-slate-50'
                    )}
                  >
                    {getStatusIcon(status)}
                    <span className="truncate text-left">Day {day.day}: {day.topic}</span>
                  </button>
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity pr-1">
                    <button onClick={() => handleMoveDay(day.id)} title="Move" className="p-1 hover:bg-slate-200 rounded">
                      <ArrowRightLeft className="w-3 h-3 text-slate-400 hover:text-slate-600" />
                    </button>
                    <button onClick={() => handleRenameDay(day.id)} title="Rename" className="p-1 hover:bg-slate-200 rounded">
                      <Edit2 className="w-3 h-3 text-slate-400 hover:text-slate-600" />
                    </button>
                    <button onClick={() => handleDeleteDay(day.id)} title="Delete" className="p-1 hover:bg-red-50 rounded">
                      <Trash2 className="w-3 h-3 text-slate-400 hover:text-red-600" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </nav>

      <div className="p-4 border-t border-border bg-slate-50 shrink-0">
        <div className="text-xs font-bold text-slate-400 uppercase mb-2">Overall Progress</div>
        <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-pitch-green transition-all duration-500"
            style={{
              width: `${((progress?.completedDayIds?.length || 0) / (curriculum?.days?.length || 1)) * 100}%`,
            }}
          />
        </div>
        <div className="mt-2 text-[10px] text-slate-500 flex justify-between font-bold">
          <span>{progress?.completedDayIds?.length || 0} / {curriculum?.days?.length || 0} Mastered</span>
          <span>{Math.round(((progress?.completedDayIds?.length || 0) / (curriculum?.days?.length || 1)) * 100)}%</span>
        </div>
      </div>

      <NewDayModal 
        isOpen={isNewDayModalOpen} 
        onClose={() => setIsNewDayModalOpen(false)} 
      />
    </aside>
  );
}
