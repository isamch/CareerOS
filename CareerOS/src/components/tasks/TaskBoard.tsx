import React, { useState } from 'react';
import { Task, TaskStatus } from '@/lib/types';
import { TaskCard } from './TaskCard';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, PlusCircle } from 'lucide-react';
interface TaskBoardProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onAdd: (status: TaskStatus) => void;
  onStatusChange: (taskId: string, newStatus: TaskStatus, targetTaskId?: string, position?: 'top' | 'bottom') => void;
}

const TaskCardSkeleton = () => (
  <div className="w-full h-24 border border-border rounded-lg bg-card p-3 opacity-60 dark:opacity-40 relative animate-pulse">
    <div className="flex justify-between items-start mb-2">
      <div className="w-12 h-3 bg-muted rounded" />
      <div className="w-4 h-4 bg-muted rounded-full" />
    </div>
    <div className="w-full h-3 bg-muted rounded mb-1.5" />
    <div className="w-2/3 h-3 bg-muted rounded" />
    
    <div className="absolute inset-0 flex items-center justify-center bg-primary/5 rounded-lg border-2 border-dashed border-primary/20">
       <span className="text-[9px] font-bold text-primary/60 uppercase tracking-widest bg-background px-2 py-0.5 rounded-full border border-primary/10">
         Drop Here
       </span>
    </div>
  </div>
);
export function TaskBoard({
  tasks,
  onTaskClick,
  onAdd,
  onStatusChange
}: TaskBoardProps) {
  const [draggedOverColumn, setDraggedOverColumn] = useState<TaskStatus | null>(null);
  const [draggedOverTaskId, setDraggedOverTaskId] = useState<string | null>(null);
  const [dropPosition, setDropPosition] = useState<'top' | 'bottom' | null>(null);

  const columns = [
    { id: TaskStatus.TODO, title: 'To Do', lightBg: 'bg-blue-50/40', darkBg: 'dark:bg-black/40', borderColor: 'border-blue-200/50 dark:border-transparent' },
    { id: TaskStatus.IN_PROGRESS, title: 'In Progress', lightBg: 'bg-amber-50/40', darkBg: 'dark:bg-black/40', borderColor: 'border-amber-200/50 dark:border-transparent' },
    { id: TaskStatus.DONE, title: 'Done', lightBg: 'bg-emerald-50/40', darkBg: 'dark:bg-black/40', borderColor: 'border-emerald-200/50 dark:border-transparent' }
  ];

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('taskId', taskId);
    e.dataTransfer.effectAllowed = 'move';
    // Remove opacity-50 as requested by user
  };
  const handleDragEnd = (_e: React.DragEvent) => {
    // No opacity cleanup needed anymore
  };
  const handleDragOver = (e: React.DragEvent, status: TaskStatus, taskId?: string) => {
    e.preventDefault();
    if (draggedOverColumn !== status) {
      setDraggedOverColumn(status);
    }

    if (taskId) {
      const rect = e.currentTarget.getBoundingClientRect();
      const relativeY = e.clientY - rect.top;
      const position = relativeY < rect.height / 2 ? 'top' : 'bottom';
      
      if (draggedOverTaskId !== taskId || dropPosition !== position) {
        setDraggedOverTaskId(taskId);
        setDropPosition(position);
      }
    } else {
      if (draggedOverTaskId !== null) {
        setDraggedOverTaskId(null);
        setDropPosition(null);
      }
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    // Only clear if we are actually leaving the column area
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;

    if (x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom) {
      setDraggedOverColumn(null);
      setDraggedOverTaskId(null);
      setDropPosition(null);
    }
  };

  const handleDrop = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('taskId');
    const targetId = draggedOverTaskId;
    const pos = dropPosition;

    setDraggedOverColumn(null);
    setDraggedOverTaskId(null);
    setDropPosition(null);

    if (taskId) {
      onStatusChange(taskId, status, targetId || undefined, pos || undefined);
    }
  };
  return (
    <div className="flex flex-col md:flex-row gap-3 h-full min-h-[500px] overflow-x-auto pb-4">
      {columns.map((column) => {
        const columnTasks = tasks.filter((t) => t.status === column.id);
        return (
          <div
            key={column.id}
            className={`flex-1 min-w-[300px] flex flex-col rounded-2xl border-t-2 border-b border-x border-t-border dark:border-t-black/40 ${column.borderColor} p-4 transition-all duration-300 backdrop-blur-md ${draggedOverColumn === column.id ? `${column.lightBg.replace('/40', '/60')} dark:bg-black/60 shadow-lg dark:shadow-[inset_0_8px_20px_rgba(0,0,0,0.7)]` : `${column.lightBg} dark:bg-black/40 shadow-sm dark:shadow-[inset_0_4px_12px_rgba(0,0,0,0.5)]`}`}
            onDragOver={(e) => handleDragOver(e, column.id)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, column.id)}>

            <div className="flex items-center justify-between mb-2 px-1">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  {column.title}
                </h3>
                <span className="text-xs font-medium bg-background text-muted-foreground px-1.5 py-0.5 rounded-md border border-border shadow-sm">
                  {columnTasks.length}
                </span>
              </div>
              <button
                onClick={() => onAdd(column.id)}
                className="p-1 rounded hover:bg-background text-muted-foreground transition-colors">

                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 flex flex-col gap-1.5 min-h-[150px]">
              <AnimatePresence mode="popLayout">
                {columnTasks.map((task) => (
                  <React.Fragment key={task.id}>
                    {/* Inline Skeleton BEFORE task */}
                    {draggedOverTaskId === task.id && dropPosition === 'top' && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="py-1">
                        <TaskCardSkeleton />
                      </motion.div>
                    )}

                    <motion.div
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      draggable
                      onDragStart={(e: any) => handleDragStart(e, task.id)}
                      onDragEnd={handleDragEnd as any}
                      onDragOver={(e) => handleDragOver(e, column.id, task.id)}
                      onClick={() => onTaskClick(task)}
                      className="cursor-grab active:cursor-grabbing">

                      <TaskCard task={task} />
                    </motion.div>

                    {/* Inline Skeleton AFTER task */}
                    {draggedOverTaskId === task.id && dropPosition === 'bottom' && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="py-1">
                        <TaskCardSkeleton />
                      </motion.div>
                    )}
                  </React.Fragment>
                ))}
              </AnimatePresence>

              {/* Default Skeleton at end if no task hovered but column is active */}
              {draggedOverColumn === column.id && !draggedOverTaskId && (
                <div className="py-1">
                   <TaskCardSkeleton />
                </div>
              )}

              {columnTasks.length === 0 && draggedOverColumn !== column.id &&
                <div className="h-24 border-2 border-dashed border-border/40 dark:border-border/50 rounded-xl flex items-center justify-center text-xs text-muted-foreground/40 bg-white/5 dark:bg-background/5 transition-colors group-hover:border-border/60">
                   <div className="flex flex-col items-center gap-1">
                      <PlusCircle className="w-5 h-5 opacity-20" />
                      <span>Drop tasks here</span>
                   </div>
                </div>
              }
            </div>
          </div>);

      })}
    </div>);

}