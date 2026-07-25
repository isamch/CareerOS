"use client";
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Target,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus as PlusIcon,
  Calendar
} from
  'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { mockGoals } from '@/lib/mockData';
import { Goal, GoalStatus } from '@/lib/types';
import { formatDate, generateId } from '@/lib/utils';
import { useTheme } from '@/contexts/ThemeContext';
// Custom Circular Progress Component
const CircularProgress = ({
  progress,
  colorClass



}: { progress: number; colorClass: string; }) => {
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - progress / 100 * circumference;
  return (
    <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 64 64">
        <circle
          className="text-muted stroke-current"
          strokeWidth="6"
          cx="32"
          cy="32"
          r={radius}
          fill="transparent" />

        <circle
          className={`${colorClass} stroke-current transition-all duration-1000 ease-out`}
          strokeWidth="6"
          strokeLinecap="round"
          cx="32"
          cy="32"
          r={radius}
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset} />

      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-sm font-bold text-foreground">{progress}%</span>
      </div>
    </div>);

};
export default function GoalsPage() {
  const { isDark } = useTheme();
  const selectStyle = { backgroundColor: isDark ? '#1e293b' : '#f8fafc', color: isDark ? '#f8fafc' : '#0f172a' };
  const dropdownStyle = { backgroundColor: isDark ? '#1e293b' : '#ffffff', boxShadow: isDark ? '0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.4)' : '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)' };
  const [isDeadlineDropdownOpen, setIsDeadlineDropdownOpen] = useState(false);
  const [deadlineCalendarDate, setDeadlineCalendarDate] = useState(new Date());
  const [deadlineDate, setDeadlineDate] = useState('');
  const deadlineDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (deadlineDropdownRef.current && !deadlineDropdownRef.current.contains(e.target as Node)) {
        setIsDeadlineDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [goals, setGoals] = useState<Goal[]>(mockGoals);
  const [activeFilter, setActiveFilter] = useState<'ALL' | GoalStatus>('ALL');
  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const filteredGoals = goals.filter(
    (g) => activeFilter === 'ALL' || g.status === activeFilter
  );
  const activeCount = goals.filter((g) => g.status === GoalStatus.ACTIVE).length;
  const completedCount = goals.filter(
    (g) => g.status === GoalStatus.COMPLETED
  ).length;
  const overallProgress = Math.round(
    goals.reduce((acc, g) => acc + g.current_value / g.target_value, 0) /
    Math.max(goals.length, 1) *
    100
  );
  const handleSaveGoal = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newGoalData = {
      title: formData.get('title') as string,
      target_value: Number(formData.get('target_value')),
      current_value: Number(formData.get('current_value') || 0),
      linked_to: formData.get('linked_to') as string,
      deadline: formData.get('deadline') as string || undefined,
      status: formData.get('status') as GoalStatus
    };
    if (editingGoal) {
      setGoals(
        goals.map((g) =>
          g.id === editingGoal.id ?
            {
              ...g,
              ...newGoalData,
              updated_at: new Date().toISOString()
            } :
            g
        )
      );
    } else {
      setGoals([
        {
          id: generateId(),
          user_id: 'usr_admin123',
          ...newGoalData,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        } as Goal,
        ...goals]
      );
    }
    setIsModalOpen(false);
  };
  const updateProgress = (id: string, increment: number) => {
    setGoals(
      goals.map((g) => {
        if (g.id === id) {
          const newValue = Math.max(
            0,
            Math.min(g.target_value, g.current_value + increment)
          );
          const newStatus =
            newValue >= g.target_value ? GoalStatus.COMPLETED : g.status;
          return {
            ...g,
            current_value: newValue,
            status: newStatus
          };
        }
        return g;
      })
    );
  };
  const getDeadlineStatus = (deadline?: string) => {
    if (!deadline) return null;
    const days = Math.ceil(
      (new Date(deadline).getTime() - new Date().getTime()) / (
        1000 * 3600 * 24)
    );
    if (days < 0)
      return (
        <span className="text-destructive font-medium">
          Overdue by {Math.abs(days)} days
        </span>);

    if (days === 0)
      return <span className="text-warning font-medium">Due today</span>;
    if (days <= 3)
      return <span className="text-warning font-medium">{days} days left</span>;
    return <span className="text-muted-foreground">{days} days left</span>;
  };
  return (
    <DashboardLayout
      title="Goals"
      subtitle="Define and track your career objectives">

      <div className="max-w-6xl mx-auto px-4 space-y-4">

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card
          padding="sm"
          className="flex items-center gap-2.5 bg-primary/5 border-primary/20">

          <div className="p-2 bg-primary/10 rounded-full text-primary">
            <Target className="w-4.5 h-4.5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">
              Active Goals
            </p>
            <h3 className="text-lg font-bold text-foreground leading-none">
              {activeCount}
            </h3>
          </div>
        </Card>
        <Card
          padding="sm"
          className="flex items-center gap-2.5 bg-success/5 border-success/20">

          <div className="p-2 bg-success/10 rounded-full text-success">
            <CheckCircle2 className="w-4.5 h-4.5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">
              Completed
            </p>
            <h3 className="text-lg font-bold text-foreground leading-none">
              {completedCount}
            </h3>
          </div>
        </Card>
        <Card padding="sm" className="flex items-center gap-2.5">
          <CircularProgress
            progress={overallProgress}
            colorClass="text-primary" />

          <div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tight">
              Overall Progress
            </p>
            <p className="text-[9px] text-muted-foreground mt-0.5 font-medium">
              Across all goals
            </p>
          </div>
        </Card>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
        <div className="flex bg-muted/50 p-1 rounded-lg">
          {(
            [
              'ALL',
              GoalStatus.ACTIVE,
              GoalStatus.COMPLETED,
              GoalStatus.FAILED] as
            const).
            map((filter) =>
              <button
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`px-3 py-1 text-[11px] font-bold rounded transition-all ${activeFilter === filter ? 'bg-background text-foreground shadow-sm border border-border/50' : 'text-muted-foreground hover:text-foreground'}`}>

                {filter === 'ALL' ?
                  'All Goals' :
                  filter.charAt(0) + filter.slice(1).toLowerCase()}
              </button>
            )}
        </div>
        <Button
          onClick={() => {
            setEditingGoal(null);
            setDeadlineDate('');
            setDeadlineCalendarDate(new Date());
            setIsModalOpen(true);
          }}
          icon={<Plus className="w-3.5 h-3.5" />}
          size="sm"
          className="h-7 text-[10px]">

          New Goal
        </Button>
      </div>

      {/* Goals List */}
      <div className="space-y-4">
        <AnimatePresence>
          {filteredGoals.map((goal) => {
            const progress = Math.min(
              100,
              Math.round(goal.current_value / goal.target_value * 100)
            );
            const isCompleted = goal.status === GoalStatus.COMPLETED;
            const isFailed = goal.status === GoalStatus.FAILED;
            const isExpanded = expandedGoalId === goal.id;
            let colorClass = 'text-primary';
            let barColor: 'primary' | 'success' | 'warning' | 'accent' =
              'primary';
            if (isCompleted || progress >= 100) {
              colorClass = 'text-success';
              barColor = 'success';
            } else if (isFailed) {
              colorClass = 'text-destructive';
              barColor = 'accent';
            } else if (progress > 75) {
              colorClass = 'text-success';
              barColor = 'success';
            } else if (progress > 25) {
              colorClass = 'text-warning';
              barColor = 'warning';
            }
            return (
              <motion.div
                key={goal.id}
                layout
                initial={{
                  opacity: 0,
                  y: 20
                }}
                animate={{
                  opacity: 1,
                  y: 0
                }}
                exit={{
                  opacity: 0,
                  scale: 0.95
                }}
                className={`bg-card border border-border rounded-xl overflow-hidden shadow-sm transition-colors ${isCompleted ? 'bg-success/5 border-success/20' : ''} ${isFailed ? 'opacity-75 bg-muted/50' : ''}`}>

                {/* Main Row */}
                <div
                  className="p-4 flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => setExpandedGoalId(isExpanded ? null : goal.id)}>

                  <CircularProgress
                    progress={progress}
                    colorClass={colorClass} />


                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <h3
                        className={`text-sm font-bold truncate ${isFailed ? 'line-through text-muted-foreground' : 'text-foreground'}`}>

                        {goal.title}
                      </h3>
                      {isCompleted &&
                        <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
                      }
                      {isFailed &&
                        <XCircle className="w-5 h-5 text-destructive shrink-0" />
                      }
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[10px]">
                      {goal.linked_to &&
                        <Badge variant="outline" className="capitalize text-[9px] h-3.5 px-1 font-bold">
                          {goal.linked_to}
                        </Badge>
                      }
                      {goal.deadline &&
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                          {getDeadlineStatus(goal.deadline)}
                        </div>
                      }
                    </div>
                  </div>

                  <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end mt-2 sm:mt-0">
                    <div className="text-right">
                      <div className="text-lg font-bold text-foreground">
                        {goal.current_value}{' '}
                        <span className="text-sm text-muted-foreground font-normal">
                          / {goal.target_value}
                        </span>
                      </div>
                      <Badge
                        variant={
                          isCompleted ?
                            'success' :
                            isFailed ?
                              'destructive' :
                              'primary'
                        }
                        size="sm"
                        className="mt-1">

                        {goal.status}
                      </Badge>
                    </div>
                    <div className="text-muted-foreground">
                      {isExpanded ?
                        <ChevronUp className="w-5 h-5" /> :

                        <ChevronDown className="w-5 h-5" />
                      }
                    </div>
                  </div>
                </div>

                {/* Expanded Detail Panel */}
                <AnimatePresence>
                  {isExpanded &&
                    <motion.div
                      initial={{
                        height: 0,
                        opacity: 0
                      }}
                      animate={{
                        height: 'auto',
                        opacity: 1
                      }}
                      exit={{
                        height: 0,
                        opacity: 0
                      }}
                      className="border-t border-border bg-muted/10">

                      <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-2 space-y-4">
                          <div>
                            <h4 className="text-sm font-medium text-foreground mb-2">
                              Update Progress
                            </h4>
                            <div className="flex items-center gap-4">
                              <ProgressBar
                                value={progress}
                                color={barColor}
                                className="flex-1" />

                              <div className="flex items-center gap-1 bg-background border border-border rounded-lg p-1 shadow-sm">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateProgress(goal.id, -1);
                                  }}
                                  disabled={
                                    goal.current_value <= 0 || isCompleted
                                  }
                                  className="p-1.5 hover:bg-primary/10 rounded text-muted-foreground disabled:opacity-50">

                                  <Minus className="w-4 h-4" />
                                </button>
                                <span className="w-8 text-center font-medium text-sm">
                                  {goal.current_value}
                                </span>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateProgress(goal.id, 1);
                                  }}
                                  disabled={
                                    goal.current_value >= goal.target_value ||
                                    isCompleted
                                  }
                                  className="p-1.5 hover:bg-primary/10 rounded text-muted-foreground disabled:opacity-50">

                                  <PlusIcon className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="md:col-span-1 space-y-4">
                          <div className="border-t md:border-t-0 md:border-l border-border pt-4 md:pt-0 md:pl-6">
                            <div className="flex items-center justify-between mb-3">
                              <h4 className="text-sm font-medium text-foreground">Activity Log</h4>
                              <div className="flex gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 w-7 p-0"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingGoal(goal);
                                    setDeadlineDate(goal.deadline?.split('T')[0] || '');
                                    setIsModalOpen(true);
                                  }}>
                                  <Edit2 className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 w-7 p-0 text-destructive hover:bg-destructive/15"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setGoals(goals.filter((g) => g.id !== goal.id));
                                  }}>
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              </div>
                            </div>
                            <div className="space-y-3 text-sm">
                              <div className="flex gap-2">
                                <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                                <div>
                                  <p className="text-foreground">Goal created</p>
                                  <p className="text-xs text-muted-foreground">
                                    {formatDate(goal.created_at)}
                                  </p>
                                </div>
                              </div>
                              {goal.updated_at !== goal.created_at &&
                                <div className="flex gap-2">
                                  <div className="w-2 h-2 rounded-full bg-muted-foreground mt-1.5 shrink-0" />
                                  <div>
                                    <p className="text-foreground">Last updated</p>
                                    <p className="text-xs text-muted-foreground">
                                      {formatDate(goal.updated_at)}
                                    </p>
                                  </div>
                                </div>
                              }
                              {isCompleted &&
                                <div className="flex gap-2">
                                  <div className="w-2 h-2 rounded-full bg-success mt-1.5 shrink-0" />
                                  <div>
                                    <p className="text-success font-medium">Goal achieved!</p>
                                  </div>
                                </div>
                              }
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  }
                </AnimatePresence>
              </motion.div>);

          })}
        </AnimatePresence>

        {filteredGoals.length === 0 &&
          <div className="text-center py-12 bg-card border border-border border-dashed rounded-xl">
            <Target className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-20" />
            <h3 className="text-lg font-medium text-foreground">
              No goals found
            </h3>
            <p className="text-muted-foreground mb-4">
              You don't have any goals matching this filter.
            </p>
            <Button
              onClick={() => {
                setEditingGoal(null);
                setDeadlineDate('');
                setDeadlineCalendarDate(new Date());
                setIsModalOpen(true);
              }}>

              Create a Goal
            </Button>
          </div>
        }
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingGoal ? 'Edit Goal' : 'Create New Goal'}
        description="Set a measurable target to keep your job search on track.">

        <form onSubmit={handleSaveGoal} className="space-y-4 py-4">
          <Input
            label="Goal Title"
            name="title"
            placeholder="e.g., Apply to 50 jobs"
            defaultValue={editingGoal?.title}
            required />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Target Value"
              name="target_value"
              type="number"
              min="1"
              defaultValue={editingGoal?.target_value || 10}
              required />

            {editingGoal &&
              <Input
                label="Current Value"
                name="current_value"
                type="number"
                min="0"
                defaultValue={editingGoal.current_value}
                required />

            }
          </div>
          <Select
            label="Linked To (Optional)"
            name="linked_to"
            options={[
              {
                value: '',
                label: 'None'
              },
              {
                value: 'applications',
                label: 'Applications'
              },
              {
                value: 'interviews',
                label: 'Interviews'
              },
              {
                value: 'tasks',
                label: 'Tasks'
              }]
            }
            defaultValue={editingGoal?.linked_to || ''} />

          <input type="hidden" name="deadline" value={deadlineDate} />
          <div className="space-y-1.5" ref={deadlineDropdownRef}>
            <label className="text-sm font-medium text-foreground">Deadline (Optional)</label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsDeadlineDropdownOpen(!isDeadlineDropdownOpen)}
                className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 transition-all"
                style={selectStyle}
              >
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className={!deadlineDate ? 'text-muted-foreground' : ''}>
                    {deadlineDate ? new Date(deadlineDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Set deadline'}
                  </span>
                </div>
                <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isDeadlineDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              {isDeadlineDropdownOpen && (
                <div
                  className="absolute z-[100] w-[280px] mt-1 rounded-lg border border-border shadow-xl p-3"
                  style={dropdownStyle}
                >
                  <div className="flex items-center justify-between mb-3">
                    <button type="button" onClick={() => setDeadlineCalendarDate(new Date(deadlineCalendarDate.getFullYear(), deadlineCalendarDate.getMonth() - 1, 1))} className="p-1 rounded hover:bg-primary/10 transition-colors">
                      <ChevronDown className="w-4 h-4 text-muted-foreground rotate-90" />
                    </button>
                    <span className="text-sm font-semibold text-foreground">
                      {deadlineCalendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                    </span>
                    <button type="button" onClick={() => setDeadlineCalendarDate(new Date(deadlineCalendarDate.getFullYear(), deadlineCalendarDate.getMonth() + 1, 1))} className="p-1 rounded hover:bg-primary/10 transition-colors">
                      <ChevronDown className="w-4 h-4 text-muted-foreground -rotate-90" />
                    </button>
                  </div>
                  <div className="grid grid-cols-7 gap-0.5 mb-1">
                    {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
                      <div key={d} className="text-[10px] font-semibold text-muted-foreground text-center py-1">{d}</div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-0.5">
                    {(() => {
                      const year = deadlineCalendarDate.getFullYear();
                      const month = deadlineCalendarDate.getMonth();
                      const firstDay = new Date(year, month, 1).getDay();
                      const daysInMonth = new Date(year, month + 1, 0).getDate();
                      const daysInPrevMonth = new Date(year, month, 0).getDate();
                      const today = new Date();
                      const cells: React.ReactNode[] = [];
                      for (let i = 0; i < firstDay; i++) {
                        const day = daysInPrevMonth - firstDay + i + 1;
                        cells.push(
                          <button key={`prev-${i}`} type="button" className="w-8 h-8 text-xs rounded-md text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => setDeadlineCalendarDate(new Date(year, month - 1, day))}>
                            {day}
                          </button>
                        );
                      }
                      for (let day = 1; day <= daysInMonth; day++) {
                        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                        const isSelected = deadlineDate === dateStr;
                        const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
                        cells.push(
                          <button
                            key={`current-${day}`}
                            type="button"
                            onClick={() => { setDeadlineDate(dateStr); setIsDeadlineDropdownOpen(false); }}
                            className={`w-8 h-8 text-xs rounded-md transition-colors flex items-center justify-center font-medium ${
                              isSelected ? 'bg-primary text-white' :
                              isToday ? 'bg-primary/10 text-primary ring-1 ring-primary/30' :
                              'text-foreground hover:bg-primary/10'
                            }`}
                          >
                            {day}
                          </button>
                        );
                      }
                      const remaining = 42 - cells.length;
                      for (let i = 1; i <= remaining; i++) {
                        cells.push(
                          <button key={`next-${i}`} type="button" className="w-8 h-8 text-xs rounded-md text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => setDeadlineCalendarDate(new Date(year, month + 1, i))}>
                            {i}
                          </button>
                        );
                      }
                      return cells;
                    })()}
                  </div>
                  <div className="mt-2 pt-2 border-t border-border flex justify-between">
                    <button type="button" onClick={() => { setDeadlineDate(''); setIsDeadlineDropdownOpen(false); }} className="text-xs text-muted-foreground hover:text-foreground">Clear</button>
                    <button
                      type="button"
                      onClick={() => {
                        const today = new Date();
                        const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                        setDeadlineDate(dateStr);
                        setDeadlineCalendarDate(today);
                        setIsDeadlineDropdownOpen(false);
                      }}
                      className="text-xs text-primary font-medium hover:underline"
                    >
                      Today
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {editingGoal &&
            <Select
              label="Status"
              name="status"
              options={[
                {
                  value: GoalStatus.ACTIVE,
                  label: 'Active'
                },
                {
                  value: GoalStatus.COMPLETED,
                  label: 'Completed'
                },
                {
                  value: GoalStatus.FAILED,
                  label: 'Failed'
                }]
              }
              defaultValue={editingGoal.status} />

          }
          <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-border">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsModalOpen(false)}>

              Cancel
            </Button>
            <Button type="submit">
              {editingGoal ? 'Save Changes' : 'Create Goal'}
            </Button>
          </div>
        </form>
      </Modal>
      </div>
    </DashboardLayout>);

}