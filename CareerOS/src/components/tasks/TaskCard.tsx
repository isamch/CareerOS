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
interface TaskCardProps {
  task: Task;
}
export function TaskCard({ task }: TaskCardProps) {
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
  const getPriorityBorder = (priority: TaskPriority) => {
    switch (priority) {
      case TaskPriority.URGENT:
        return 'border-l-destructive';
      case TaskPriority.HIGH:
        return 'border-l-warning';
      case TaskPriority.MEDIUM:
        return 'border-l-primary';
      case TaskPriority.LOW:
        return 'border-l-muted-foreground';
      default:
        return 'border-l-transparent';
    }
  };
  const isOverdue =
  task.due_date &&
  new Date(task.due_date) < new Date() &&
  task.status !== 'DONE';
  const commentCount = task.comments?.length || 0;
  return (
    <div
      className={`bg-card border border-border border-l-4 rounded-lg p-3 shadow-sm hover:shadow-md transition-all cursor-grab active:cursor-grabbing group ${getPriorityBorder(task.priority)}`}>
      
      <div className="flex justify-between items-start mb-2">
        <span
          className={`text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded border ${getTypeColor(task.type)}`}>
          
          {task.type}
        </span>
        <div title={`Priority: ${task.priority}`}>
          {getPriorityIcon(task.priority)}
        </div>
      </div>

      <h4 className="font-medium text-foreground text-sm leading-snug mb-2 group-hover:text-primary transition-colors">
        {task.title}
      </h4>

      {task.description &&
      <p className="text-xs text-muted-foreground line-clamp-2 mb-3 flex gap-1">
          <AlignLeft className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          {task.description}
        </p>
      }

      {task.progress > 0 && task.progress < 100 &&
      <div className="mb-3">
          <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
            <span>Progress</span>
            <span>{task.progress}%</span>
          </div>
          <ProgressBar value={task.progress} size="sm" color="primary" />
        </div>
      }

      <div className="flex items-center justify-between text-xs text-muted-foreground mt-3 pt-2 border-t border-border/50">
        <div className="flex items-center gap-3">
          {task.due_date ?
          <div
            className={`flex items-center gap-1.5 ${isOverdue ? 'text-destructive font-medium' : ''}`}>
            
              <Calendar className="w-3.5 h-3.5" />
              <span>{formatRelativeDate(task.due_date)}</span>
            </div> :

          <div className="flex items-center gap-1.5 opacity-50">
              <CheckSquare className="w-3.5 h-3.5" />
              <span>No date</span>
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
    </div>);

}