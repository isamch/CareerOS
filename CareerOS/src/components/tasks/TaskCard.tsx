import React from 'react';
import { Task, TaskType, TaskPriority } from '@/lib/types';
import { formatRelativeDate } from '@/lib/utils';
import {
  Calendar,
  CheckSquare,
  AlignLeft,
  MessageSquare,
  AlertCircle,
  ArrowUpCircle,
  ArrowDownCircle,
  MinusCircle } from
'lucide-react';
import { ProgressBar } from '../ui/ProgressBar';
import { Checkbox } from '../ui/Checkbox';
import { motion } from 'framer-motion';
interface TaskCardProps {
  task: Task;
  selected?: boolean;
  onToggleSelect?: () => void;
}
export function TaskCard({ task, selected = false, onToggleSelect }: TaskCardProps) {
  const getTypeColor = (type: TaskType) => {
    switch (type) {
      case TaskType.LEARNING:
        return 'bg-primary/10 text-primary border-primary/20';
      case TaskType.APPLYING:
        return 'bg-success/10 text-success border-success/20';
      case TaskType.PREPARATION:
        return 'bg-warning/10 text-warning-foreground border-warning/20';
      case TaskType.NETWORKING:
        return 'bg-accent/10 text-accent border-accent/20';
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  };
  const getPriorityIcon = (priority: TaskPriority) => {
    switch (priority) {
      case TaskPriority.URGENT:
        return <AlertCircle className="w-3.5 h-3.5 text-destructive" />;
      case TaskPriority.HIGH:
        return <ArrowUpCircle className="w-3.5 h-3.5 text-warning" />;
      case TaskPriority.MEDIUM:
        return <MinusCircle className="w-3.5 h-3.5 text-primary" />;
      case TaskPriority.LOW:
        return <ArrowDownCircle className="w-3.5 h-3.5 text-muted-foreground" />;
      default:
        return null;
    }
  };

  const isOverdue =
  task.due_date &&
  new Date(task.due_date) < new Date() &&
  task.status !== 'DONE';

  const commentCount = task.comments?.length || 0;

  return (
    <motion.div
      layout
      layoutId={task.id}
      className={`bg-card border rounded-xl p-4 shadow-sm hover:shadow-md hover:border-primary/30 transition-all cursor-grab active:cursor-grabbing group ${selected ? 'border-primary/60 ring-1 ring-primary/20' : 'border-border'}`}>
      
      <div className="flex justify-between items-start mb-2">
        <div className="flex items-center gap-2">
          {onToggleSelect &&
            <Checkbox
              size="sm"
              checked={selected}
              onChange={onToggleSelect}
              label={`Select ${task.title}`}
            />
          }
          <span
            className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md border ${getTypeColor(task.type)}`}>
            {task.type}
          </span>
          <div className={`w-1.5 h-1.5 rounded-full ${task.priority === 'URGENT' ? 'bg-destructive animate-pulse' : 
            task.priority === 'HIGH' ? 'bg-warning' : 
            task.priority === 'MEDIUM' ? 'bg-primary' : 'bg-muted-foreground'}`} />
        </div>
        <div title={`Priority: ${task.priority}`} className="opacity-60 group-hover:opacity-100 transition-opacity">
          {getPriorityIcon(task.priority)}
        </div>
      </div>

      <h4 className="font-semibold text-foreground text-sm leading-tight mb-2 group-hover:text-primary transition-colors">
        {task.title}
      </h4>

      {task.description &&
      <p className="text-xs text-muted-foreground line-clamp-2 mb-2.5 flex gap-1.5">
          <AlignLeft className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          {task.description}
        </p>
      }

      {task.progress > 0 && task.progress < 100 &&
      <div className="mb-2.5">
          <div className="flex justify-between text-[9px] text-muted-foreground mb-1">
            <span>Progress</span>
            <span>{task.progress}%</span>
          </div>
          <ProgressBar value={task.progress} size="sm" color="primary" />
        </div>
      }

      <div className="flex items-center justify-between text-xs text-muted-foreground mt-3 pt-2.5 border-t border-border/40">
        <div className="flex items-center gap-3">
          {task.due_date ?
          <div
            className={`flex items-center gap-1.5 ${isOverdue ? 'text-destructive font-medium' : ''}`}>
            
              <Calendar className="w-3.5 h-3.5" />
              <span>{formatRelativeDate(task.due_date)}</span>
            </div> :

          <div className="flex items-center gap-1.5 opacity-50">
              <CheckSquare className="w-3.5 h-3.5" />
              <span className="text-xs">No date</span>
            </div>
          }
        </div>

        {commentCount > 0 &&
        <div className="flex items-center gap-1 text-muted-foreground">
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{commentCount}</span>
          </div>
        }
      </div>
    </motion.div>);

}