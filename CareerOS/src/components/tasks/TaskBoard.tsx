import React from 'react';
import { Task, TaskStatus } from '@/lib/types';
import { TaskCard } from './TaskCard';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
interface TaskBoardProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onAdd: (status: TaskStatus) => void;
  onStatusChange: (taskId: string, newStatus: TaskStatus) => void;
}
export function TaskBoard({
  tasks,
  onTaskClick,
  onAdd,
  onStatusChange
}: TaskBoardProps) {
  const columns = [
  {
    id: TaskStatus.TODO,
    title: 'To Do',
    color: 'bg-muted/50'
  },
  {
    id: TaskStatus.IN_PROGRESS,
    title: 'In Progress',
    color: 'bg-primary/5'
  },
  {
    id: TaskStatus.DONE,
    title: 'Done',
    color: 'bg-success/5'
  }];

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('taskId', taskId);
    // Add a slight delay to allow the drag image to be captured before changing opacity
    setTimeout(() => {
      if (e.target instanceof HTMLElement) {
        e.target.classList.add('opacity-50');
      }
    }, 0);
  };
  const handleDragEnd = (e: React.DragEvent) => {
    if (e.target instanceof HTMLElement) {
      e.target.classList.remove('opacity-50');
    }
  };
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };
  const handleDrop = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('taskId');
    if (taskId) {
      onStatusChange(taskId, status);
    }
  };
  return (
    <div className="flex flex-col md:flex-row gap-4 h-full min-h-[500px] overflow-x-auto pb-4">
      {columns.map((column) => {
        const columnTasks = tasks.filter((t) => t.status === column.id);
        return (
          <div
            key={column.id}
            className={`flex-1 min-w-[300px] flex flex-col rounded-xl border border-border/50 p-3 ${column.color}`}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, column.id)}>
            
            <div className="flex items-center justify-between mb-3 px-1">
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

            <div className="flex-1 flex flex-col gap-2">
              {columnTasks.map((task) =>
              <motion.div
                key={task.id}
                layoutId={task.id}
                draggable
                onDragStart={(e: any) => handleDragStart(e, task.id)}
                onDragEnd={handleDragEnd}
                onClick={() => onTaskClick(task)}>
                
                  <TaskCard task={task} />
                </motion.div>
              )}

              {columnTasks.length === 0 &&
              <div className="h-20 border-2 border-dashed border-border/50 rounded-lg flex items-center justify-center text-xs text-muted-foreground/50">
                  Drop tasks here
                </div>
              }
            </div>
          </div>);

      })}
    </div>);

}