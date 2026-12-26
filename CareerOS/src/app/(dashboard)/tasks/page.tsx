"use client";
import React, { Suspense, useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { TaskBoard } from '@/components/tasks/TaskBoard';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { Checkbox } from '@/components/ui/Checkbox';
import { BulkActionBar, BulkMenu } from '@/components/ui/BulkActionBar';
import { CardsSkeleton, Skeleton, TableSkeleton } from '@/components/ui/Skeleton';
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
  bulkDelete,
  bulkUpdate,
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
import { useSelection } from '@/lib/hooks/useSelection';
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
  TrendingUp,
  Save,
  RotateCcw,
  Tag,
  CheckCircle2 } from
'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

type TaskDraft = {
  id: string;
  title: string;
  description: string;
  type: TaskType;
  status: TaskStatus;
  priority: TaskPriority;
  progress: number;
  due_date: string;
};

function toTaskDraft(task: Task): TaskDraft {
  return {
    id: task.id,
    title: task.title,
    description: task.description ?? '',
    type: task.type,
    status: task.status,
    priority: task.priority,
    progress: task.progress,
    due_date: task.due_date ? task.due_date.slice(0, 10) : ''
  };
}
function taskDraftsEqual(a: TaskDraft, b: TaskDraft) {
  return (
    a.id === b.id &&
    a.title === b.title &&
    a.description === b.description &&
    a.type === b.type &&
    a.status === b.status &&
    a.priority === b.priority &&
    a.progress === b.progress &&
    a.due_date === b.due_date
  );
}
function TasksPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const projectParam = searchParams.get('project');
  const viewParam = searchParams.get('view');
  const viewMode: 'board' | 'list' = viewParam === 'list' ? 'list' : 'board';
  const updateQuery = useCallback(
    (mutate: (params: URLSearchParams) => void, mode: 'push' | 'replace' = 'push') => {
      const params = new URLSearchParams(searchParams.toString());
      mutate(params);
      const query = params.toString();
      router[mode](query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );
  const { user } = useAuth();
  const toast = useToast();
  const { data: projectsData, setData: setProjects, loading: projectsLoading } = useAsyncData(
    () => listProjects(),
    []
  );
  const { data: tasksData, setData: setTasks, loading: tasksLoading } = useAsyncData(() => listTasks(), []);
  const projects = useMemo(() => projectsData ?? [], [projectsData]);
  const tasks = useMemo(() => tasksData ?? [], [tasksData]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  // Project Modal State
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [isSavingTask, setIsSavingTask] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const selection = useSelection();
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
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
  const [taskDraft, setTaskDraft] = useState<TaskDraft | null>(null);
  const [isSavingTaskDetails, setIsSavingTaskDetails] = useState(false);
  const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);
  const [pendingTaskSwitch, setPendingTaskSwitch] = useState<Task | null>(null);
  const [pendingProjectSwitch, setPendingProjectSwitch] = useState<string | null>(null);
  const [openStatusDropdownId, setOpenStatusDropdownId] = useState<
    string | null>(
    null);
  const [openPanelDropdown, setOpenPanelDropdown] = useState<'status' | 'priority' | 'type' | null>(null);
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
  const listScrollRef = useRef<HTMLDivElement>(null);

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
  useEffect(() => {
    if (projectsLoading) return;

    if (projects.length === 0) {
      if (activeProjectId !== null) setActiveProjectId(null);
      if (projectParam) {
        updateQuery((params) => params.delete('project'), 'replace');
      }
      return;
    }

    const projectFromUrl = projects.some((project) => project.id === projectParam)
      ? projectParam
      : null;

    if (projectFromUrl) {
      if (projectFromUrl !== activeProjectId) setActiveProjectId(projectFromUrl);
      return;
    }

    const fallbackProjectId =
      activeProjectId && projects.some((project) => project.id === activeProjectId)
        ? activeProjectId
        : projects[0].id;

    if (fallbackProjectId !== activeProjectId) setActiveProjectId(fallbackProjectId);
    if (projectParam !== fallbackProjectId) {
      updateQuery((params) => params.set('project', fallbackProjectId), 'replace');
    }
  }, [activeProjectId, projects, projectsLoading, projectParam, updateQuery]);

  useEffect(() => {
    setIsPanelOpen(false);
    setSelectedTask(null);
    setTaskDraft(null);
    setIsDiscardModalOpen(false);
    setPendingTaskSwitch(null);
    setPendingProjectSwitch(null);
  }, [activeProjectId]);

  useEffect(() => {
    listScrollRef.current?.scrollTo({ top: 0 });
  }, [activeProjectId, viewMode]);

  useEffect(() => {
    if (!viewParam || viewParam === 'list') return;
    updateQuery((params) => params.delete('view'), 'replace');
  }, [updateQuery, viewParam]);

  const applyProjectSelection = (projectId: string) => {
    setActiveProjectId(projectId);
    updateQuery((params) => params.set('project', projectId));
  };
  const selectProject = (projectId: string) => {
    if (projectId === activeProjectId && projectParam === projectId) return;
    if (isPanelOpen && draftDirty) {
      setPendingTaskSwitch(null);
      setPendingProjectSwitch(projectId);
      setIsDiscardModalOpen(true);
      return;
    }
    applyProjectSelection(projectId);
  };

  const changeViewMode = (mode: 'board' | 'list') => {
    if ((mode === 'board' && !viewParam) || (mode === 'list' && viewParam === 'list')) return;
    updateQuery((params) => {
      if (mode === 'board') {
        params.delete('view');
      } else {
        params.set('view', mode);
      }
    });
  };

  const projectTasks = useMemo(
    () => tasks.filter((t) => t.project_id === activeProjectId),
    [tasks, activeProjectId]
  );
  const projectTaskIds = useMemo(() => projectTasks.map((t) => t.id), [projectTasks]);
  const panelDraft =
    selectedTask && taskDraft?.id === selectedTask.id
      ? taskDraft
      : selectedTask
        ? toTaskDraft(selectedTask)
        : null;
  const draftDirty =
    !!selectedTask &&
    !!taskDraft &&
    taskDraft.id === selectedTask.id &&
    (taskDraft.title !== selectedTask.title ||
      taskDraft.description !== (selectedTask.description ?? '') ||
      taskDraft.type !== selectedTask.type ||
      taskDraft.status !== selectedTask.status ||
      taskDraft.priority !== selectedTask.priority ||
      taskDraft.progress !== selectedTask.progress ||
      taskDraft.due_date !== (selectedTask.due_date ? selectedTask.due_date.slice(0, 10) : ''));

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
        updateQuery((params) => params.set('project', newProject.id));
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
      const remainingProjects = projects.filter((project) => project.id !== deleteModal.id);
      setProjects((prev) => (prev ?? []).filter((p) => p.id !== deleteModal.id));
      setTasks((prev) => (prev ?? []).filter((t) => t.project_id !== deleteModal.id));
      if (activeProjectId === deleteModal.id) {
        const nextProjectId = remainingProjects[0]?.id ?? null;
        setActiveProjectId(nextProjectId);
        updateQuery((params) => {
          if (nextProjectId) {
            params.set('project', nextProjectId);
          } else {
            params.delete('project');
          }
        }, 'replace');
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
    setModalStatusValue(status);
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
  const openTaskPanel = async (task: Task) => {
    setSelectedTask(task);
    setTaskDraft(toTaskDraft(task));
    setIsPanelOpen(true);
    setIsDiscardModalOpen(false);
    setPendingTaskSwitch(null);
    setPendingProjectSwitch(null);
    setNewComment('');
    setIsAddingField(false);
    setNewFieldKey('');
    setNewFieldValue('');
    setOpenPanelDropdown(null);
    setPanelDateDropdownOpen(false);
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
  const handleTaskClick = async (task: Task) => {
    if (isPanelOpen && selectedTask?.id === task.id) return;
    if (isPanelOpen && draftDirty) {
      setPendingProjectSwitch(null);
      setPendingTaskSwitch(task);
      setIsDiscardModalOpen(true);
      return;
    }
    await openTaskPanel(task);
  };
  const handleDeleteTask = async () => {
    if (!deleteModal.id || isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteTask(deleteModal.id);
      setTasks((prev) => (prev ?? []).filter((t) => t.id !== deleteModal.id));
      setIsPanelOpen(false);
      setSelectedTask(null);
      setTaskDraft(null);
      setIsDiscardModalOpen(false);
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
    const originalTask = tasks.find((t) => t.id === taskId);
    if (!originalTask || originalTask.status === newStatus) return;
    setTasks((prev) => {
      const updatedTasks = [...(prev ?? [])];
      const draggedTaskIndex = updatedTasks.findIndex((t) => t.id === taskId);
      if (draggedTaskIndex === -1) return prev;

      const [existing] = updatedTasks.splice(draggedTaskIndex, 1);
      const draggedTask: Task = {
        ...existing,
        status: newStatus,
        updated_at: new Date().toISOString(),
      };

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
    setSelectedTask((prev) => (prev && prev.id === taskId ? { ...prev, status: newStatus } : prev));
    updateTask(taskId, { status: newStatus }).catch((error: unknown) => {
      setTasks((prev) =>
        (prev ?? []).map((task) =>
          task.id === taskId
            ? { ...task, status: originalTask.status, updated_at: originalTask.updated_at }
            : task
        )
      );
      setSelectedTask((prev) =>
        prev && prev.id === taskId
          ? { ...prev, status: originalTask.status, updated_at: originalTask.updated_at }
          : prev
      );
      toast.error(error instanceof Error ? error.message : 'Could not update the status');
    });
    setOpenStatusDropdownId(null);
  };
  const handleBulkTaskUpdate = async (patch: Partial<Task>) => {
    if (bulkBusy || selection.count === 0) return;
    setBulkBusy(true);
    const ids = selection.selectedList;
    try {
      await bulkUpdate('tasks', ids, patch as never);
      setTasks((prev) =>
        (prev ?? []).map((task) =>
          ids.includes(task.id) ? { ...task, ...patch, updated_at: new Date().toISOString() } : task
        )
      );
      if (selectedTask && ids.includes(selectedTask.id)) {
        setSelectedTask((prev) => (prev ? { ...prev, ...patch } : prev));
      }
      selection.clear();
      toast.success(`Updated ${ids.length} task(s).`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update the selected tasks');
    } finally {
      setBulkBusy(false);
    }
  };
  const handleBulkDeleteTasks = async () => {
    if (bulkBusy) return;
    setBulkBusy(true);
    const ids = selection.selectedList;
    try {
      await bulkDelete('tasks', ids);
      setTasks((prev) => (prev ?? []).filter((task) => !ids.includes(task.id)));
      if (selectedTask && ids.includes(selectedTask.id)) {
        setIsPanelOpen(false);
        setSelectedTask(null);
        setTaskDraft(null);
      }
      selection.clear();
      setBulkDeleteOpen(false);
      toast.success(`Deleted ${ids.length} task(s).`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the selected tasks');
    } finally {
      setBulkBusy(false);
    }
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
    const taskId = selectedTask.id;
    const previousFields = selectedTask.custom_fields ?? [];
    setIsSavingField(true);
    const field: CustomField = {
      id: generateId(),
      key: newFieldKey.trim(),
      value: newFieldValue.trim()
    };
    const updatedFields = [...previousFields, field];
    updateTaskInState(taskId, { custom_fields: updatedFields }, false);
    try {
      const saved = await saveCustomFields('task', taskId, updatedFields);
      updateTaskInState(taskId, { custom_fields: saved }, false);
      cancelCustomField();
      toast.success('Custom field added.');
    } catch (error) {
      updateTaskInState(taskId, { custom_fields: previousFields }, false);
      toast.error(error instanceof Error ? error.message : 'Could not save the field');
    } finally {
      setIsSavingField(false);
    }
  };
  const handleDeleteCustomField = async (fieldId: string) => {
    if (!selectedTask || busyFieldId) return;
    const taskId = selectedTask.id;
    const previousFields = selectedTask.custom_fields ?? [];
    setBusyFieldId(fieldId);
    const updatedFields = previousFields.filter((f) => f.id !== fieldId);
    updateTaskInState(taskId, { custom_fields: updatedFields }, false);
    try {
      const saved = await saveCustomFields('task', taskId, updatedFields);
      updateTaskInState(taskId, { custom_fields: saved }, false);
      toast.success('Custom field removed.');
    } catch (error) {
      updateTaskInState(taskId, { custom_fields: previousFields }, false);
      toast.error(error instanceof Error ? error.message : 'Could not remove the field');
    } finally {
      setBusyFieldId(null);
    }
  };
  const updateDraft = (updates: Partial<Omit<TaskDraft, 'id'>>) => {
    setTaskDraft((prev) =>
      prev
        ? { ...prev, ...updates }
        : selectedTask
          ? { ...toTaskDraft(selectedTask), ...updates }
          : prev
    );
  };
  const resetTaskDraft = () => {
    if (!selectedTask) return;
    setTaskDraft(toTaskDraft(selectedTask));
    setOpenPanelDropdown(null);
    setPanelDateDropdownOpen(false);
  };
  const cancelCustomField = () => {
    setIsAddingField(false);
    setNewFieldKey('');
    setNewFieldValue('');
  };
  const closeTaskPanel = () => {
    if (isSavingTaskDetails) return;
    if (draftDirty) {
      setPendingTaskSwitch(null);
      setPendingProjectSwitch(null);
      setIsDiscardModalOpen(true);
      return;
    }
    setPendingTaskSwitch(null);
    setPendingProjectSwitch(null);
    setOpenPanelDropdown(null);
    setPanelDateDropdownOpen(false);
    setIsPanelOpen(false);
  };
  const discardTaskChanges = () => {
    const nextTask = pendingTaskSwitch;
    const nextProjectId = pendingProjectSwitch;
    setIsDiscardModalOpen(false);
    setPendingTaskSwitch(null);
    setPendingProjectSwitch(null);
    if (nextTask) {
      void openTaskPanel(nextTask);
      return;
    }
    if (nextProjectId) {
      setIsPanelOpen(false);
      setSelectedTask(null);
      setTaskDraft(null);
      applyProjectSelection(nextProjectId);
      return;
    }
    resetTaskDraft();
    setIsPanelOpen(false);
  };
  const handleSaveTaskDetails = async () => {
    if (!selectedTask || !taskDraft || !draftDirty || isSavingTaskDetails) return;
    if (!taskDraft.title.trim()) {
      toast.error('Task title is required.');
      return;
    }

    const submittedDraft = taskDraft;
    setIsSavingTaskDetails(true);
    try {
      const saved = await updateTask(selectedTask.id, {
        title: submittedDraft.title.trim(),
        description: submittedDraft.description.trim() || null,
        type: submittedDraft.type,
        status: submittedDraft.status,
        priority: submittedDraft.priority,
        progress: submittedDraft.progress,
        due_date: submittedDraft.due_date || null
      });

      setTasks((prev) =>
        (prev ?? []).map((task) =>
          task.id === saved.id
            ? { ...task, ...saved, comments: task.comments, custom_fields: task.custom_fields }
            : task
        )
      );
      setSelectedTask((prev) =>
        prev?.id === saved.id
          ? { ...prev, ...saved, comments: prev.comments, custom_fields: prev.custom_fields }
          : prev
      );
      setTaskDraft((prev) =>
        prev && prev.id === saved.id && taskDraftsEqual(prev, submittedDraft)
          ? toTaskDraft(saved)
          : prev
      );
      setIsDiscardModalOpen(false);
      setPendingTaskSwitch(null);
      setPendingProjectSwitch(null);
      toast.success('Task updated.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update the task');
    } finally {
      setIsSavingTaskDetails(false);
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
    <DashboardLayout fillHeight title="Tasks" subtitle="Manage your projects and tasks">
      <div className="flex min-h-0 flex-1 flex-col gap-4">
        {/* Statistics Banner */}
        {activeProject && (
          <div className="grid shrink-0 grid-cols-2 gap-4 lg:grid-cols-4">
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

        <div className="relative flex min-h-0 flex-1 flex-col gap-4 md:gap-5 lg:flex-row">
        {/* Left Sidebar - Projects List */}
        <div className="group/sidebar flex w-full shrink-0 flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-xl lg:w-72">
          <div className="flex items-center justify-between px-1">
            <h3 className="py-1 text-xs font-bold uppercase tracking-wider text-foreground">Projects</h3>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-1"
              title="New project"
              aria-label="New project"
              onClick={() => {
                setEditingProject(null);
                setIsProjectModalOpen(true);
              }}>

              <Plus className="w-4 h-4" />
            </Button>
          </div>

          <div className="hide-scrollbar flex flex-1 gap-2 overflow-x-auto pb-2 lg:min-h-0 lg:flex-col lg:overflow-y-auto lg:pb-0">
            {projectsLoading ? (
              <div className="flex gap-2 lg:flex-col">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-10 min-w-[200px] rounded-lg lg:min-w-0" />
                ))}
              </div>
            ) : projects.map((project) => {
              const isActive = activeProjectId === project.id;
              const pTasks = tasks.filter((t) => t.project_id === project.id);
              return (
                <div
                  key={project.id}
                  className={`group/project flex min-w-[200px] shrink-0 items-center justify-between gap-1 rounded-lg border px-3 py-2.5 transition-all duration-200 lg:min-w-0 ${isActive ? 'border-primary/40 bg-primary/20 shadow-sm' : 'border-transparent bg-background shadow-none hover:border-primary/40 hover:bg-muted/50'}`}>

                  <button
                    type="button"
                    onClick={() => selectProject(project.id)}
                    aria-current={isActive ? 'true' : undefined}
                    title={project.name}
                    className="flex min-w-0 flex-1 items-center gap-2.5 truncate text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded">
                    <div
                      className="w-4 h-4 rounded-full shrink-0 shadow-inner"
                      style={{
                        backgroundColor: project.color
                      }} />

                    <span
                      className={`truncate text-xs font-bold ${isActive ? 'text-primary' : 'text-foreground'}`}>
                      {project.name}
                    </span>
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      title={`Edit ${project.name}`}
                      aria-label={`Edit ${project.name}`}
                      onClick={() => {
                        setEditingProject(project);
                        setIsProjectModalOpen(true);
                      }}
                      className="rounded p-0.5 text-muted-foreground opacity-100 transition-all hover:bg-primary/10 focus-visible:opacity-100 lg:opacity-0 lg:group-hover/project:opacity-100 lg:group-focus-within/project:opacity-100">
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      title={`Delete ${project.name}`}
                      aria-label={`Delete ${project.name}`}
                      onClick={() => {
                        setDeleteModal({ isOpen: true, type: 'project', id: project.id });
                      }}
                      className="rounded p-0.5 text-muted-foreground opacity-100 transition-all hover:bg-destructive/15 hover:text-destructive focus-visible:opacity-100 lg:opacity-0 lg:group-hover/project:opacity-100 lg:group-focus-within/project:opacity-100">
                      <Trash2 className="w-3 h-3" />
                    </button>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${isActive ? 'border-primary/30 bg-primary/20 text-primary' : 'border-border bg-muted text-muted-foreground'}`}>
                      {pTasks.length}
                    </span>
                  </div>
                </div>);

            })}
            {!projectsLoading && projects.length === 0 && (
              <div className="rounded-lg border border-dashed border-border py-4 text-center text-sm text-muted-foreground">
                No projects yet
              </div>
            )}
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xl transition-all duration-500">
          {projectsLoading ?
          <div className="flex-1 overflow-auto p-4">
            <CardsSkeleton count={3} />
          </div> :
          activeProject ?
          <div className="flex h-full min-h-0 flex-col">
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
                    type="button"
                    aria-pressed={viewMode === 'board'}
                    onClick={() => changeViewMode('board')}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded transition-colors ${viewMode === 'board' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>

                      <Layout className="w-4 h-4" /> Board
                    </button>
                    <button
                    type="button"
                    aria-pressed={viewMode === 'list'}
                    onClick={() => changeViewMode('list')}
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
              <div className="min-h-0 flex-1 overflow-hidden p-4">
                {tasksLoading ? (
                  viewMode === 'list' ? <TableSkeleton rows={6} columns={5} /> : <CardsSkeleton count={4} />
                ) : viewMode === 'board' ?
              <TaskBoard
                tasks={projectTasks}
                onTaskClick={handleTaskClick}
                onAdd={handleAddTask}
                onStatusChange={handleStatusChange}
                isSelected={selection.isSelected}
                onToggleSelect={selection.toggle}
                allSelected={selection.allSelected}
                someSelected={selection.someSelected}
                onToggleAll={selection.toggleAll} /> :


              <div ref={listScrollRef} className="h-full overflow-auto border border-border rounded-lg">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-muted-foreground uppercase bg-muted/20 border-b border-border sticky top-0 z-10">
                        <tr>
                          <th className="px-4 py-2.5 w-10">
                            <Checkbox
                              size="sm"
                              checked={selection.allSelected(projectTaskIds)}
                              indeterminate={selection.someSelected(projectTaskIds)}
                              onChange={() => selection.toggleAll(projectTaskIds)}
                              label="Select all tasks in this project"
                            />
                          </th>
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

                              <td className="px-4 py-2.5 w-10">
                                <Checkbox
                                  size="sm"
                                  checked={selection.isSelected(task.id)}
                                  onChange={() => selection.toggle(task.id)}
                                  label={`Select ${task.title}`}
                                />
                              </td>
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
          {isPanelOpen && selectedTask && panelDraft &&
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
              className="fixed inset-0 z-[140] bg-background/60 backdrop-blur-sm lg:hidden"
              onClick={closeTaskPanel} />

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
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
                  e.preventDefault();
                  void handleSaveTaskDetails();
                }
              }}
              className="fixed lg:absolute top-0 right-0 bottom-0 z-[150] flex h-screen w-full flex-col overflow-hidden border-l border-border bg-card shadow-2xl sm:w-[480px] lg:h-full xl:w-[520px]">

                <div className="relative shrink-0 overflow-hidden border-b border-border">
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `radial-gradient(circle at 12% 0%, ${activeProject?.color ?? '#6366f1'}26, transparent 58%)`
                    }} />
                  <div className="relative flex items-center justify-between gap-3 px-4 pt-4">
                    <div className="flex min-w-0 items-center gap-2 text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground">
                      <Folder className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{activeProject?.name ?? 'Project'}</span>
                      <span className="text-border">/</span>
                      <span className="text-foreground/60">Task</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                      type="button"
                      onClick={() =>
                      setDeleteModal({
                        isOpen: true,
                        type: 'task',
                        id: selectedTask.id
                      })
                      }
                      className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
                      title="Delete task"
                      aria-label="Delete task">

                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button
                      type="button"
                      onClick={closeTaskPanel}
                      className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-foreground"
                      title="Close task details"
                      aria-label="Close task details">

                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  <div className="relative px-5 pb-5 pt-4">
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${TYPE_CONFIG[panelDraft.type].color}`}>
                        {TYPE_CONFIG[panelDraft.type].label}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_CONFIG[panelDraft.status].color}`}>
                        {STATUS_CONFIG[panelDraft.status].label}
                      </span>
                      <span className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                        {(() => {
                          const PriorityIcon = PRIORITY_CONFIG[panelDraft.priority].icon;
                          return <PriorityIcon className={`h-3.5 w-3.5 ${PRIORITY_CONFIG[panelDraft.priority].color}`} />;
                        })()}
                        {PRIORITY_CONFIG[panelDraft.priority].label}
                      </span>
                    </div>

                    <input
                    type="text"
                    value={panelDraft.title}
                    onChange={(e) => updateDraft({ title: e.target.value })}
                    className="w-full bg-transparent text-2xl font-bold tracking-tight text-foreground placeholder:text-muted-foreground focus:outline-none"
                    placeholder="Task title" />

                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                      <span>Created {formatRelativeDate(selectedTask.created_at)}</span>
                      <span className="text-border">•</span>
                      <span>Updated {formatRelativeDate(selectedTask.updated_at)}</span>
                      {draftDirty &&
                      <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-semibold text-amber-600 dark:text-amber-400">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
                          Unsaved
                        </span>
                      }
                    </div>
                  </div>
                </div>

                <div className="flex-1 space-y-6 overflow-y-auto p-5 hide-scrollbar">
                  <section>
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Properties</h3>
                      <span className="text-[11px] text-muted-foreground/70">Click to edit</span>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-border/60 bg-muted/20 p-3 transition-colors hover:border-border">
                        <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          <CheckSquare className="h-3.5 w-3.5" /> Status
                        </div>
                        <div className="relative" data-dropdown onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            data-dropdown
                            onClick={() => { setPanelDateDropdownOpen(false); setOpenPanelDropdown(openPanelDropdown === 'status' ? null : 'status'); }}
                            className="flex h-9 w-full items-center justify-between rounded-lg border border-border bg-background px-2.5 text-left text-sm shadow-sm transition-colors hover:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/20"
                          >
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_CONFIG[panelDraft.status].color}`}>
                              {STATUS_CONFIG[panelDraft.status].label}
                            </span>
                            <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${openPanelDropdown === 'status' ? 'rotate-180' : ''}`} />
                          </button>
                          {openPanelDropdown === 'status' && (
                            <div
                              data-dropdown
                              className="absolute left-0 top-full z-[200] mt-1 w-full rounded-lg border border-border bg-card py-1 shadow-xl"
                              style={dropdownStyle}
                            >
                              {Object.entries(STATUS_CONFIG).map(([status, config]) => (
                                <button
                                  key={status}
                                  type="button"
                                  onClick={() => {
                                    updateDraft({ status: status as TaskStatus });
                                    setOpenPanelDropdown(null);
                                  }}
                                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-foreground transition-colors hover:bg-primary/10"
                                >
                                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${config.color}`}>
                                    {config.label}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="rounded-xl border border-border/60 bg-muted/20 p-3 transition-colors hover:border-border">
                        <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          <AlertCircle className="h-3.5 w-3.5" /> Priority
                        </div>
                        <div className="relative" data-dropdown onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            data-dropdown
                            onClick={() => { setPanelDateDropdownOpen(false); setOpenPanelDropdown(openPanelDropdown === 'priority' ? null : 'priority'); }}
                            className="flex h-9 w-full items-center justify-between rounded-lg border border-border bg-background px-2.5 text-left text-sm shadow-sm transition-colors hover:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/20"
                          >
                            <div className="flex items-center gap-1.5">
                              {(() => {
                                const PriorityIcon = PRIORITY_CONFIG[panelDraft.priority].icon;
                                return <PriorityIcon className={`h-3.5 w-3.5 ${PRIORITY_CONFIG[panelDraft.priority].color}`} />;
                              })()}
                              <span className="text-sm font-medium text-foreground">
                                {PRIORITY_CONFIG[panelDraft.priority].label}
                              </span>
                            </div>
                            <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${openPanelDropdown === 'priority' ? 'rotate-180' : ''}`} />
                          </button>
                          {openPanelDropdown === 'priority' && (
                            <div
                              data-dropdown
                              className="absolute left-0 top-full z-[200] mt-1 w-full rounded-lg border border-border bg-card py-1 shadow-xl"
                              style={dropdownStyle}
                            >
                              {Object.entries(PRIORITY_CONFIG).map(([priority, config]) => {
                                const PriorityIcon = config.icon;
                                return (
                                  <button
                                    key={priority}
                                    type="button"
                                    onClick={() => {
                                      updateDraft({ priority: priority as TaskPriority });
                                      setOpenPanelDropdown(null);
                                    }}
                                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-foreground transition-colors hover:bg-primary/10"
                                  >
                                    <PriorityIcon className={`h-3.5 w-3.5 ${config.color}`} />
                                    <span className="font-medium">{config.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="rounded-xl border border-border/60 bg-muted/20 p-3 transition-colors hover:border-border">
                        <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          <Tag className="h-3.5 w-3.5" /> Type
                        </div>
                        <div className="relative" data-dropdown onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            data-dropdown
                            onClick={() => { setPanelDateDropdownOpen(false); setOpenPanelDropdown(openPanelDropdown === 'type' ? null : 'type'); }}
                            className="flex h-9 w-full items-center justify-between rounded-lg border border-border bg-background px-2.5 text-left text-sm shadow-sm transition-colors hover:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/20"
                          >
                            <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${TYPE_CONFIG[panelDraft.type].color}`}>
                              {TYPE_CONFIG[panelDraft.type].label}
                            </span>
                            <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${openPanelDropdown === 'type' ? 'rotate-180' : ''}`} />
                          </button>
                          {openPanelDropdown === 'type' && (
                            <div
                              data-dropdown
                              className="absolute left-0 top-full z-[200] mt-1 w-full rounded-lg border border-border bg-card py-1 shadow-xl"
                              style={dropdownStyle}
                            >
                              {Object.entries(TYPE_CONFIG).map(([type, config]) => (
                                <button
                                  key={type}
                                  type="button"
                                  onClick={() => {
                                    updateDraft({ type: type as TaskType });
                                    setOpenPanelDropdown(null);
                                  }}
                                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-foreground transition-colors hover:bg-primary/10"
                                >
                                  <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${config.color}`}>
                                    {config.label}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="rounded-xl border border-border/60 bg-muted/20 p-3 transition-colors hover:border-border">
                        <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5" /> Due date
                        </div>
                        <div className="relative" data-dropdown ref={panelDateRef} onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            data-dropdown
                            onClick={() => { setOpenPanelDropdown(null); setPanelDateDropdownOpen(!panelDateDropdownOpen); setModalDateDropdownOpen(false); }}
                            className="flex h-9 w-full items-center justify-between rounded-lg border border-border bg-background px-2.5 text-left text-sm shadow-sm transition-colors hover:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/20"
                          >
                            <span className={!panelDraft.due_date ? 'text-muted-foreground' : 'text-foreground'}>
                              {panelDraft.due_date ? new Date(`${panelDraft.due_date}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'No due date'}
                            </span>
                            <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${panelDateDropdownOpen ? 'rotate-180' : ''}`} />
                          </button>
                          {panelDateDropdownOpen && (
                            <div
                              data-dropdown
                              className="absolute right-0 top-full z-[200] mt-1 w-[280px] rounded-lg border border-border p-3 shadow-xl"
                              style={dropdownStyle}
                            >
                              <div className="mb-3 flex items-center justify-between">
                                <button type="button" onClick={() => setPanelCalendarDate(new Date(panelCalendarDate.getFullYear(), panelCalendarDate.getMonth() - 1, 1))} className="rounded p-1 transition-colors hover:bg-primary/10">
                                  <ChevronDown className="h-4 w-4 rotate-90 text-muted-foreground" />
                                </button>
                                <span className="text-sm font-semibold text-foreground">
                                  {panelCalendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                                </span>
                                <button type="button" onClick={() => setPanelCalendarDate(new Date(panelCalendarDate.getFullYear(), panelCalendarDate.getMonth() + 1, 1))} className="rounded p-1 transition-colors hover:bg-primary/10">
                                  <ChevronDown className="h-4 w-4 -rotate-90 text-muted-foreground" />
                                </button>
                              </div>
                              <div className="mb-1 grid grid-cols-7 gap-0.5">
                                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
                                  <div key={d} className="py-1 text-center text-[10px] font-semibold text-muted-foreground">{d}</div>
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
                                  const currentVal = panelDraft.due_date;
                                  const cells: React.ReactNode[] = [];
                                  for (let i = 0; i < firstDay; i++) {
                                    const day = daysInPrevMonth - firstDay + i + 1;
                                    cells.push(
                                      <button key={`prev-${i}`} type="button" className="flex h-8 w-8 items-center justify-center rounded-md text-xs text-muted-foreground/40 transition-colors hover:bg-muted/50" onClick={() => setPanelCalendarDate(new Date(year, month - 1, day))}>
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
                                        onClick={() => { updateDraft({ due_date: dateStr }); setPanelDateDropdownOpen(false); }}
                                        className={`flex h-8 w-8 items-center justify-center rounded-md text-xs font-medium transition-colors ${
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
                                      <button key={`next-${i}`} type="button" className="flex h-8 w-8 items-center justify-center rounded-md text-xs text-muted-foreground/40 transition-colors hover:bg-muted/50" onClick={() => setPanelCalendarDate(new Date(year, month + 1, i))}>
                                        {i}
                                      </button>
                                    );
                                  }
                                  return cells;
                                })()}
                              </div>
                              <div className="mt-2 flex justify-between border-t border-border pt-2">
                                <button type="button" onClick={() => { updateDraft({ due_date: '' }); setPanelDateDropdownOpen(false); }} className="text-xs text-muted-foreground hover:text-foreground">Clear</button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const today = new Date();
                                    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                                    updateDraft({ due_date: dateStr });
                                    setPanelCalendarDate(today);
                                    setPanelDateDropdownOpen(false);
                                  }}
                                  className="text-xs font-medium text-primary hover:underline"
                                >
                                  Today
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="rounded-xl border border-border/60 bg-muted/20 p-3 transition-colors hover:border-border sm:col-span-2">
                        <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          <span className="flex items-center gap-2">
                            <ArrowUpCircle className="h-3.5 w-3.5" /> Progress
                          </span>
                          <span className="rounded-full bg-background px-2 py-0.5 text-foreground">{panelDraft.progress}%</span>
                        </div>
                        <input
                        type="range"
                        min="0"
                        max="100"
                        step="10"
                        value={panelDraft.progress}
                        onChange={(e) => updateDraft({ progress: parseInt(e.target.value) })}
                        className="w-full accent-primary" />
                      </div>
                    </div>
                  </section>

                  {/* Description */}
                  <section>
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                        <AlignLeft className="h-3.5 w-3.5" /> Description
                      </h3>
                      <span className="text-[11px] text-muted-foreground/70">Long-form notes</span>
                    </div>
                    <textarea
                    value={panelDraft.description}
                    onChange={(e) => updateDraft({ description: e.target.value })}
                    placeholder="Add context, links, or next steps..."
                    className="min-h-[140px] w-full resize-y rounded-xl border border-border bg-muted/20 p-4 text-sm leading-relaxed text-foreground shadow-inner transition-colors placeholder:text-muted-foreground/70 hover:border-border focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
                  </section>

                  {/* Custom Fields */}
                  <section>
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <div>
                        <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                          <List className="h-3.5 w-3.5" /> Custom fields
                        </h3>
                        <p className="mt-1 text-[11px] text-muted-foreground/70">Saved instantly, independent of task edits.</p>
                      </div>
                      <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsAddingField(true)}
                      disabled={isAddingField}
                      className="h-7 shrink-0 px-2 text-xs">

                        <Plus className="mr-1 w-3 h-3" /> Add field
                      </Button>
                    </div>

                    <div className="space-y-2">
                      {selectedTask.custom_fields?.map((field) =>
                    <div
                      key={field.id}
                      className="group flex items-start gap-3 rounded-lg border border-border/60 bg-muted/20 p-2.5 transition-colors hover:border-border">

                          <div
                        className="w-1/3 truncate pt-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
                        title={field.key}>

                            {field.key}
                          </div>
                          <div className="flex-1 break-words text-sm text-foreground">
                            {field.value}
                          </div>
                          <button
                        type="button"
                        onClick={() => handleDeleteCustomField(field.id)}
                        disabled={busyFieldId === field.id}
                        title="Remove field"
                        aria-label={`Remove ${field.key}`}
                        className="rounded p-1 text-muted-foreground opacity-60 transition-all hover:bg-destructive/15 hover:text-destructive focus-visible:opacity-100 disabled:opacity-40 group-hover:opacity-100">

                            <X className="w-3 h-3" />
                          </button>
                        </div>
                    )}

                      {isAddingField &&
                    <div className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 p-2.5">
                          <input
                        type="text"
                        placeholder="Field name"
                        value={newFieldKey}
                        onChange={(e) => setNewFieldKey(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomField();
                          }
                          if (e.key === 'Escape') cancelCustomField();
                        }}
                        className="w-1/3 rounded-md border border-border bg-background px-2 py-1.5 text-xs focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        autoFocus />

                          <input
                        type="text"
                        placeholder="Value"
                        value={newFieldValue}
                        onChange={(e) => setNewFieldValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomField();
                          }
                          if (e.key === 'Escape') cancelCustomField();
                        }}
                        className="flex-1 rounded-md border border-border bg-background px-2 py-1.5 text-xs focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" />

                          <button
                          type="button"
                          onClick={handleAddCustomField}
                          disabled={isSavingField || !newFieldKey.trim() || !newFieldValue.trim()}
                          title="Add field"
                          aria-label="Add field"
                          className="rounded-md bg-primary p-1.5 text-white transition-colors hover:bg-primary/90 disabled:opacity-40">

                              <CheckSquare className="w-3.5 h-3.5" />
                            </button>
                            <button
                          type="button"
                          onClick={cancelCustomField}
                          title="Cancel"
                          aria-label="Cancel adding field"
                          className="rounded-md bg-muted p-1.5 text-muted-foreground transition-colors hover:bg-muted/70">

                              <X className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    }

                      {(!selectedTask.custom_fields ||
                    selectedTask.custom_fields.length === 0) &&
                    !isAddingField &&
                    <div className="rounded-lg border border-dashed border-border/70 bg-muted/10 px-3 py-4 text-center text-xs text-muted-foreground">
                            No custom fields yet.
                          </div>
                    }
                    </div>
                  </section>

                  {/* Comments Timeline */}
                  <section className="border-t border-border pt-5">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                        <MessageSquare className="h-3.5 w-3.5" /> Activity & comments
                      </h3>
                      <span className="rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                        {selectedTask.comments?.length ?? 0}
                      </span>
                    </div>

                    <div className="relative mb-4 space-y-4 before:absolute before:bottom-0 before:left-3.5 before:top-0 before:w-px before:-translate-x-1/2 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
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
                            type="button"
                            onClick={() => handleDeleteComment(comment.id)}
                            disabled={busyCommentId === comment.id}
                            title="Delete comment"
                            aria-label="Delete comment"
                            className="shrink-0 rounded p-1 text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive disabled:opacity-40"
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
                        type="button"
                        onClick={handleAddComment}
                        disabled={!newComment.trim() || isSavingComment}
                        title="Add comment"
                        aria-label="Add comment"
                        className="absolute bottom-3 right-3 rounded-md bg-primary p-1.5 text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50">

                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </section>
                </div>

                <div className="shrink-0 border-t border-border bg-card/95 p-3 backdrop-blur">
                  <div className="flex items-center justify-between gap-3">
                    <div aria-live="polite" className="flex min-w-0 items-center gap-2 text-[11px] font-medium">
                      {draftDirty ?
                      <>
                          <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-amber-500" />
                          <span className="truncate text-amber-600 dark:text-amber-400">Unsaved changes</span>
                        </> :
                      <>
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                          <span className="truncate text-muted-foreground">All changes saved</span>
                        </>
                      }
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={resetTaskDraft}
                      disabled={!draftDirty || isSavingTaskDetails}
                      className="px-2.5 text-xs">

                        <RotateCcw className="mr-1 h-3.5 w-3.5" /> Discard
                      </Button>
                      <Button
                      type="button"
                      size="sm"
                      onClick={handleSaveTaskDetails}
                      loading={isSavingTaskDetails}
                      disabled={!draftDirty || isSavingTaskDetails}
                      className="px-3 text-xs">

                        {!isSavingTaskDetails && <Save className="mr-1 h-3.5 w-3.5" />}
                        {isSavingTaskDetails ? 'Saving…' : 'Save changes'}
                      </Button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </>
          }
        </AnimatePresence>
      </div>
    </div>

      {/* Discard Changes Modal */}
      <Modal
        isOpen={isDiscardModalOpen}
        onClose={() => {
          setIsDiscardModalOpen(false);
          setPendingTaskSwitch(null);
          setPendingProjectSwitch(null);
        }}
        title="Discard unsaved changes?"
        description={
          pendingTaskSwitch
            ? 'Your edits to this task will be lost before opening another task.'
            : pendingProjectSwitch
              ? 'Your edits to this task will be lost before switching projects.'
              : 'Your edits to this task will be lost if you close the panel now.'
        }>

        <div className="flex justify-end gap-3 border-t border-border pt-4">
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setIsDiscardModalOpen(false);
              setPendingTaskSwitch(null);
              setPendingProjectSwitch(null);
            }}>

            Keep editing
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={discardTaskChanges}>

            {pendingTaskSwitch ? 'Discard & open' : pendingProjectSwitch ? 'Discard & switch' : 'Discard & close'}
          </Button>
        </div>
      </Modal>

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
              <label className="block text-sm font-medium leading-5 text-foreground">Type</label>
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
              <label className="block text-sm font-medium leading-5 text-foreground">Priority</label>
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
              <label className="block text-sm font-medium leading-5 text-foreground">Status</label>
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
              <label className="block text-sm font-medium leading-5 text-foreground">Due Date</label>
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

      <BulkActionBar count={selection.count} onClear={selection.clear}>
        <Button
          variant="ghost"
          size="sm"
          className="shrink-0"
          disabled={bulkBusy}
          onClick={() => handleBulkTaskUpdate({ status: TaskStatus.DONE })}
          icon={<CheckCircle2 className="w-4 h-4" />}>
          Mark Done
        </Button>
        <BulkMenu
          label="Status"
          icon={<Activity className="h-3.5 w-3.5" />}
          disabled={bulkBusy}
          items={Object.entries(STATUS_CONFIG).map(([value, config]) => ({
            label: config.label,
            value,
          }))}
          onSelect={(value) => handleBulkTaskUpdate({ status: value as TaskStatus })}
        />
        <BulkMenu
          label="Priority"
          icon={<AlertCircle className="h-3.5 w-3.5" />}
          disabled={bulkBusy}
          items={Object.entries(PRIORITY_CONFIG).map(([value, config]) => ({
            label: config.label,
            value,
          }))}
          onSelect={(value) => handleBulkTaskUpdate({ priority: value as TaskPriority })}
        />
        <BulkMenu
          label="Project"
          icon={<Folder className="h-3.5 w-3.5" />}
          disabled={bulkBusy}
          items={projects
            .filter((project) => project.id !== activeProjectId)
            .map((project) => ({ label: project.name, value: project.id }))}
          onSelect={(value) => handleBulkTaskUpdate({ project_id: value })}
        />
        <Button
          variant="ghost"
          size="sm"
          className="shrink-0 text-destructive hover:bg-destructive/15"
          disabled={bulkBusy}
          onClick={() => setBulkDeleteOpen(true)}
          icon={<Trash2 className="w-4 h-4" />}>
          Delete
        </Button>
      </BulkActionBar>

      <DeleteConfirmModal
        isOpen={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDeleteTasks}
        loading={bulkBusy}
        title={`Delete ${selection.count} task(s)`}
        description="Are you sure you want to delete the selected tasks? This cannot be undone." />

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

export default function TasksPage() {
  return (
    <Suspense fallback={null}>
      <TasksPageContent />
    </Suspense>
  );
}
