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
  Calendar,
  Send,
  MessageSquare
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Modal } from '@/components/ui/Modal';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { CardsSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { Input } from '@/components/ui/Input';
import { FloatingMenu } from '@/components/ui/FloatingMenu';
import {
  createGoal,
  createGoalNote,
  deleteGoal,
  deleteGoalNote,
  listGoals,
  updateGoal
} from '@/lib/data';
import { useAsyncData } from '@/lib/hooks/useAsyncData';
import { Goal, GoalStatus } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import { useTheme } from '@/contexts/ThemeContext';

const CircularProgress = ({ progress, colorClass }: { progress: number; colorClass: string }) => {
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - progress / 100 * circumference;
  return (
    <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 64 64">
        <circle className="text-muted stroke-current" strokeWidth="5" cx="32" cy="32" r={radius} fill="transparent" />
        <circle className={`${colorClass} stroke-current transition-all duration-1000 ease-out`} strokeWidth="5" strokeLinecap="round" cx="32" cy="32" r={radius} fill="transparent" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-sm font-bold text-foreground">{progress}%</span>
      </div>
    </div>
  );
};

export default function GoalsPage() {
  const { isDark } = useTheme();
  const toast = useToast();
  const selectStyle = { backgroundColor: isDark ? '#1e293b' : '#f8fafc', color: isDark ? '#f8fafc' : '#0f172a' };

  const { data: goalsData, setData: setGoals, loading: goalsLoading } = useAsyncData(() => listGoals(), []);
  const goals = goalsData ?? [];
  const [activeFilter, setActiveFilter] = useState<'ALL' | GoalStatus>('ALL');
  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [isSavingGoal, setIsSavingGoal] = useState(false);
  const [isDeletingGoal, setIsDeletingGoal] = useState(false);
  const [busyProgressId, setBusyProgressId] = useState<string | null>(null);
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [busyNoteId, setBusyNoteId] = useState<string | null>(null);

  // Notes state
  const [newNoteText, setNewNoteText] = useState('');

  // Delete modal
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string | null }>({ isOpen: false, id: null });

  // Custom dropdown state for modal
  const [modalLinkedTo, setModalLinkedTo] = useState<string>('');
  const [modalStatus, setModalStatus] = useState<GoalStatus>(GoalStatus.ACTIVE);
  const [openModalDropdown, setOpenModalDropdown] = useState<'linkedTo' | 'status' | null>(null);

  // Calendar state
  const [deadlineDate, setDeadlineDate] = useState('');
  const [deadlineCalendarDate, setDeadlineCalendarDate] = useState(new Date());
  const [isDeadlineDropdownOpen, setIsDeadlineDropdownOpen] = useState(false);
  const deadlineTriggerRef = useRef<HTMLButtonElement>(null);

  // Trigger refs for custom dropdowns
  const linkedToRef = useRef<HTMLButtonElement>(null);
  const statusRef = useRef<HTMLButtonElement>(null);

  // Close dropdowns
  useEffect(() => {
    const handleMouseDownOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-dropdown]')) return;
      setOpenModalDropdown(null);
      setIsDeadlineDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleMouseDownOutside);
    return () => document.removeEventListener('mousedown', handleMouseDownOutside);
  }, []);

  const filteredGoals = goals.filter((g) => activeFilter === 'ALL' || g.status === activeFilter);
  const activeCount = goals.filter((g) => g.status === GoalStatus.ACTIVE).length;
  const completedCount = goals.filter((g) => g.status === GoalStatus.COMPLETED).length;
  const overallProgress = Math.round(
    (goals.reduce(
      (acc, g) => acc + (g.target_value > 0 ? Math.min(1, g.current_value / g.target_value) : 0),
      0
    ) /
      Math.max(goals.length, 1)) *
      100
  );

  const handleSaveGoal = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSavingGoal) return;
    const formData = new FormData(e.currentTarget);
    setIsSavingGoal(true);
    const newGoalData = {
      title: formData.get('title') as string,
      target_value: Number(formData.get('target_value')),
      current_value: Number(formData.get('current_value') || 0),
      linked_to: modalLinkedTo || null,
      deadline: deadlineDate ? new Date(`${deadlineDate}T12:00:00`).toISOString() : null,
      status: modalStatus
    };
    try {
      if (editingGoal) {
        const updated = await updateGoal(editingGoal.id, newGoalData);
        setGoals((prev) => (prev ?? []).map((g) => (g.id === editingGoal.id ? { ...updated, notes: g.notes } : g)));
      } else {
        const created = await createGoal(newGoalData);
        setGoals((prev) => [{ ...created, notes: [] }, ...(prev ?? [])]);
      }
      setIsModalOpen(false);
      toast.success(editingGoal ? 'Goal updated.' : 'Goal created.');
      resetModalState();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save the goal');
    } finally {
      setIsSavingGoal(false);
    }
  };

  const resetModalState = () => {
    setModalLinkedTo('');
    setModalStatus(GoalStatus.ACTIVE);
    setDeadlineDate('');
    setDeadlineCalendarDate(new Date());
    setEditingGoal(null);
    setOpenModalDropdown(null);
    setIsDeadlineDropdownOpen(false);
  };

  const openEditModal = (goal: Goal) => {
    setEditingGoal(goal);
    setModalLinkedTo(goal.linked_to || '');
    setModalStatus(goal.status);
    setDeadlineDate(goal.deadline?.split('T')[0] || '');
    setIsModalOpen(true);
  };

  const updateProgress = async (id: string, increment: number) => {
    const goal = goals.find((g) => g.id === id);
    if (!goal || busyProgressId) return;
    if (goal.target_value <= 0) return;
    const newValue = Math.max(0, Math.min(goal.target_value, goal.current_value + increment));
    const newStatus = newValue >= goal.target_value ? GoalStatus.COMPLETED : goal.status;
    setBusyProgressId(id);
    setGoals((prev) =>
      (prev ?? []).map((g) =>
        g.id === id ? { ...g, current_value: newValue, status: newStatus } : g
      )
    );
    try {
      await updateGoal(id, { current_value: newValue, status: newStatus });
    } catch (error) {
      setGoals((prev) =>
        (prev ?? []).map((g) =>
          g.id === id ? { ...g, current_value: goal.current_value, status: goal.status } : g
        )
      );
      toast.error(error instanceof Error ? error.message : 'Could not update the progress');
    } finally {
      setBusyProgressId(null);
    }
  };

  const addNote = async (goalId: string) => {
    if (!newNoteText.trim() || isAddingNote) return;
    setIsAddingNote(true);
    try {
      const note = await createGoalNote(goalId, newNoteText.trim());
      setGoals((prev) =>
        (prev ?? []).map((g) =>
          g.id === goalId ? { ...g, notes: [...(g.notes || []), note] } : g
        )
      );
      setNewNoteText('');
      toast.success('Note added.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not add the note');
    } finally {
      setIsAddingNote(false);
    }
  };

  const deleteNote = async (goalId: string, noteId: string) => {
    if (busyNoteId) return;
    setBusyNoteId(noteId);
    try {
      await deleteGoalNote(noteId);
      setGoals((prev) =>
        (prev ?? []).map((g) =>
          g.id === goalId ? { ...g, notes: (g.notes || []).filter((n) => n.id !== noteId) } : g
        )
      );
      toast.success('Note deleted.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the note');
    } finally {
      setBusyNoteId(null);
    }
  };

  const handleDeleteGoal = async () => {
    if (!deleteModal.id || isDeletingGoal) return;
    setIsDeletingGoal(true);
    try {
      await deleteGoal(deleteModal.id);
      setGoals((prev) => (prev ?? []).filter((g) => g.id !== deleteModal.id));
      setDeleteModal({ isOpen: false, id: null });
      toast.success('Goal deleted.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the goal');
    } finally {
      setIsDeletingGoal(false);
    }
  };

  const getDeadlineStatus = (deadline?: string) => {
    if (!deadline) return null;
    const days = Math.ceil((new Date(deadline).getTime() - new Date().getTime()) / (1000 * 3600 * 24));
    if (days < 0) return <span className="text-destructive font-medium">Overdue by {Math.abs(days)} days</span>;
    if (days === 0) return <span className="text-warning font-medium">Due today</span>;
    if (days <= 3) return <span className="text-warning font-medium">{days} days left</span>;
    return <span className="text-muted-foreground">{days} days left</span>;
  };

  const LINKED_TO_OPTIONS = [
    { value: '', label: 'None' },
    { value: 'applications', label: 'Applications' },
    { value: 'interviews', label: 'Interviews' },
    { value: 'tasks', label: 'Tasks' }
  ];

  const STATUS_OPTIONS = [
    { value: GoalStatus.ACTIVE, label: 'Active', color: 'bg-primary/20 text-primary' },
    { value: GoalStatus.COMPLETED, label: 'Completed', color: 'bg-success/20 text-success' },
    { value: GoalStatus.FAILED, label: 'Failed', color: 'bg-destructive/20 text-destructive' }
  ];

  return (
    <DashboardLayout title="Goals" subtitle="Define and track your career objectives">
      <div className="space-y-4">

        {/* Statistics Banner */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }}
            className="bg-card border border-border rounded-xl p-5 shadow-sm hover:shadow-md transition-all group">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 bg-primary/10 text-primary transition-transform group-hover:scale-110 duration-300">
                <Target className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-bold text-foreground leading-none tracking-tight">{activeCount}</span>
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80 mt-1">Active Goals</span>
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="bg-card border border-border rounded-xl p-5 shadow-sm hover:shadow-md transition-all group">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 bg-success/10 text-success transition-transform group-hover:scale-110 duration-300">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-bold text-foreground leading-none tracking-tight">{completedCount}</span>
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80 mt-1">Completed</span>
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="bg-card border border-border rounded-xl p-5 shadow-sm hover:shadow-md transition-all group">
            <div className="flex items-center gap-3">
              <CircularProgress progress={overallProgress} colorClass="text-primary" />
              <div className="flex flex-col">
                <span className="text-xl font-bold text-foreground leading-none tracking-tight">{overallProgress}%</span>
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80 mt-1">Overall Progress</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex bg-muted/50 p-1 rounded-lg">
            {(['ALL', GoalStatus.ACTIVE, GoalStatus.COMPLETED, GoalStatus.FAILED] as const).map((filter) => (
              <button key={filter} onClick={() => setActiveFilter(filter)}
                className={`px-3 py-1.5 text-xs font-bold rounded transition-all ${activeFilter === filter ? 'bg-background text-foreground shadow-sm border border-border/50' : 'text-muted-foreground hover:text-foreground'}`}>
                {filter === 'ALL' ? 'All Goals' : filter.charAt(0) + filter.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
          <Button onClick={() => { resetModalState(); setIsModalOpen(true); }} icon={<Plus className="w-4 h-4" />} size="sm" className="h-8 text-xs">
            New Goal
          </Button>
        </div>

        {/* Goals List */}
        {goalsLoading && <CardsSkeleton count={3} />}
        <div className={goalsLoading ? 'hidden' : 'space-y-4'}>
          <AnimatePresence>
            {filteredGoals.map((goal) => {
              const progress =
                goal.target_value > 0
                  ? Math.min(100, Math.round((goal.current_value / goal.target_value) * 100))
                  : 0;
              const isCompleted = goal.status === GoalStatus.COMPLETED;
              const isFailed = goal.status === GoalStatus.FAILED;
              const isExpanded = expandedGoalId === goal.id;
              let colorClass = 'text-primary';
              let barColor: 'primary' | 'success' | 'warning' | 'accent' = 'primary';
              if (isCompleted || progress >= 100) { colorClass = 'text-success'; barColor = 'success'; }
              else if (isFailed) { colorClass = 'text-destructive'; barColor = 'accent'; }
              else if (progress > 75) { colorClass = 'text-success'; barColor = 'success'; }
              else if (progress > 25) { colorClass = 'text-warning'; barColor = 'warning'; }
              const noteCount = goal.notes?.length || 0;

              return (
                <motion.div key={goal.id} layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                  className={`bg-card border border-border rounded-xl overflow-hidden shadow-sm transition-all ${isCompleted ? 'bg-success/5 border-success/20' : ''} ${isFailed ? 'opacity-75 bg-muted/50' : ''}`}>

                  {/* Main Row */}
                  <div className="p-4 flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 cursor-pointer hover:bg-muted/30 transition-colors"
                    onClick={() => setExpandedGoalId(isExpanded ? null : goal.id)}>
                    <CircularProgress progress={progress} colorClass={colorClass} />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-1">
                        <h3 className={`text-sm font-bold truncate ${isFailed ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                          {goal.title}
                        </h3>
                        {isCompleted && <CheckCircle2 className="w-4 h-4 text-success shrink-0" />}
                        {isFailed && <XCircle className="w-4 h-4 text-destructive shrink-0" />}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {goal.linked_to && (
                          <Badge variant="outline" className="capitalize text-[10px] h-4 px-1.5 font-bold">
                            {goal.linked_to}
                          </Badge>
                        )}
                        {goal.deadline && (
                          <div className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                            {getDeadlineStatus(goal.deadline)}
                          </div>
                        )}
                        {noteCount > 0 && (
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span className="text-[10px] font-bold">{noteCount}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end mt-2 sm:mt-0">
                      <div className="text-right">
                        <div className="text-lg font-bold text-foreground">
                          {goal.current_value} <span className="text-sm text-muted-foreground font-normal">/ {goal.target_value}</span>
                        </div>
                        <Badge variant={isCompleted ? 'success' : isFailed ? 'destructive' : 'primary'} size="sm" className="mt-1">
                          {goal.status}
                        </Badge>
                      </div>
                      <div className="text-muted-foreground">
                        {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Detail Panel */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                        className="border-t border-border bg-muted/10">
                        <div className="p-5 space-y-6">

                          {/* Progress Update */}
                          <div>
                            <h4 className="text-sm font-bold text-foreground mb-3">Update Progress</h4>
                            <div className="flex items-center gap-4">
                              <ProgressBar value={progress} color={barColor} className="flex-1" />
                              <div className="flex items-center gap-1 bg-background border border-border rounded-lg p-1 shadow-sm">
                                <button onClick={(e) => { e.stopPropagation(); updateProgress(goal.id, -1); }}
                                  disabled={busyProgressId === goal.id || goal.current_value <= 0 || isCompleted}
                                  className="p-1.5 hover:bg-primary/10 rounded text-muted-foreground disabled:opacity-50 transition-colors">
                                  <Minus className="w-4 h-4" />
                                </button>
                                <span className="w-8 text-center font-medium text-sm">{goal.current_value}</span>
                                <button onClick={(e) => { e.stopPropagation(); updateProgress(goal.id, 1); }}
                                  disabled={busyProgressId === goal.id || goal.current_value >= goal.target_value || isCompleted}
                                  className="p-1.5 hover:bg-primary/10 rounded text-muted-foreground disabled:opacity-50 transition-colors">
                                  <PlusIcon className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Activity Notes */}
                            <div className="md:col-span-2">
                              <h4 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                                <MessageSquare className="w-4 h-4" /> Activity Notes
                              </h4>

                              <div className="space-y-3 mb-4 max-h-64 overflow-y-auto pr-1">
                                {(goal.notes || []).length > 0 ? (
                                  [...(goal.notes || [])].reverse().map((note) => (
                                    <div key={note.id} className="group flex items-start gap-3 bg-muted/20 rounded-lg p-3 border border-border/50">
                                      <div className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />
                                      <div className="flex-1 min-w-0">
                                        <p className="text-sm text-foreground">{note.text}</p>
                                        <p className="text-[10px] text-muted-foreground mt-1">{formatDate(note.created_at)}</p>
                                      </div>
                                      <button disabled={busyNoteId === note.id} onClick={() => deleteNote(goal.id, note.id)}
                                        className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive transition-all shrink-0">
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  ))
                                ) : (
                                  <p className="text-xs text-muted-foreground italic">No notes yet. Add one below to track your progress.</p>
                                )}
                              </div>

                              {/* Add Note Input */}
                              {!isCompleted && (
                                <div className="flex gap-2">
                                  <input type="text" value={newNoteText} onChange={(e) => setNewNoteText(e.target.value)}
                                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addNote(goal.id); } }}
                                    placeholder="Add a note about your progress..."
                                    className="flex-1 h-9 px-3 rounded-lg border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors" />
                                  <Button onClick={() => addNote(goal.id)} loading={isAddingNote} disabled={!newNoteText.trim() || isAddingNote} size="sm" className="h-9 px-3">
                                    <Send className="w-3.5 h-3.5" />
                                  </Button>
                                </div>
                              )}
                            </div>

                            {/* Actions & Info */}
                            <div className="md:col-span-1 space-y-4">
                              <div className="border-t md:border-t-0 md:border-l border-border pt-4 md:pt-0 md:pl-6">
                                <div className="flex items-center justify-between mb-3">
                                  <h4 className="text-sm font-bold text-foreground">Info</h4>
                                  <div className="flex gap-1">
                                    <Button variant="ghost" size="sm" className="h-9 w-9 p-0"
                                      onClick={(e) => { e.stopPropagation(); openEditModal(goal); }}>
                                      <Edit2 className="w-[18px] h-[18px]" />
                                    </Button>
                                    <Button variant="ghost" size="sm" className="h-9 w-9 p-0 text-destructive hover:bg-destructive/15"
                                      onClick={(e) => { e.stopPropagation(); setDeleteModal({ isOpen: true, id: goal.id }); }}>
                                      <Trash2 className="w-[18px] h-[18px]" />
                                    </Button>
                                  </div>
                                </div>
                                <div className="space-y-3 text-sm">
                                  <div className="flex gap-2">
                                    <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                                    <div>
                                      <p className="text-foreground">Goal created</p>
                                      <p className="text-xs text-muted-foreground">{formatDate(goal.created_at)}</p>
                                    </div>
                                  </div>
                                  {goal.updated_at !== goal.created_at && (
                                    <div className="flex gap-2">
                                      <div className="w-2 h-2 rounded-full bg-muted-foreground mt-1.5 shrink-0" />
                                      <div>
                                        <p className="text-foreground">Last updated</p>
                                        <p className="text-xs text-muted-foreground">{formatDate(goal.updated_at)}</p>
                                      </div>
                                    </div>
                                  )}
                                  {isCompleted && (
                                    <div className="flex gap-2">
                                      <div className="w-2 h-2 rounded-full bg-success mt-1.5 shrink-0" />
                                      <div>
                                        <p className="text-success font-medium">Goal achieved!</p>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {filteredGoals.length === 0 && (
            <div className="text-center py-12 bg-card border border-border border-dashed rounded-xl">
              <Target className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-20" />
              <h3 className="text-lg font-medium text-foreground">No goals found</h3>
              <p className="text-muted-foreground mb-4">You don&apos;t have any goals matching this filter.</p>
              <Button onClick={() => { resetModalState(); setIsModalOpen(true); }}>Create a Goal</Button>
            </div>
          )}
        </div>

        {/* Create/Edit Goal Modal */}
        <Modal isOpen={isModalOpen} onClose={() => { setIsModalOpen(false); resetModalState(); }}
          title={editingGoal ? 'Edit Goal' : 'Create New Goal'}
          description="Set a measurable target to keep your job search on track.">
          <form onSubmit={handleSaveGoal} className="space-y-4 py-4">
            <Input label="Goal Title" name="title" placeholder="e.g., Apply to 50 jobs" defaultValue={editingGoal?.title} required />

            <div className="grid grid-cols-2 gap-4">
              <Input label="Target Value" name="target_value" type="number" min="1" defaultValue={editingGoal?.target_value || 10} required />
              {editingGoal && <Input label="Current Value" name="current_value" type="number" min="0" defaultValue={editingGoal.current_value} required />}
            </div>

            {/* Linked To Custom Dropdown */}
            <div className="space-y-1.5" data-dropdown onClick={(e) => e.stopPropagation()}>
              <label className="block text-sm font-medium leading-5 text-foreground">Linked To (Optional)</label>
              <input type="hidden" name="linked_to" value={modalLinkedTo} />
              <button type="button" data-dropdown ref={linkedToRef}
                onClick={() => setOpenModalDropdown(openModalDropdown === 'linkedTo' ? null : 'linkedTo')}
                className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 transition-all"
                style={selectStyle}>
                <span className={modalLinkedTo ? 'text-sm font-medium text-foreground capitalize' : 'text-sm text-muted-foreground'}>
                  {modalLinkedTo || 'None'}
                </span>
                <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${openModalDropdown === 'linkedTo' ? 'rotate-180' : ''}`} />
              </button>
              <FloatingMenu open={openModalDropdown === 'linkedTo'} onClose={() => setOpenModalDropdown(null)} triggerRef={linkedToRef}>
                {LINKED_TO_OPTIONS.map((opt) => (
                  <button key={opt.value} type="button"
                    onClick={() => { setModalLinkedTo(opt.value); setOpenModalDropdown(null); }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-primary/10 transition-colors">
                    {opt.label}
                  </button>
                ))}
              </FloatingMenu>
            </div>

            {/* Deadline Calendar with FloatingMenu */}
            <div className="space-y-1.5" data-dropdown onClick={(e) => e.stopPropagation()}>
              <label className="block text-sm font-medium leading-5 text-foreground">Deadline (Optional)</label>
              <input type="hidden" name="deadline" value={deadlineDate} />
              <button type="button" data-dropdown ref={deadlineTriggerRef}
                onClick={() => setIsDeadlineDropdownOpen(!isDeadlineDropdownOpen)}
                className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 transition-all"
                style={selectStyle}>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className={!deadlineDate ? 'text-muted-foreground' : ''}>
                    {deadlineDate ? new Date(deadlineDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Set deadline'}
                  </span>
                </div>
                <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isDeadlineDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              <FloatingMenu open={isDeadlineDropdownOpen} onClose={() => setIsDeadlineDropdownOpen(false)} triggerRef={deadlineTriggerRef} width={280}>
                <div className="p-3">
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
                          <button key={`current-${day}`} type="button"
                            onClick={() => { setDeadlineDate(dateStr); setIsDeadlineDropdownOpen(false); }}
                            className={`w-8 h-8 text-xs rounded-md transition-colors flex items-center justify-center font-medium ${isSelected ? 'bg-primary text-white' : isToday ? 'bg-primary/10 text-primary ring-1 ring-primary/30' : 'text-foreground hover:bg-primary/10'}`}>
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
                    <button type="button" onClick={() => {
                      const today = new Date();
                      const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                      setDeadlineDate(dateStr); setDeadlineCalendarDate(today); setIsDeadlineDropdownOpen(false);
                    }} className="text-xs text-primary font-medium hover:underline">Today</button>
                  </div>
                </div>
              </FloatingMenu>
            </div>

            {/* Status Custom Dropdown (only when editing) */}
            {editingGoal && (
              <div className="space-y-1.5" data-dropdown onClick={(e) => e.stopPropagation()}>
                <label className="block text-sm font-medium leading-5 text-foreground">Status</label>
                <input type="hidden" name="status" value={modalStatus} />
                <button type="button" data-dropdown ref={statusRef}
                  onClick={() => setOpenModalDropdown(openModalDropdown === 'status' ? null : 'status')}
                  className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 transition-all"
                  style={selectStyle}>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${STATUS_OPTIONS.find(s => s.value === modalStatus)?.color || ''}`}>
                    {STATUS_OPTIONS.find(s => s.value === modalStatus)?.label}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${openModalDropdown === 'status' ? 'rotate-180' : ''}`} />
                </button>
                <FloatingMenu open={openModalDropdown === 'status'} onClose={() => setOpenModalDropdown(null)} triggerRef={statusRef}>
                  {STATUS_OPTIONS.map((opt) => (
                    <button key={opt.value} type="button"
                      onClick={() => { setModalStatus(opt.value as GoalStatus); setOpenModalDropdown(null); }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-primary/10 transition-colors">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${opt.color}`}>{opt.label}</span>
                    </button>
                  ))}
                </FloatingMenu>
              </div>
            )}

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => { setIsModalOpen(false); resetModalState(); }} disabled={isSavingGoal}>Cancel</Button>
              <Button type="submit" loading={isSavingGoal} disabled={isSavingGoal}>{isSavingGoal ? 'Saving…' : editingGoal ? 'Save Changes' : 'Create Goal'}</Button>
            </div>
          </form>
        </Modal>

        {/* Delete Confirmation Modal */}
        <DeleteConfirmModal isOpen={deleteModal.isOpen} onClose={() => setDeleteModal({ isOpen: false, id: null })}
          onConfirm={handleDeleteGoal} loading={isDeletingGoal} title="Delete Goal" description="Are you sure you want to delete this goal? This action cannot be undone." />
      </div>
    </DashboardLayout>
  );
}
