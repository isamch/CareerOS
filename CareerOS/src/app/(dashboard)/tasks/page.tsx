"use client";
import React, { useEffect, useMemo, useState, useRef } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { TaskBoard } from '@/components/tasks/TaskBoard';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { CardsSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { FloatingMenu } from '@/components/ui/FloatingMenu';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { useTheme } from '@/contexts/ThemeContext';
import {
  Task,
  TaskStatus,
  TaskType,
  TaskPriority,
  Project,
  CustomField } from '@/lib/types';
import {
  createComment,
  createProject,
  createTask,
  deleteComment,
  deleteProject,
  deleteTask,
  listComments,
  listCustomFields,
  listProjects,
  listTasks,
  saveCustomFields,
  updateProject,
  updateTask
} from '@/lib/data';
import { useAsyncData } from '@/lib/hooks/useAsyncData';
import { useAuth } from '@/contexts/AuthContext';
import {
  generateId,
  formatRelativeDate,
  getInitials,
  formatDate } from '@/lib/utils';
import {
  Plus,
  Edit2,
  Layout,
  List,
  Clock,
  X,
  Trash2,
  Calendar,
  AlignLeft,
  ChevronDown,
  Folder,
  MessageSquare,
  Send,
  PlusCircle,
  AlertCircle,
  ArrowUpCircle,
  MinusCircle,
  ArrowDownCircle,
  CheckSquare,
  Activity,
  TrendingUp } from
'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
export default function TasksPage() {
  const { user } = useAuth();
  const toast = useToast();
  const { data: projectsData, setData: setProjects } = useAsyncData(
    () => listProjects(),
    []
  );
  const { data: tasksData, setData: setTasks, loading: tasksLoading } = useAsyncData(() => listTasks(), []);
  const projects = projectsData ?? [];
  const tasks = tasksData ?? [];
  const [activeProjectId, setActiveProjectId] = useState<string | null>(
    projects[0]?.id || null
  );
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  // Project Modal State
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [isSavingTask, setIsSavingTask] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSavingComment, setIsSavingComment] = useState(false);
  const [isSavingField, setIsSavingField] = useState(false);
  const [busyCommentId, setBusyCommentId] = useState<string | null>(null);
  const [busyFieldId, setBusyFieldId] = useState<string | null>(null);
  // Task Modal State (for quick add)
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>(
    TaskStatus.TODO
  );
  // Slide-out Task Detail Panel State
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [openStatusDropdownId, setOpenStatusDropdownId] = useState<
    string | null>(
    null);
  const [openPanelDropdown, setOpenPanelDropdown] = useState<'status' | 'priority' | null>(null);
  // Delete Modal State
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    type: 'project' | 'task';
    id: string | null;
  }>({
    isOpen: false,
    type: 'task',
    id: null
  });
  // Comments State for Detail Panel
  const [newComment, setNewComment] = useState('');
  // Custom Fields State for Detail Panel
  const [newFieldKey, setNewFieldKey] = useState('');
  const [newFieldValue, setNewFieldValue] = useState('');
  const [isAddingField, setIsAddingField] = useState(false);

  // Theme & Calendar state
  const { isDark } = useTheme();
  const selectStyle = { backgroundColor: isDark ? '#1e293b' : '#f8fafc', color: isDark ? '#f8fafc' : '#0f172a' };
  const dropdownStyle = { backgroundColor: isDark ? '#1e293b' : '#ffffff', boxShadow: isDark ? '0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.4)' : '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)' };
  
  // Quick-edit panel calendar
  const [panelDateDropdownOpen, setPanelDateDropdownOpen] = useState(false);
  const [panelCalendarDate, setPanelCalendarDate] = useState(new Date());
  const panelDateRef = useRef<HTMLDivElement>(null);

  // New task modal calendar
  const [modalDateDropdownOpen, setModalDateDropdownOpen] = useState(false);
  const [modalCalendarDate, setModalCalendarDate] = useState(new Date());
  const [modalDueDate, setModalDueDate] = useState('');
  const modalDateRef = useRef<HTMLButtonElement>(null);

  // Quick Add modal dropdown state
  const [modalTypeValue, setModalTypeValue] = useState<TaskType>(TaskType.OTHER);
  const [modalPriorityValue, setModalPriorityValue] = useState<TaskPriority>(TaskPriority.MEDIUM);
  const [modalStatusValue, setModalStatusValue] = useState<TaskStatus>(TaskStatus.TODO);
  const [openModalDropdown, setOpenModalDropdown] = useState<'type' | 'priority' | 'status' | null>(null);

  // Trigger refs for FloatingMenu portal positioning
  const modalTypeRef = useRef<HTMLButtonElement>(null);
  const modalPriorityRef = useRef<HTMLButtonElement>(null);
  const modalStatusRef = useRef<HTMLButtonElement>(null);

  // Close dropdowns on outside click — using mousedown so it fires BEFORE React click handlers
  useEffect(() => {
    const handleMouseDownOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-dropdown]')) return;
      setOpenStatusDropdownId(null);
      setPanelDateDropdownOpen(false);
      setModalDateDropdownOpen(false);
      setOpenPanelDropdown(null);
      setOpenModalDropdown(null);
    };
    document.addEventListener('mousedown', handleMouseDownOutside);
    return () => document.removeEventListener('mousedown', handleMouseDownOutside);
  }, []);
  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId),
    [projects, activeProjectId]
  );
  const projectTasks = useMemo(
    () => tasks.filter((t) => t.project_id === activeProjectId),
    [tasks, activeProjectId]
  );
  // Calculate project progress
  const doneTasks = projectTasks.filter(
    (t) => t.status === TaskStatus.DONE
  ).length;
  const progress =
  projectTasks.length > 0 ?
  Math.round(doneTasks / projectTasks.length * 100) :
  0;

  // Additional Analytics for Banner
  const openTasks = projectTasks.filter(t => t.status !== TaskStatus.DONE).length;
  const highPriorityTasks = projectTasks.filter(t => t.priority === TaskPriority.URGENT || t.priority === TaskPriority.HIGH).length;
  
  const dueSoonTasks = useMemo(() => {
    const now = new Date();
    const fortyEightHoursLater = new Date(now.getTime() + 48 * 60 * 60 * 1000);
    return projectTasks.filter(t => {
      if (!t.due_date || t.status === TaskStatus.DONE) return false;
      const dueDate = new Date(t.due_date);
      return dueDate >= now && dueDate <= fortyEightHoursLater;
    }).length;
  }, [projectTasks]);

  const taskStats = [
    {
      label: 'Overall Progress',
      value: `${progress}%`,
      icon: TrendingUp,
      color: 'text-emerald-500',
      bgColor: 'bg-emerald-500/10'
    },
    {
      label: 'Open Tasks',
      value: openTasks,
      icon: Activity,
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10'
    },
    {
      label: 'Due Soon',
      value: dueSoonTasks,
      icon: Clock,
      color: 'text-amber-500',
      bgColor: 'bg-amber-500/10'
    },
    {
      label: 'High Priority',
      value: highPriorityTasks,
      icon: AlertCircle,
      color: 'text-rose-500',
      bgColor: 'bg-rose-500/10'
    }
  ];
  // --- Project Handlers ---
  const handleSaveProject = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSavingProject) return;
    setIsSavingProject(true);
    const formData = new FormData(e.currentTarget);
    const name = formData.get('name') as string;
    const description = formData.get('description') as string;
    const color = formData.get('color') as string;
    try {
      if (editingProject) {
        const updated = await updateProject(editingProject.id, {
          name,
          description: description || null,
          color
        });
        setProjects((prev) => (prev ?? []).map((p) => (p.id === editingProject.id ? updated : p)));
      } else {
        const newProject = await createProject({
          name,
          description: description || null,
          color
        });
        setProjects((prev) => [...(prev ?? []), newProject]);
        setActiveProjectId(newProject.id);
      }
      setIsProjectModalOpen(false);
      toast.success(editingProject ? 'Project updated.' : 'Project created.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save the project');
    } finally {
      setIsSavingProject(false);
    }
  };
  const handleDeleteProject = async () => {
    if (!deleteModal.id || isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteProject(deleteModal.id);
      setProjects((prev) => (prev ?? []).filter((p) => p.id !== deleteModal.id));
      setTasks((prev) => (prev ?? []).filter((t) => t.project_id !== deleteModal.id));
      if (activeProjectId === deleteModal.id) {
        setActiveProjectId(
          projects.length > 1 ?
          projects.find((p) => p.id !== deleteModal.id)?.id || null :
          null
        );
      }
      setDeleteModal({
        isOpen: false,
        type: 'project',
        id: null
      });
      toast.success('Project deleted.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the project');
    } finally {
      setIsDeleting(false);
    }
  };
  // --- Task Handlers ---
  const handleAddTask = (status: TaskStatus = TaskStatus.TODO) => {
    if (!activeProjectId) return;
    setDefaultStatus(status);
    setIsTaskModalOpen(true);
  };
  const handleSaveTask = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSavingTask) return;
    setIsSavingTask(true);
    const formData = new FormData(e.currentTarget);
    try {
      const newTask = await createTask({
        project_id: activeProjectId,
        title: formData.get('title') as string,
        description: (formData.get('description') as string) || null,
        type: modalTypeValue,
        status: modalStatusValue,
        priority: modalPriorityValue,
        progress: 0,
        due_date: (formData.get('due_date') as string) || null
      });
      setTasks((prev) => [newTask, ...(prev ?? [])]);
      setIsTaskModalOpen(false);
      setModalTypeValue(TaskType.OTHER);
      setModalPriorityValue(TaskPriority.MEDIUM);
      setModalStatusValue(defaultStatus);
      setModalDueDate('');
      toast.success('Task created.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create the task');
    } finally {
      setIsSavingTask(false);
    }
  };
  const handleTaskClick = async (task: Task) => {
    setSelectedTask(task);
    setIsPanelOpen(true);
    try {
      const [comments, fields] = await Promise.all([
        listComments('task', task.id),
        listCustomFields('task', task.id)
      ]);
      setSelectedTask((prev) =>
        prev && prev.id === task.id ? { ...prev, comments, custom_fields: fields } : prev
      );
    } catch (error) {
      console.error('Could not load the task details', error);
    }
  };
  const handleDeleteTask = async () => {
    if (!deleteModal.id || isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteTask(deleteModal.id);
      setTasks((prev) => (prev ?? []).filter((t) => t.id !== deleteModal.id));
      setIsPanelOpen(false);
      setDeleteModal({
        isOpen: false,
        type: 'task',
        id: null
      });
      toast.success('Task deleted.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the task');
    } finally {
      setIsDeleting(false);
    }
  };
  const updateTaskInState = (
    taskId: string,
    updates: Partial<Task>,
    persist = true
  ) => {
    setTasks((prev) =>
    (prev ?? []).map((t) =>
    t.id === taskId ?
    {
      ...t,
      ...updates,
      updated_at: new Date().toISOString()
    } :
    t
    )
    );
    if (selectedTask?.id === taskId) {
      setSelectedTask((prev) =>
      prev ?
      {
        ...prev,
        ...updates
      } :
      null
      );
    }
    if (!persist) return;
    const patch: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(updates)) {
      if (key === 'comments' || key === 'custom_fields' || key === 'created_at' || key === 'updated_at') continue;
      patch[key] = value === undefined ? null : value;
    }
    if (Object.keys(patch).length === 0) return;
    updateTask(taskId, patch as never).catch((error: unknown) => {
      toast.error(error instanceof Error ? error.message : 'Could not save the task');
    });
  };
  const handleStatusChange = (taskId: string, newStatus: TaskStatus, targetTaskId?: string, position?: 'top' | 'bottom') => {
    setTasks((prev) => {
      const updatedTasks = [...(prev ?? [])];
      const draggedTaskIndex = updatedTasks.findIndex((t) => t.id === taskId);
      if (draggedTaskIndex === -1) return prev;

      const [draggedTask] = updatedTasks.splice(draggedTaskIndex, 1);
      draggedTask.status = newStatus;
      draggedTask.updated_at = new Date().toISOString();
      updateTask(taskId, { status: newStatus }).catch((error: unknown) => {
        toast.error(error instanceof Error ? error.message : 'Could not update the status');
      });

      if (targetTaskId) {
        const targetTaskIndex = updatedTasks.findIndex((t) => t.id === targetTaskId);
        const insertIndex = position === 'top' ? targetTaskIndex : targetTaskIndex + 1;
        updatedTasks.splice(insertIndex, 0, draggedTask);
      } else {
        // Just push to end of the list if no target specified
        updatedTasks.push(draggedTask);
      }
      
      return updatedTasks;
    });
    setOpenStatusDropdownId(null);
  };
  // --- Detail Panel Handlers ---
  const handleAddComment = async () => {
    if (!newComment.trim() || !selectedTask || isSavingComment) return;
    setIsSavingComment(true);
    try {
      const comment = await createComment('task', selectedTask.id, newComment.trim(), user?.name ?? 'Me');
      updateTaskInState(selectedTask.id, {
        comments: [...(selectedTask.comments || []), comment]
      }, false);
      setNewComment('');
      toast.success('Comment added.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not add the comment');
    } finally {
      setIsSavingComment(false);
    }
  };
  const handleDeleteComment = async (commentId: string) => {
    if (!selectedTask || busyCommentId) return;
    setBusyCommentId(commentId);
    try {
      await deleteComment(commentId);
      updateTaskInState(selectedTask.id, {
        comments: (selectedTask.comments || []).filter((c) => c.id !== commentId)
      }, false);
      toast.success('Comment deleted.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the comment');
    } finally {
      setBusyCommentId(null);
    }
  };
  const handleAddCustomField = async () => {
    if (!newFieldKey.trim() || !newFieldValue.trim() || !selectedTask || isSavingField) return;
    setIsSavingField(true);
    const field: CustomField = {
      id: generateId(),
      key: newFieldKey,
      value: newFieldValue
    };
    const updatedFields = [...(selectedTask.custom_fields || []), field];
    updateTaskInState(selectedTask.id, { custom_fields: updatedFields }, false);
    try {
      const saved = await saveCustomFields('task', selectedTask.id, updatedFields);
      updateTaskInState(selectedTask.id, { custom_fields: saved }, false);
      setNewFieldKey('');
      setNewFieldValue('');
      setIsAddingField(false);
      toast.success('Custom field added.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save the field');
    } finally {
      setIsSavingField(false);
    }
  };
  const handleDeleteCustomField = async (fieldId: string) => {
    if (!selectedTask || busyFieldId) return;
    setBusyFieldId(fieldId);
    const updatedFields = (selectedTask.custom_fields || []).filter(
      (f) => f.id !== fieldId
    );
    updateTaskInState(selectedTask.id, { custom_fields: updatedFields }, false);
    try {
      const saved = await saveCustomFields('task', selectedTask.id, updatedFields);
      updateTaskInState(selectedTask.id, { custom_fields: saved }, false);
      toast.success('Custom field removed.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not remove the field');
    } finally {
      setBusyFieldId(null);
    }
  };
  // --- Configs ---
  const STATUS_CONFIG = {
    [TaskStatus.TODO]: {
      color: 'bg-muted text-muted-foreground',
      label: 'To Do'
    },
    [TaskStatus.IN_PROGRESS]: {
      color: 'bg-primary/20 text-primary',
      label: 'In Progress'
    },
    [TaskStatus.DONE]: {
      color: 'bg-success/20 text-success',
      label: 'Done'
    }
  };
  const TYPE_CONFIG = {
    [TaskType.LEARNING]: {
      color: 'bg-primary/10 text-primary border-primary/20',
      label: 'Learning'
    },
    [TaskType.APPLYING]: {
      color: 'bg-success/10 text-success border-success/20',
      label: 'Applying'
    },
    [TaskType.PREPARATION]: {
      color: 'bg-warning/10 text-warning-foreground border-warning/20',
      label: 'Preparation'
    },
    [TaskType.NETWORKING]: {
      color: 'bg-accent/10 text-accent border-accent/20',
      label: 'Networking'
    },
    [TaskType.OTHER]: {
      color: 'bg-muted text-muted-foreground border-border',
      label: 'Other'
    }
  };
  const PRIORITY_CONFIG = {
    [TaskPriority.URGENT]: {
      icon: AlertCircle,
      color: 'text-destructive',
      label: 'Urgent'
    },
    [TaskPriority.HIGH]: {
      icon: ArrowUpCircle,
      color: 'text-warning',
      label: 'High'
    },
    [TaskPriority.MEDIUM]: {
      icon: MinusCircle,
      color: 'text-primary',
      label: 'Medium'
    },
    [TaskPriority.LOW]: {
      icon: ArrowDownCircle,
      color: 'text-muted-foreground',
      label: 'Low'
    }
  };
  return (
    <DashboardLayout title="Tasks" subtitle="Manage your projects and tasks">
      <div className="flex flex-col gap-4 py-4 px-4 overflow-hidden">
        {/* Statistics Banner */}
        {activeProject && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {taskStats.map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-card border border-border rounded-xl p-5 shadow-sm hover:shadow-md transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-110 duration-300 ${stat.bgColor} ${stat.color}`}>
                    <stat.icon className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xl font-bold text-foreground leading-none tracking-tight">{stat.value}</span>
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80 mt-1">{stat.label}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-4 md:gap-5 min-h-[650px] relative">
        {/* Left Sidebar - Projects List */}
        <div className="w-full lg:w-72 shrink-0 flex flex-col gap-4 bg-card border border-border rounded-2xl p-4 shadow-xl group/sidebar">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold text-foreground uppercase tracking-wider py-1">Projects</h3>
            <Button
              variant="ghost"
              size="sm"
              className="px-1 h-6"
              onClick={() => {
                setEditingProject(null);
                setIsProjectModalOpen(true);
              }}>
              
              <Plus className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-y-auto pb-2 lg:pb-0 hide-scrollbar flex-1">
            {projects.map((project) => {
              const isActive = activeProjectId === project.id;
              const pTasks = tasks.filter((t) => t.project_id === project.id);
              return (
                <button
                  key={project.id}
                  onClick={() => setActiveProjectId(project.id)}
                  className={`group/project flex items-center justify-between px-3 py-2.5 rounded-lg transition-all text-left min-w-[200px] lg:min-w-0 shrink-0 border duration-200 ${isActive ? 'bg-primary/20 border-primary/40 shadow-sm' : 'bg-background hover:bg-muted/50 hover:border-primary/40 border-transparent shadow-none'}`}>
                  
                  <div className="flex items-center gap-2.5 truncate">
                    <div
                      className="w-4 h-4 rounded-full shrink-0 shadow-inner"
                      style={{
                        backgroundColor: project.color
                      }} />
                    
                    <span
                      className={`font-bold text-xs truncate ${isActive ? 'text-primary' : 'text-foreground'}`}>
                      {project.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingProject(project);
                        setIsProjectModalOpen(true);
                      }}
                      className="p-0.5 rounded opacity-0 group-hover/project:opacity-100 hover:bg-primary/10 text-muted-foreground transition-all">
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteModal({ isOpen: true, type: 'project', id: project.id });
                      }}
                      className="p-0.5 rounded opacity-0 group-hover/project:opacity-100 hover:bg-destructive/15 text-muted-foreground hover:text-destructive transition-all">
                      <Trash2 className="w-3 h-3" />
                    </button>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${isActive ? 'bg-primary/20 text-primary border-primary/30' : 'bg-muted text-muted-foreground border-border'}`}>
                      {pTasks.length}
                    </span>
                  </div>
                </button>);

            })}
            {projects.length === 0 && (
              <div className="text-sm text-muted-foreground text-center py-4 border border-dashed border-border rounded-lg">
                No projects yet
              </div>
            )}
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-card border border-border rounded-2xl shadow-xl overflow-hidden transition-all duration-500">
          {activeProject ?
          <div className="flex flex-col h-full">
              {/* Project Header */}
              <div className="p-4 md:p-5 border-b border-border bg-muted/30">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 mb-2.5">
                  <div className="flex items-start gap-2.5">
                    <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                    style={{
                      backgroundColor: `${activeProject.color}20`,
                      color: activeProject.color
                    }}>
                    
                      <Folder className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-lg font-bold text-foreground">
                          {activeProject.name}
                        </h2>
                        <button
                        onClick={() => {
                          setEditingProject(activeProject);
                          setIsProjectModalOpen(true);
                        }}
                        className="p-1 rounded hover:bg-primary/10 text-muted-foreground transition-colors">
                        
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                        onClick={() =>
                        setDeleteModal({
                          isOpen: true,
                          type: 'project',
                          id: activeProject.id
                        })
                        }
                        className="p-1 rounded hover:bg-destructive/15 text-muted-foreground hover:text-destructive transition-colors">
                        
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {activeProject.description &&
                    <p className="text-xs text-muted-foreground mt-0.5 max-w-2xl">
                          {activeProject.description}
                        </p>
                    }
                    </div>
                  </div>

                  <div className="w-full md:w-64 shrink-0">
                    <div className="flex justify-between text-xs font-medium mb-1.5">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="text-foreground">{progress}%</span>
                    </div>
                    <ProgressBar
                    value={progress}
                    color={progress === 100 ? 'success' : 'primary'}
                    size="sm" />
                  
                  </div>
                </div>

                {/* Tab Bar */}
                <div className="flex items-center justify-between">
                  <div className="flex gap-1 bg-muted/50 p-1 rounded-lg border border-border">
                    <button
                    onClick={() => setViewMode('board')}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded transition-colors ${viewMode === 'board' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
                    
                      <Layout className="w-4 h-4" /> Board
                    </button>
                    <button
                    onClick={() => setViewMode('list')}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded transition-colors ${viewMode === 'list' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
                    
                      <List className="w-4 h-4" /> List
                    </button>
                  </div>

                  <Button
                  onClick={() => handleAddTask()}
                  icon={<Plus className="w-4 h-4" />}
                  size="sm"
                  className="h-8 text-xs">
                  
                    New Task
                  </Button>
                </div>
              </div>

              {/* Task Views */}
              <div className="flex-1 overflow-hidden p-4">
                {tasksLoading ? (
                  <CardsSkeleton count={4} />
                ) : viewMode === 'board' ?
              <TaskBoard
                tasks={projectTasks}
                onTaskClick={handleTaskClick}
                onAdd={handleAddTask}
                onStatusChange={handleStatusChange} /> :


              <div className="h-full overflow-auto border border-border rounded-lg">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-muted-foreground uppercase bg-muted/20 border-b border-border sticky top-0 z-10">
                        <tr>
                          <th className="px-4 py-2.5 font-bold text-foreground">Task</th>
                          <th className="px-4 py-2.5 font-bold w-24">Type</th>
                          <th className="px-4 py-2.5 font-bold w-24">
                            Priority
                          </th>
                          <th className="px-4 py-2.5 font-bold w-36 text-center">Status</th>
                          <th className="px-4 py-2.5 font-bold hidden sm:table-cell">
                            Due Date
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {projectTasks.map((task) => {
                      const PriorityIcon =
                      PRIORITY_CONFIG[task.priority].icon;
                      return (
                        <tr
                          key={task.id}
                          className="hover:bg-primary/10 transition-colors cursor-pointer group border-b border-border/40 last:border-0"
                          onClick={() => handleTaskClick(task)}>
                          
                              <td className="px-4 py-2.5 font-bold text-foreground text-xs">
                                <div className="flex items-center gap-1.5">
                                  {task.title}
                                  {task.comments &&
                              task.comments.length > 0 &&
                              <MessageSquare className="w-3 h-3 text-muted-foreground/60" />
                              }
                                </div>
                              </td>
                              <td className="px-4 py-2.5">
                                <span
                              className={`text-[9px] font-bold uppercase tracking-tight px-1.5 py-0.5 rounded border ${TYPE_CONFIG[task.type].color}`}>
                              
                                  {TYPE_CONFIG[task.type].label}
                                </span>
                              </td>
                              <td className="px-4 py-2.5">
                                <div className="flex items-center gap-1.5">
                                  <PriorityIcon
                                className={`w-3.5 h-3.5 ${PRIORITY_CONFIG[task.priority].color}`} />
                              
                                  <span className="text-xs text-muted-foreground font-bold uppercase tracking-tighter">
                                    {PRIORITY_CONFIG[task.priority].label}
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-2.5 relative">
                                <button
                              data-dropdown
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenStatusDropdownId(
                                  openStatusDropdownId === task.id ?
                                  null :
                                  task.id
                                );
                              }}
                              className="flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-muted/50 transition-colors w-full text-xs font-bold justify-center">
                              
                                  <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${STATUS_CONFIG[task.status].color}`}>
                                 
                                    {STATUS_CONFIG[task.status].label}
                                  </span>
                                  <ChevronDown className="w-3 h-3 text-muted-foreground opacity-60 ml-auto" />
                                </button>

                                <AnimatePresence>
                                  {openStatusDropdownId === task.id &&
                              <motion.div
                                initial={{
                                  opacity: 0,
                                  y: -5
                                }}
                                animate={{
                                  opacity: 1,
                                  y: 0
                                }}
                                exit={{
                                  opacity: 0,
                                  y: -5
                                }}
                                className="absolute left-5 top-full mt-1 w-40 bg-card border border-border rounded-lg shadow-xl z-[150] py-1"
                                data-dropdown
                                onClick={(e) => e.stopPropagation()}>
                                
                                      {Object.entries(STATUS_CONFIG).map(
                                  ([status, config]) =>
                                  <button
                                    key={status}
                                    onClick={() =>
                                    handleStatusChange(
                                      task.id,
                                      status as TaskStatus
                                    )
                                    }
                                    className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-foreground hover:bg-primary/10 transition-colors">
                                    
                                            <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${config.color}`}>
                                      
                                              {config.label}
                                            </span>
                                          </button>

                                )}
                                    </motion.div>
                              }
                                </AnimatePresence>
                              </td>
                              <td className="px-4 py-2.5 hidden sm:table-cell text-muted-foreground text-xs">
                                {task.due_date ?
                            formatRelativeDate(task.due_date) :
                            '-'}
                              </td>
                            </tr>);

                    })}
                        {projectTasks.length === 0 &&
                    <tr>
                            <td
                        colSpan={5}
                        className="px-5 py-8 text-center text-muted-foreground">
                        
                              No tasks in this project yet.
                            </td>
                          </tr>
                    }
                      </tbody>
                    </table>
                  </div>
              }
              </div>
            </div> :

          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <Folder className="w-12 h-12 text-muted-foreground/30 mb-4" />
              <h3 className="text-lg font-semibold text-foreground">
                No Project Selected
              </h3>
              <p className="text-muted-foreground mb-6 max-w-md">
                Select a project from the sidebar or create a new one to start
                managing tasks.
              </p>
              <Button
              onClick={() => {
                setEditingProject(null);
                setIsProjectModalOpen(true);
              }}
              icon={<Plus className="w-4 h-4" />}>
              
                Create Project
              </Button>
            </div>
          }
        </div>

        {/* Slide-out Task Detail Panel */}
        <AnimatePresence>
          {isPanelOpen && selectedTask &&
          <>
              <motion.div
              initial={{
                opacity: 0
              }}
              animate={{
                opacity: 1
              }}
              exit={{
                opacity: 0
              }}
              className="fixed inset-0 z-[140] bg-background/50 backdrop-blur-sm lg:hidden"
              onClick={() => setIsPanelOpen(false)} />
            
              <motion.div
              initial={{
                x: '100%',
                opacity: 0
              }}
              animate={{
                x: 0,
                opacity: 1
              }}
              exit={{
                x: '100%',
                opacity: 0
              }}
              transition={{
                type: 'spring',
                damping: 25,
                stiffness: 200
              }}
              className="fixed lg:absolute top-0 right-0 bottom-0 w-full lg:w-[450px] bg-card border-l border-border shadow-2xl z-[150] flex flex-col h-screen lg:h-full overflow-hidden">
              
                <div className="flex items-center justify-between p-4 border-b border-border shrink-0 bg-muted/10">
                  <div className="flex items-center gap-2">
                    <span
                    className={`text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded border ${TYPE_CONFIG[selectedTask.type].color}`}>
                    
                      {TYPE_CONFIG[selectedTask.type].label}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Added {formatRelativeDate(selectedTask.created_at)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                    onClick={() =>
                    setDeleteModal({
                      isOpen: true,
                      type: 'task',
                      id: selectedTask.id
                    })
                    }
                    className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/15 transition-colors"
                    title="Delete Task">
                    
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                    onClick={() => setIsPanelOpen(false)}
                    className="p-1.5 rounded-md text-muted-foreground hover:bg-primary/10 transition-colors">
                    
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-8 hide-scrollbar">
                  {/* Title */}
                  <div>
                    <input
                    type="text"
                    value={selectedTask.title}
                    onChange={(e) =>
                    updateTaskInState(selectedTask.id, {
                      title: e.target.value
                    })
                    }
                    className="w-full text-xl font-bold bg-transparent border border-transparent hover:border-border focus:border-primary rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary text-foreground placeholder:text-muted-foreground transition-colors"
                    placeholder="Task title" />
                  
                  </div>

                  {/* Properties Grid */}
                  <div className="grid grid-cols-1 gap-4 bg-muted/20 p-4 rounded-xl border border-border/50">
                    <div className="flex items-center gap-4">
                      <div className="w-24 text-sm text-muted-foreground flex items-center gap-2 shrink-0">
                        <CheckSquare className="w-4 h-4" /> Status
                      </div>
                      <div className="flex-1 relative" data-dropdown onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          data-dropdown
                          onClick={() => setOpenPanelDropdown(openPanelDropdown === 'status' ? null : 'status')}
                          className="w-full h-9 px-2 rounded-md border border-border text-sm text-left flex items-center justify-between focus:outline-none focus:border-primary transition-colors"
                          style={selectStyle}
                        >
                          <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${STATUS_CONFIG[selectedTask.status].color}`}>
                            {STATUS_CONFIG[selectedTask.status].label}
                          </span>
                          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${openPanelDropdown === 'status' ? 'rotate-180' : ''}`} />
                        </button>
                        {openPanelDropdown === 'status' && (
                          <div
                            data-dropdown
                            className="absolute left-0 top-full mt-1 w-full bg-card border border-border rounded-lg shadow-xl z-[200] py-1"
                            style={dropdownStyle}
                          >
                            {Object.entries(STATUS_CONFIG).map(([status, config]) => (
                              <button
                                key={status}
                                type="button"
                                onClick={() => {
                                  handleStatusChange(selectedTask.id, status as TaskStatus);
                                  setOpenPanelDropdown(null);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-primary/10 transition-colors"
                              >
                                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${config.color}`}>
                                  {config.label}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="w-24 text-sm text-muted-foreground flex items-center gap-2 shrink-0">
                        <AlertCircle className="w-4 h-4" /> Priority
                      </div>
                      <div className="flex-1 relative" data-dropdown onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          data-dropdown
                          onClick={() => setOpenPanelDropdown(openPanelDropdown === 'priority' ? null : 'priority')}
                          className="w-full h-9 px-2 rounded-md border border-border text-sm text-left flex items-center justify-between focus:outline-none focus:border-primary transition-colors"
                          style={selectStyle}
                        >
                          <div className="flex items-center gap-1.5">
                            {(() => {
                              const PIcon = PRIORITY_CONFIG[selectedTask.priority].icon;
                              return <PIcon className={`w-3.5 h-3.5 ${PRIORITY_CONFIG[selectedTask.priority].color}`} />;
                            })()}
                            <span className="text-sm font-medium text-foreground">
                              {PRIORITY_CONFIG[selectedTask.priority].label}
                            </span>
                          </div>
                          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${openPanelDropdown === 'priority' ? 'rotate-180' : ''}`} />
                        </button>
                        {openPanelDropdown === 'priority' && (
                          <div
                            data-dropdown
                            className="absolute left-0 top-full mt-1 w-full bg-card border border-border rounded-lg shadow-xl z-[200] py-1"
                            style={dropdownStyle}
                          >
                            {Object.entries(PRIORITY_CONFIG).map(([priority, config]) => {
                              const PIcon = config.icon;
                              return (
                                <button
                                  key={priority}
                                  type="button"
                                  onClick={() => {
                                    updateTaskInState(selectedTask.id, { priority: priority as TaskPriority });
                                    setOpenPanelDropdown(null);
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-primary/10 transition-colors"
                                >
                                  <PIcon className={`w-3.5 h-3.5 ${config.color}`} />
                                  <span className="font-medium">{config.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="w-24 text-sm text-muted-foreground flex items-center gap-2 shrink-0">
                        <Calendar className="w-4 h-4" /> Due Date
                      </div>
                      <div className="flex-1 relative" data-dropdown ref={panelDateRef} onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          data-dropdown
                          onClick={() => { setPanelDateDropdownOpen(!panelDateDropdownOpen); setModalDateDropdownOpen(false); }}
                          className="w-full h-9 px-2 rounded-md border border-border text-sm text-left flex items-center justify-between focus:outline-none focus:border-primary"
                          style={selectStyle}
                        >
                          <span className={!selectedTask.due_date ? 'text-muted-foreground' : ''}>
                            {selectedTask.due_date ? new Date(selectedTask.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'No due date'}
                          </span>
                          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${panelDateDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {panelDateDropdownOpen && (
                          <div
                            data-dropdown
                            className="absolute z-[200] w-[280px] mt-1 rounded-lg border border-border shadow-xl p-3"
                            style={dropdownStyle}
                          >
                            <div className="flex items-center justify-between mb-3">
                              <button type="button" onClick={() => setPanelCalendarDate(new Date(panelCalendarDate.getFullYear(), panelCalendarDate.getMonth() - 1, 1))} className="p-1 rounded hover:bg-primary/10 transition-colors">
                                <ChevronDown className="w-4 h-4 text-muted-foreground rotate-90" />
                              </button>
                              <span className="text-sm font-semibold text-foreground">
                                {panelCalendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                              </span>
                              <button type="button" onClick={() => setPanelCalendarDate(new Date(panelCalendarDate.getFullYear(), panelCalendarDate.getMonth() + 1, 1))} className="p-1 rounded hover:bg-primary/10 transition-colors">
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
                                const year = panelCalendarDate.getFullYear();
                                const month = panelCalendarDate.getMonth();
                                const firstDay = new Date(year, month, 1).getDay();
                                const daysInMonth = new Date(year, month + 1, 0).getDate();
                                const daysInPrevMonth = new Date(year, month, 0).getDate();
                                const today = new Date();
                                const currentVal = selectedTask.due_date?.split('T')[0] || '';
                                const cells: React.ReactNode[] = [];
                                for (let i = 0; i < firstDay; i++) {
                                  const day = daysInPrevMonth - firstDay + i + 1;
                                  cells.push(
                                    <button key={`prev-${i}`} type="button" className="w-8 h-8 text-xs rounded-md text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => setPanelCalendarDate(new Date(year, month - 1, day))}>
                                      {day}
                                    </button>
                                  );
                                }
                                for (let day = 1; day <= daysInMonth; day++) {
                                  const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                                  const isSelected = currentVal === dateStr;
                                  const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
                                  cells.push(
                                    <button
                                      key={`current-${day}`}
                                      type="button"
                                      onClick={() => { updateTaskInState(selectedTask.id, { due_date: dateStr }); setPanelDateDropdownOpen(false); }}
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
                                    <button key={`next-${i}`} type="button" className="w-8 h-8 text-xs rounded-md text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => setPanelCalendarDate(new Date(year, month + 1, i))}>
                                      {i}
                                    </button>
                                  );
                                }
                                return cells;
                              })()}
                            </div>
                            <div className="mt-2 pt-2 border-t border-border flex justify-between">
                              <button type="button" onClick={() => { updateTaskInState(selectedTask.id, { due_date: undefined }); setPanelDateDropdownOpen(false); }} className="text-xs text-muted-foreground hover:text-foreground">Clear</button>
                              <button
                                type="button"
                                onClick={() => {
                                  const today = new Date();
                                  const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                                  updateTaskInState(selectedTask.id, { due_date: dateStr });
                                  setPanelCalendarDate(today);
                                  setPanelDateDropdownOpen(false);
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

                    <div className="flex items-center gap-4">
                      <div className="w-24 text-sm text-muted-foreground flex items-center gap-2 shrink-0">
                        <ArrowUpCircle className="w-4 h-4" /> Progress
                      </div>
                      <div className="flex-1 flex items-center gap-3">
                        <input
                        type="range"
                        min="0"
                        max="100"
                        step="10"
                        value={selectedTask.progress}
                        onChange={(e) =>
                        updateTaskInState(selectedTask.id, {
                          progress: parseInt(e.target.value)
                        })
                        }
                        className="flex-1 accent-primary" />
                      
                        <span className="text-sm font-medium w-10 text-right">
                          {selectedTask.progress}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <div className="flex items-center gap-2 text-sm font-medium text-foreground mb-2">
                      <AlignLeft className="w-4 h-4" /> Description
                    </div>
                    <textarea
                    value={selectedTask.description || ''}
                    onChange={(e) =>
                    updateTaskInState(selectedTask.id, {
                      description: e.target.value
                    })
                    }
                    placeholder="Add a more detailed description..."
                    className="w-full min-h-[100px] bg-background border border-border rounded-md p-3 text-sm text-foreground resize-y focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors" />
                  
                  </div>

                  {/* Custom Fields */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                        <List className="w-4 h-4" /> Custom Fields
                      </div>
                      <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsAddingField(true)}
                      className="h-7 px-2 text-xs">
                      
                        <Plus className="w-3 h-3 mr-1" /> Add Field
                      </Button>
                    </div>

                    <div className="space-y-2">
                      {selectedTask.custom_fields?.map((field) =>
                    <div
                      key={field.id}
                      className="flex items-start gap-3 bg-muted/20 p-2 rounded-md border border-border/50 group">
                      
                          <div
                        className="w-1/3 text-xs font-medium text-muted-foreground pt-1 truncate"
                        title={field.key}>
                        
                            {field.key}
                          </div>
                          <div className="flex-1 text-sm text-foreground break-words">
                            {field.value}
                          </div>
                          <button
                        onClick={() => handleDeleteCustomField(field.id)}
                        disabled={busyFieldId === field.id}
                        className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive transition-all disabled:opacity-40">
                        
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                    )}

                      {isAddingField &&
                    <div className="flex items-start gap-2 bg-muted/20 p-2 rounded-md border border-border">
                          <input
                        type="text"
                        placeholder="Field Name"
                        value={newFieldKey}
                        onChange={(e) => setNewFieldKey(e.target.value)}
                        className="w-1/3 bg-background border border-border rounded px-2 py-1 text-xs focus:outline-none focus:border-primary"
                        autoFocus />
                      
                          <input
                        type="text"
                        placeholder="Value"
                        value={newFieldValue}
                        onChange={(e) => setNewFieldValue(e.target.value)}
                        onKeyDown={(e) =>
                        e.key === 'Enter' && handleAddCustomField()
                        }
                        className="flex-1 bg-background border border-border rounded px-2 py-1 text-xs focus:outline-none focus:border-primary" />
                      
                          <div className="flex flex-col gap-1">
                            <button
                          onClick={handleAddCustomField}
                          disabled={isSavingField}
                          className="p-1 bg-primary text-white rounded hover:bg-primary/90 disabled:opacity-50">
                          
                              <CheckSquare className="w-3 h-3" />
                            </button>
                            <button
                          onClick={() => setIsAddingField(false)}
                          className="p-1 bg-muted text-muted-foreground rounded hover:bg-muted/50">
                          
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                    }

                      {(!selectedTask.custom_fields ||
                    selectedTask.custom_fields.length === 0) &&
                    !isAddingField &&
                    <p className="text-xs text-muted-foreground italic">
                            No custom fields added.
                          </p>
                    }
                    </div>
                  </div>

                  {/* Comments Timeline */}
                  <div className="pt-4 border-t border-border">
                    <div className="flex items-center gap-2 text-sm font-medium text-foreground mb-4">
                      <MessageSquare className="w-4 h-4" /> Activity & Comments
                    </div>

                    <div className="space-y-4 mb-4 relative before:absolute before:inset-0 before:ml-3.5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
                      {selectedTask.comments?.map((comment) =>
                    <div
                      key={comment.id}
                      className="relative flex items-start gap-3">
                      
                          <div className="w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold shrink-0 z-10 outline outline-4 outline-card">
                            {getInitials(comment.user_name)}
                          </div>
                          <div className="flex-1 bg-muted/30 border border-border rounded-lg p-3">
                            <div className="flex justify-between items-start mb-1">
                              <span className="text-sm font-medium text-foreground">
                                {comment.user_name}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {formatDate(comment.created_at)}
                              </span>
                            </div>
                            <p className="text-sm text-foreground whitespace-pre-wrap">
                              {comment.text}
                            </p>
                          </div>
                          <button
                            onClick={() => handleDeleteComment(comment.id)}
                            disabled={busyCommentId === comment.id}
                            className="p-1 rounded text-muted-foreground hover:bg-destructive/15 hover:text-destructive transition-colors shrink-0 disabled:opacity-40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                    )}

                      {/* Creation event */}
                      <div className="relative flex items-start gap-3 opacity-70">
                        <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center shrink-0 z-10 outline outline-4 outline-card">
                          <PlusCircle className="w-3.5 h-3.5 text-muted-foreground" />
                        </div>
                        <div className="flex-1 pt-1.5">
                          <p className="text-sm text-muted-foreground">
                            Task created by{' '}
                            <span className="font-medium text-foreground">
                              {user?.name ?? 'Me'}
                            </span>
                          </p>
                          <span className="text-xs text-muted-foreground">
                            {formatDate(selectedTask.created_at)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Add Comment Input */}
                    <div className="flex gap-3 mt-6">
                      <div className="w-7 h-7 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold shrink-0 mt-1">
                        {getInitials(user?.name ?? 'Me')}
                      </div>
                      <div className="flex-1 relative">
                        <textarea
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        placeholder="Add a comment..."
                        className="w-full min-h-[80px] bg-background border border-border rounded-lg p-3 pr-10 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary resize-y"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleAddComment();
                          }
                        }} />
                      
                        <button
                        onClick={handleAddComment}
                        disabled={!newComment.trim() || isSavingComment}
                        className="absolute bottom-3 right-3 p-1.5 bg-primary text-white rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary/90 transition-colors">
                        
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </>
          }
        </AnimatePresence>
      </div>
    </div>

      {/* Project Modal */}
      <Modal
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        title={editingProject ? 'Edit Project' : 'New Project'}
        description="Create a workspace to organize related tasks.">
        
        <form onSubmit={handleSaveProject} className="space-y-4 py-4">
          <Input
            label="Project Name"
            name="name"
            defaultValue={editingProject?.name}
            placeholder="e.g. Job Search Q1"
            required />
          
          <Textarea
            label="Description"
            name="description"
            defaultValue={editingProject?.description}
            placeholder="What is this project about?"
            rows={3} />
          
          <div>
            <label className="text-sm font-medium text-foreground block mb-2">
              Project Color
            </label>
            <div className="flex gap-3">
              {[
              '#6366f1',
              '#f59e0b',
              '#10b981',
              '#ef4444',
              '#8b5cf6',
              '#ec4899'].
              map((color) =>
              <label key={color} className="cursor-pointer">
                  <input
                  type="radio"
                  name="color"
                  value={color}
                  defaultChecked={
                  (editingProject?.color || '#6366f1') === color
                  }
                  className="sr-only peer" />
                
                  <div
                  className="w-8 h-8 rounded-full border-2 border-transparent peer-checked:border-foreground transition-all"
                  style={{
                    backgroundColor: color
                  }} />
                
                </label>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-border">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsProjectModalOpen(false)}
              disabled={isSavingProject}>
              
              Cancel
            </Button>
            <Button type="submit" loading={isSavingProject} disabled={isSavingProject}>
              {isSavingProject ? 'Saving…' : editingProject ? 'Save Changes' : 'Create Project'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Quick Add Task Modal */}
      <Modal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        title="New Task"
        description={`Add a task to ${activeProject?.name}`}>
        
        <form onSubmit={handleSaveTask} className="space-y-4 py-4">
          <Input label="Task Title" name="title" required autoFocus />
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5" data-dropdown onClick={(e) => e.stopPropagation()}>
              <label className="text-sm font-medium text-foreground">Type</label>
              <input type="hidden" name="type" value={modalTypeValue} />
              <button
                type="button"
                data-dropdown
                ref={modalTypeRef}
                onClick={() => setOpenModalDropdown(openModalDropdown === 'type' ? null : 'type')}
                className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 transition-all"
                style={selectStyle}
              >
                <span className={`text-xs font-bold uppercase tracking-tight px-1.5 py-0.5 rounded border ${TYPE_CONFIG[modalTypeValue].color}`}>
                  {TYPE_CONFIG[modalTypeValue].label}
                </span>
                <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${openModalDropdown === 'type' ? 'rotate-180' : ''}`} />
              </button>
              <FloatingMenu
                open={openModalDropdown === 'type'}
                onClose={() => setOpenModalDropdown(null)}
                triggerRef={modalTypeRef}
              >
                {Object.entries(TYPE_CONFIG).map(([val, config]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => { setModalTypeValue(val as TaskType); setOpenModalDropdown(null); }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-primary/10 transition-colors"
                  >
                    <span className={`text-xs font-bold uppercase tracking-tight px-1.5 py-0.5 rounded border ${config.color}`}>
                      {config.label}
                    </span>
                  </button>
                ))}
              </FloatingMenu>
            </div>

            <div className="space-y-1.5" data-dropdown onClick={(e) => e.stopPropagation()}>
              <label className="text-sm font-medium text-foreground">Priority</label>
              <input type="hidden" name="priority" value={modalPriorityValue} />
              <button
                type="button"
                data-dropdown
                ref={modalPriorityRef}
                onClick={() => setOpenModalDropdown(openModalDropdown === 'priority' ? null : 'priority')}
                className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 transition-all"
                style={selectStyle}
              >
                <div className="flex items-center gap-1.5">
                  {(() => {
                    const PIcon = PRIORITY_CONFIG[modalPriorityValue].icon;
                    return <PIcon className={`w-3.5 h-3.5 ${PRIORITY_CONFIG[modalPriorityValue].color}`} />;
                  })()}
                  <span className="text-sm font-medium text-foreground">
                    {PRIORITY_CONFIG[modalPriorityValue].label}
                  </span>
                </div>
                <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${openModalDropdown === 'priority' ? 'rotate-180' : ''}`} />
              </button>
              <FloatingMenu
                open={openModalDropdown === 'priority'}
                onClose={() => setOpenModalDropdown(null)}
                triggerRef={modalPriorityRef}
              >
                {Object.entries(PRIORITY_CONFIG).map(([val, config]) => {
                  const PIcon = config.icon;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => { setModalPriorityValue(val as TaskPriority); setOpenModalDropdown(null); }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-primary/10 transition-colors"
                    >
                      <PIcon className={`w-3.5 h-3.5 ${config.color}`} />
                      <span className="font-medium">{config.label}</span>
                    </button>
                  );
                })}
              </FloatingMenu>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5" data-dropdown onClick={(e) => e.stopPropagation()}>
              <label className="text-sm font-medium text-foreground">Status</label>
              <input type="hidden" name="status" value={modalStatusValue} />
              <button
                type="button"
                data-dropdown
                ref={modalStatusRef}
                onClick={() => setOpenModalDropdown(openModalDropdown === 'status' ? null : 'status')}
                className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 transition-all"
                style={selectStyle}
              >
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${STATUS_CONFIG[modalStatusValue].color}`}>
                  {STATUS_CONFIG[modalStatusValue].label}
                </span>
                <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${openModalDropdown === 'status' ? 'rotate-180' : ''}`} />
              </button>
              <FloatingMenu
                open={openModalDropdown === 'status'}
                onClose={() => setOpenModalDropdown(null)}
                triggerRef={modalStatusRef}
              >
                {Object.entries(STATUS_CONFIG).map(([val, config]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => { setModalStatusValue(val as TaskStatus); setOpenModalDropdown(null); }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-primary/10 transition-colors"
                  >
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${config.color}`}>
                      {config.label}
                    </span>
                  </button>
                ))}
              </FloatingMenu>
            </div>
            
            <div className="space-y-1.5" data-dropdown onClick={(e) => e.stopPropagation()}>
              <label className="text-sm font-medium text-foreground">Due Date</label>
              <input type="hidden" name="due_date" value={modalDueDate} />
              <button
                type="button"
                data-dropdown
                ref={modalDateRef}
                onClick={() => { setModalDateDropdownOpen(!modalDateDropdownOpen); setPanelDateDropdownOpen(false); }}
                className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 transition-all"
                style={selectStyle}
              >
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className={!modalDueDate ? 'text-muted-foreground' : ''}>
                    {modalDueDate ? new Date(modalDueDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Select due date'}
                  </span>
                </div>
                <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${modalDateDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              <FloatingMenu
                open={modalDateDropdownOpen}
                onClose={() => setModalDateDropdownOpen(false)}
                triggerRef={modalDateRef}
                width={280}
              >
                <div className="p-3">
                  <div className="flex items-center justify-between mb-3">
                    <button type="button" onClick={() => setModalCalendarDate(new Date(modalCalendarDate.getFullYear(), modalCalendarDate.getMonth() - 1, 1))} className="p-1 rounded hover:bg-primary/10 transition-colors">
                      <ChevronDown className="w-4 h-4 text-muted-foreground rotate-90" />
                    </button>
                    <span className="text-sm font-semibold text-foreground">
                      {modalCalendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                    </span>
                    <button type="button" onClick={() => setModalCalendarDate(new Date(modalCalendarDate.getFullYear(), modalCalendarDate.getMonth() + 1, 1))} className="p-1 rounded hover:bg-primary/10 transition-colors">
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
                      const year = modalCalendarDate.getFullYear();
                      const month = modalCalendarDate.getMonth();
                      const firstDay = new Date(year, month, 1).getDay();
                      const daysInMonth = new Date(year, month + 1, 0).getDate();
                      const daysInPrevMonth = new Date(year, month, 0).getDate();
                      const today = new Date();
                      const cells: React.ReactNode[] = [];
                      for (let i = 0; i < firstDay; i++) {
                        const day = daysInPrevMonth - firstDay + i + 1;
                        cells.push(
                          <button key={`prev-${i}`} type="button" className="w-8 h-8 text-xs rounded-md text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => setModalCalendarDate(new Date(year, month - 1, day))}>
                            {day}
                          </button>
                        );
                      }
                      for (let day = 1; day <= daysInMonth; day++) {
                        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                        const isSelected = modalDueDate === dateStr;
                        const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
                        cells.push(
                          <button
                            key={`current-${day}`}
                            type="button"
                            onClick={() => { setModalDueDate(dateStr); setModalDateDropdownOpen(false); }}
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
                          <button key={`next-${i}`} type="button" className="w-8 h-8 text-xs rounded-md text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => setModalCalendarDate(new Date(year, month + 1, i))}>
                            {i}
                          </button>
                        );
                      }
                      return cells;
                    })()}
                  </div>
                  <div className="mt-2 pt-2 border-t border-border flex justify-between">
                    <button type="button" onClick={() => { setModalDueDate(''); setModalDateDropdownOpen(false); }} className="text-xs text-muted-foreground hover:text-foreground">Clear</button>
                    <button
                      type="button"
                      onClick={() => {
                        const today = new Date();
                        const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                        setModalDueDate(dateStr);
                        setModalCalendarDate(today);
                        setModalDateDropdownOpen(false);
                      }}
                      className="text-xs text-primary font-medium hover:underline"
                    >
                      Today
                    </button>
                  </div>
                </div>
              </FloatingMenu>
            </div>
          </div>
          <Textarea label="Description" name="description" rows={3} />
          <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-border">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsTaskModalOpen(false)}>
              
              Cancel
            </Button>
            <Button type="submit" loading={isSavingTask} disabled={isSavingTask}>{isSavingTask ? 'Creating…' : 'Create Task'}</Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() =>
        setDeleteModal({
          isOpen: false,
          type: 'task',
          id: null
        })
        }
        loading={isDeleting}
        onConfirm={
        deleteModal.type === 'project' ?
        handleDeleteProject :
        handleDeleteTask
        }
        title={`Delete ${deleteModal.type === 'project' ? 'Project' : 'Task'}`}
        description={`Are you sure you want to delete this ${deleteModal.type}? This action cannot be undone.`} />
      
    </DashboardLayout>);

}