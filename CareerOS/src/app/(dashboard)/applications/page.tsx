"use client";
import React, { useEffect, useMemo, useState, useRef, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { EmptyState } from '@/components/ui/EmptyState';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { Checkbox } from '@/components/ui/Checkbox';
import { BulkActionBar, BulkMenu } from '@/components/ui/BulkActionBar';
import { Pagination } from '@/components/ui/Pagination';
import {
  Application,
  ApplicationStatus,
  CustomField
} from '@/lib/types';
import {
  bulkDelete,
  bulkUpdate,
  createApplication,
  createCompany,
  deleteApplication,
  listApplications,
  listCVs,
  listCompanies,
  saveCustomFields,
  updateApplication
} from '@/lib/data';
import { useAsyncData } from '@/lib/hooks/useAsyncData';
import { useSelection } from '@/lib/hooks/useSelection';
import { TableSkeleton, CardsSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { generateId, formatRelativeDate, getInitials, toExternalUrl } from '@/lib/utils';
import {
  Briefcase,
  Plus,
  Search,
  MoreVertical,
  Pencil,
  Trash2,
  Building2,
  ExternalLink,
  ChevronDown,
  Eye,
  X,
  List,
  LayoutGrid,
  Clock,
  Zap,
  FileText
} from
  'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '@/contexts/ThemeContext';
const STATUS_CONFIG = {
  [ApplicationStatus.APPLIED]: {
    color: 'bg-blue-500',
    label: 'Applied'
  },
  [ApplicationStatus.INTERVIEW]: {
    color: 'bg-amber-500',
    label: 'Interviewing'
  },
  [ApplicationStatus.OFFER]: {
    color: 'bg-purple-500',
    label: 'Offer'
  },
  [ApplicationStatus.ACCEPTED]: {
    color: 'bg-emerald-500',
    label: 'Accepted'
  },
  [ApplicationStatus.REJECTED]: {
    color: 'bg-rose-500',
    label: 'Rejected'
  }
};
const SOURCES = [
  'LinkedIn',
  'Indeed',
  'Glassdoor',
  'AngelList',
  'Company Website',
  'Referral',
  'Direct'];
const VALID_STATUSES = new Set<string>(['ALL', ...Object.values(ApplicationStatus)]);
const PAGE_SIZE = 10;

interface FloatingMenuProps {
  open: boolean;
  anchor: HTMLElement | null;
  width: number;
  estimatedHeight: number;
  align?: 'left' | 'right';
  children: React.ReactNode;
}

function getFloatingPosition(
  anchor: HTMLElement,
  width: number,
  estimatedHeight: number,
  align: 'left' | 'right'
) {
  const rect = anchor.getBoundingClientRect();
  const margin = 8;
  let left = align === 'right' ? rect.right - width : rect.left;
  left = Math.max(margin, Math.min(left, window.innerWidth - width - margin));

  let top = rect.bottom + 4;
  if (top + estimatedHeight > window.innerHeight - margin) {
    top = Math.max(margin, rect.top - estimatedHeight - 4);
  }

  return { top, left };
}

function FloatingMenu({
  open,
  anchor,
  width,
  estimatedHeight,
  align = 'left',
  children
}: FloatingMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const position = useMemo(() => {
    if (!open || !anchor || typeof window === 'undefined') return null;
    return getFloatingPosition(anchor, width, estimatedHeight, align);
  }, [open, anchor, width, estimatedHeight, align]);

  useEffect(() => {
    if (!open || !anchor) return;

    const updatePosition = () => {
      const next = getFloatingPosition(anchor, width, estimatedHeight, align);
      if (menuRef.current) {
        menuRef.current.style.top = `${next.top}px`;
        menuRef.current.style.left = `${next.left}px`;
      }
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, anchor, width, estimatedHeight, align]);

  if (!open || !anchor || !position || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={menuRef}
      className="floating-menu fixed z-[300]"
      style={{ top: position.top, left: position.left, width }}
    >
      {children}
    </div>,
    document.body
  );
}

function ApplicationsPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const statusParam = searchParams.get('status');
  const activeTab = statusParam && VALID_STATUSES.has(statusParam) ? statusParam : 'ALL';
  const pageParam = searchParams.get('page');
  const parsedPage = pageParam ? Number.parseInt(pageParam, 10) : 1;
  const requestedPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const setActiveTab = (nextStatus: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (nextStatus === 'ALL') {
      params.delete('status');
    } else {
      params.set('status', nextStatus);
    }
    params.delete('page');
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };
  const { isDark } = useTheme();
  const toast = useToast();
  const selectStyle = { backgroundColor: isDark ? '#1e293b' : '#f1f5f9', color: isDark ? '#f8fafc' : '#0f172a' };
  const { data: applicationsData, setData: setApplications, loading: applicationsLoading } = useAsyncData(
    () => listApplications(),
    []
  );
  const { data: companiesData, setData: setCompanies } = useAsyncData(
    () => listCompanies(),
    []
  );
  const { data: cvsData } = useAsyncData(() => listCVs(), []);
  const applications = applicationsData ?? [];
  const companies = companiesData ?? [];
  const cvs = cvsData ?? [];
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  // Dropdown states
  const [openStatusDropdownId, setOpenStatusDropdownId] = useState<
    string | null>(
    null);
  const [openActionDropdownId, setOpenActionDropdownId] = useState<
    string | null>(
    null);
  const [statusMenuAnchor, setStatusMenuAnchor] = useState<HTMLElement | null>(null);
  const [actionMenuAnchor, setActionMenuAnchor] = useState<HTMLElement | null>(null);
  const [isCompanyDropdownOpen, setIsCompanyDropdownOpen] = useState(false);
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
  const [isCvDropdownOpen, setIsCvDropdownOpen] = useState(false);
  const companyDropdownRef = useRef<HTMLDivElement>(null);
  const statusDropdownRef = useRef<HTMLDivElement>(null);
  const cvDropdownRef = useRef<HTMLDivElement>(null);
  const listScrollRef = useRef<HTMLDivElement>(null);
  // Delete Modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [appToDelete, setAppToDelete] = useState<string | null>(null);
  // Edit/Create Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<Application | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [busyStatusId, setBusyStatusId] = useState<string | null>(null);
  const selection = useSelection();
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  // Form State
  const [formData, setFormData] = useState<Partial<Application>>({
    status: ApplicationStatus.APPLIED,
    company_id: ''
  });
  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const [newCompanyData, setNewCompanyData] = useState({
    name: '',
    location: '',
    website: ''
  });
  const filteredApplications = useMemo(() => {
    return applications.
      filter((app) => {
        const matchesSearch =
          app.position.toLowerCase().includes(searchQuery.toLowerCase()) ||
          app.company?.name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = activeTab === 'ALL' || app.status === activeTab;
        return matchesSearch && matchesStatus;
      }).
      sort(
        (a, b) =>
          new Date(b.applied_at).getTime() - new Date(a.applied_at).getTime()
      );
  }, [applications, searchQuery, activeTab]);

  const totalPages = Math.max(1, Math.ceil(filteredApplications.length / PAGE_SIZE));
  const currentPage = Math.min(requestedPage, totalPages);
  const pagedApplications = useMemo(
    () => filteredApplications.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filteredApplications, currentPage]
  );
  const pagedIds = useMemo(() => pagedApplications.map((app) => app.id), [pagedApplications]);

  const closeRowMenus = () => {
    setOpenStatusDropdownId(null);
    setOpenActionDropdownId(null);
    setStatusMenuAnchor(null);
    setActionMenuAnchor(null);
  };

  useEffect(() => {
    listScrollRef.current?.scrollTo({ top: 0 });
  }, [currentPage, viewMode]);

  const goToPage = (nextPage: number) => {
    const safePage = Math.min(Math.max(1, nextPage), totalPages);
    if (safePage === currentPage) return;
    const params = new URLSearchParams(searchParams.toString());
    if (safePage === 1) {
      params.delete('page');
    } else {
      params.set('page', String(safePage));
    }
    const query = params.toString();
    closeRowMenus();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (!searchParams.has('page')) return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete('page');
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  useEffect(() => {
    if (applicationsLoading || requestedPage <= totalPages) return;
    const params = new URLSearchParams(searchParams.toString());
    if (totalPages === 1) {
      params.delete('page');
    } else {
      params.set('page', String(totalPages));
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [applicationsLoading, requestedPage, totalPages, pathname, router, searchParams]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.dropdown-container') && !target.closest('.floating-menu')) {
        setOpenStatusDropdownId(null);
        setOpenActionDropdownId(null);
        setStatusMenuAnchor(null);
        setActionMenuAnchor(null);
      }
      if (companyDropdownRef.current && !companyDropdownRef.current.contains(e.target as Node)) {
        setIsCompanyDropdownOpen(false);
      }
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(e.target as Node)) {
        setIsStatusDropdownOpen(false);
      }
      if (cvDropdownRef.current && !cvDropdownRef.current.contains(e.target as Node)) {
        setIsCvDropdownOpen(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);
  const handleAdd = () => {
    setEditingApp(null);
    setFormData({
      status: ApplicationStatus.APPLIED,
      company_id: ''
    });
    setCustomFields([]);
    setNewCompanyData({
      name: '',
      location: '',
      website: ''
    });
    setIsCompanyDropdownOpen(false);
    setIsStatusDropdownOpen(false);
    setIsCvDropdownOpen(false);
    setIsModalOpen(true);
  };
  const handleEdit = (app: Application) => {
    closeRowMenus();
    setEditingApp(app);
    setFormData({
      position: app.position,
      company_id: app.company_id,
      status: app.status,
      source: app.source,
      salary_range: app.salary_range,
      cv_id: app.cv_id,
      notes: app.notes
    });
    setCustomFields(app.custom_fields || []);
    setNewCompanyData({
      name: '',
      location: '',
      website: ''
    });
    setIsCompanyDropdownOpen(false);
    setIsStatusDropdownOpen(false);
    setIsCvDropdownOpen(false);
    setIsModalOpen(true);
  };
  const confirmDelete = (id: string) => {
    closeRowMenus();
    setAppToDelete(id);
    setDeleteModalOpen(true);
  };
  const handleDelete = async () => {
    if (!appToDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteApplication(appToDelete);
      setApplications((prev) => (prev ?? []).filter((app) => app.id !== appToDelete));
      setDeleteModalOpen(false);
      setAppToDelete(null);
      toast.success('Application deleted.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the application');
    } finally {
      setIsDeleting(false);
    }
  };
  const handleStatusChange = async (id: string, newStatus: ApplicationStatus) => {
    if (busyStatusId === id) return;
    closeRowMenus();
    setBusyStatusId(id);
    try {
      const updated = await updateApplication(id, { status: newStatus });
      setApplications((prev) => (prev ?? []).map((app) => (app.id === id ? updated : app)));
      toast.success(`Status changed to ${newStatus}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update the status');
    } finally {
      setBusyStatusId(null);
    }
  };
  const handleBulkStatusChange = async (newStatus: ApplicationStatus) => {
    if (bulkBusy || selection.count === 0) return;
    setBulkBusy(true);
    const ids = selection.selectedList;
    try {
      await bulkUpdate('applications', ids, { status: newStatus });
      setApplications((prev) =>
        (prev ?? []).map((app) => (ids.includes(app.id) ? { ...app, status: newStatus } : app))
      );
      selection.clear();
      toast.success(`Updated ${ids.length} application(s) to ${STATUS_CONFIG[newStatus].label}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update the selected applications');
    } finally {
      setBulkBusy(false);
    }
  };
  const handleBulkDelete = async () => {
    if (bulkBusy) return;
    setBulkBusy(true);
    const ids = selection.selectedList;
    try {
      await bulkDelete('applications', ids);
      setApplications((prev) => (prev ?? []).filter((app) => !ids.includes(app.id)));
      selection.clear();
      setBulkDeleteOpen(false);
      toast.success(`Deleted ${ids.length} application(s).`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the selected applications');
    } finally {
      setBulkBusy(false);
    }
  };
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!formData.position?.trim()) {
      toast.error('Please enter a position title.');
      return;
    }
    setIsSubmitting(true);
    let finalCompanyId: string | null = formData.company_id || null;
    try {
      if (finalCompanyId === 'new') {
        if (!newCompanyData.name.trim()) {
          throw new Error('Please enter the new company name.');
        }
        const finalCompany = await createCompany({
          name: newCompanyData.name.trim(),
          location: newCompanyData.location || null,
          website: newCompanyData.website || null
        });
        setCompanies((prev) => [...(prev ?? []), finalCompany]);
        finalCompanyId = finalCompany.id;
      } else if (finalCompanyId === 'unknown') {
        const existing = companies.find((company) => company.name === 'Unknown Company');
        const unknownCompany = existing ?? (await createCompany({ name: 'Unknown Company' }));
        if (!existing) {
          setCompanies((prev) => [...(prev ?? []), unknownCompany]);
        }
        finalCompanyId = unknownCompany.id;
      }

      const payload = {
        company_id: finalCompanyId,
        position: formData.position.trim(),
        status: (formData.status ?? ApplicationStatus.APPLIED) as ApplicationStatus,
        source: formData.source?.trim() || null,
        salary_range: formData.salary_range?.trim() || null,
        cv_id: formData.cv_id?.trim() || null,
        notes: formData.notes?.trim() || null
      };

      if (editingApp) {
        const updated = await updateApplication(editingApp.id, payload);
        const savedFields = await saveCustomFields('application', editingApp.id, customFields);
        setApplications((prev) =>
          (prev ?? []).map((app) =>
            app.id === editingApp.id ? { ...updated, custom_fields: savedFields } : app
          )
        );
      } else {
        const created = await createApplication(payload);
        const savedFields =
          customFields.length > 0
            ? await saveCustomFields('application', created.id, customFields)
            : [];
        setApplications((prev) => [{ ...created, custom_fields: savedFields }, ...(prev ?? [])]);
      }
      setIsModalOpen(false);
      toast.success(editingApp ? 'Application updated.' : 'Application created.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save the application');
    } finally {
      setIsSubmitting(false);
    }
  };
  const addCustomField = () => {
    setCustomFields([
      ...customFields,
      {
        id: generateId(),
        key: '',
        value: ''
      }]
    );
  };
  const updateCustomField = (id: string, key: string, value: string) => {
    setCustomFields(
      customFields.map((cf) =>
        cf.id === id ?
          {
            ...cf,
            key,
            value
          } :
          cf
      )
    );
  };
  const removeCustomField = (id: string) => {
    setCustomFields(customFields.filter((cf) => cf.id !== id));
  };
  const tabs = [
    {
      id: 'ALL',
      label: 'All'
    },
    {
      id: ApplicationStatus.APPLIED,
      label: 'Applied'
    },
    {
      id: ApplicationStatus.INTERVIEW,
      label: 'Interviewing'
    },
    {
      id: ApplicationStatus.OFFER,
      label: 'Offers'
    },
    {
      id: ApplicationStatus.ACCEPTED,
      label: 'Accepted'
    },
    {
      id: ApplicationStatus.REJECTED,
      label: 'Rejected'
    }];

  // Calculate pipeline stats
  const totalApps = applications.length || 1; // prevent div by 0
  const pipelineStats = [
    {
      status: ApplicationStatus.APPLIED,
      color: 'bg-blue-500'
    },
    {
      status: ApplicationStatus.INTERVIEW,
      color: 'bg-amber-500'
    },
    {
      status: ApplicationStatus.OFFER,
      color: 'bg-purple-500'
    },
    {
      status: ApplicationStatus.ACCEPTED,
      color: 'bg-emerald-500'
    },
    {
      status: ApplicationStatus.REJECTED,
      color: 'bg-rose-500'
    }].
    map((stat) => ({
      ...stat,
      count: applications.filter((a) => a.status === stat.status).length,
      percentage:
        applications.filter((a) => a.status === stat.status).length /
        totalApps *
        100
    }));
  return (
    <DashboardLayout
      fillHeight
      title="Applications"
      subtitle="Track and manage your job applications">
      <div className="flex min-h-0 flex-1 flex-col gap-5">
        <div className="shrink-0 space-y-5">
      {/* Status Progress Overview */}
      <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">
          Pipeline Overview
        </h3>
        <div className="flex h-3 w-full rounded-full overflow-hidden bg-muted mb-4">
          {pipelineStats.map((stat) =>
            stat.count > 0 &&
            <div
              key={stat.status}
              className={stat.color}
              style={{ width: `${stat.percentage}%` }}
              title={`${STATUS_CONFIG[stat.status].label}: ${stat.count}`}
            />
          )}
        </div>
        <div className="flex flex-wrap gap-5">
          {pipelineStats.map((stat) =>
            <div key={stat.status} className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${stat.color}`} />
              <span className="text-sm text-muted-foreground">{STATUS_CONFIG[stat.status].label}</span>
              <span className="text-sm font-semibold text-foreground">{stat.count}</span>
            </div>
          )}
        </div>
      </div>

      {/* Top Bar */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex items-center gap-2">
            <Checkbox
              size="sm"
              checked={selection.allSelected(pagedIds)}
              indeterminate={selection.someSelected(pagedIds)}
              onChange={() => selection.toggleAll(pagedIds)}
              label="Select all applications on this page"
            />
            <h2 className="text-base font-bold text-foreground">All Applications</h2>
            <span className="bg-muted text-muted-foreground text-xs font-semibold px-2.5 py-0.5 rounded-full">
              {applications.length}
            </span>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search position or company..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-input text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                style={selectStyle}
              />
            </div>

            <div className="flex items-center rounded-lg h-9 p-1 shadow-sm shrink-0" style={{ backgroundColor: isDark ? '#0f172a' : '#ffffff', border: '1px solid ' + (isDark ? '#334155' : '#e2e8f0') }}>
              <button
                onClick={() => { setViewMode('table'); closeRowMenus(); }}
                className={`w-7 h-7 rounded-md flex items-center justify-center transition-all ${viewMode === 'table' ? 'bg-muted text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}>
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => { setViewMode('grid'); closeRowMenus(); }}
                className={`w-7 h-7 rounded-md flex items-center justify-center transition-all ${viewMode === 'grid' ? 'bg-muted text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}>
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-2 w-full sm:w-auto">
              <Button
                variant="outline"
                onClick={handleAdd}
                icon={<Zap className="w-4 h-4" />}
                className="shrink-0 border-primary/40 text-primary hover:bg-primary/10">
                Quick Add
              </Button>
              <Button
                onClick={() => router.push('/applications/new')}
                icon={<Plus className="w-4 h-4" />}
                className="shrink-0">
                New Application
              </Button>
            </div>
          </div>
        </div>

        {/* Horizontal Tabs */}
        <div className="flex overflow-x-auto hide-scrollbar border-b border-border">
          {tabs.map((tab) => {
            const count = tab.id === 'ALL' ? applications.length : applications.filter((a) => a.status === tab.id).length;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${isActive ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'}`}>
                {tab.label}
                <span className={`text-xs px-2 py-0.5 rounded-full ${isActive ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
      {/* Data Table */}
      {applicationsLoading ? (
        viewMode === 'table' ? (
          <TableSkeleton rows={6} columns={6} />
        ) : (
          <CardsSkeleton count={6} />
        )
      ) : filteredApplications.length > 0 ? (
        viewMode === 'table' ? (
          <div className="bg-card border border-border rounded-xl shadow-sm flex min-h-0 flex-1 flex-col overflow-hidden">
            <div ref={listScrollRef} className="min-h-0 flex-1 overflow-auto">
              <table className="w-full min-w-[720px] text-sm text-left">
                <thead className="sticky top-0 z-20 text-xs text-muted-foreground uppercase bg-muted border-b border-border shadow-sm">
                  <tr>
                    <th className="px-5 py-3 w-10">
                      <Checkbox
                        size="sm"
                        checked={selection.allSelected(pagedIds)}
                        indeterminate={selection.someSelected(pagedIds)}
                        onChange={() => selection.toggleAll(pagedIds)}
                        label="Select all applications on this page"
                      />
                    </th>
                    <th className="px-5 py-3 font-bold">Company & Position</th>
                    <th className="px-5 py-3 font-bold w-40">Status</th>
                    <th className="px-5 py-3 font-bold hidden md:table-cell">Source</th>
                    <th className="px-5 py-3 font-bold hidden lg:table-cell">Salary</th>
                    <th className="px-5 py-3 font-bold">Applied</th>
                    <th className="px-5 py-3 font-bold text-right w-20"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <AnimatePresence initial={false}>
                    {pagedApplications.map((app) =>
                      <motion.tr
                        key={app.id}
                        initial={{
                          opacity: 0
                        }}
                        animate={{
                          opacity: 1
                        }}
                        exit={{
                          opacity: 0
                        }}
                        className={`hover:bg-muted/50 transition-colors group ${openStatusDropdownId === app.id || openActionDropdownId === app.id ? 'relative z-[90]' : 'relative z-0'}`}>

                        <td className="px-5 py-4 w-10">
                          <Checkbox
                            size="sm"
                            checked={selection.isSelected(app.id)}
                            onChange={() => selection.toggle(app.id)}
                            label={`Select ${app.position}`}
                          />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                              {app.company?.name === 'Unknown Company' ? '?' : app.company ? getInitials(app.company.name) : <Building2 className="w-4 h-4" />}
                            </div>
                            <div className="min-w-0">
                              <div
                                className="font-semibold text-foreground truncate cursor-pointer hover:text-primary transition-colors"
                                onClick={() => router.push(`/applications/${app.id}`)}>
                                {app.position}
                              </div>
                              <div className="text-sm text-muted-foreground truncate mt-0.5">
                                {app.company?.name || 'Unknown'}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4 relative dropdown-container">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const willOpen = openStatusDropdownId !== app.id;
                              setOpenStatusDropdownId(willOpen ? app.id : null);
                              setStatusMenuAnchor(willOpen ? e.currentTarget : null);
                              setOpenActionDropdownId(null);
                              setActionMenuAnchor(null);
                            }}
                            className="flex items-center gap-2 px-2 py-1 rounded-md hover:bg-primary/10 transition-colors w-full text-left focus:outline-none focus:ring-1 focus:ring-primary/50">

                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_CONFIG[app.status].color}`} />

                            <span className="font-medium text-foreground flex-1 truncate text-xs">
                              {STATUS_CONFIG[app.status].label}
                            </span>
                            <ChevronDown className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                          </button>

                          <FloatingMenu
                            open={openStatusDropdownId === app.id}
                            anchor={statusMenuAnchor}
                            width={192}
                            estimatedHeight={190}
                          >
                            <motion.div
                              initial={{ opacity: 0, y: -5 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.15 }}
                              className="w-full bg-card border border-border rounded-lg shadow-lg py-1"
                              onClick={(e) => e.stopPropagation()}>

                              {Object.entries(STATUS_CONFIG).map(
                                ([status, config]) =>
                                  <button
                                    key={status}
                                    disabled={busyStatusId === app.id}
                                    onClick={() =>
                                      handleStatusChange(
                                        app.id,
                                        status as ApplicationStatus
                                      )
                                    }
                                    className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-foreground hover:bg-primary/10 transition-colors disabled:opacity-50">

                                    <span
                                      className={`w-2 h-2 rounded-full ${config.color}`} />

                                    {config.label}
                                    {app.status === status &&
                                      <span className="ml-auto text-xs text-muted-foreground">
                                        ✓
                                      </span>
                                    }
                                  </button>

                              )}
                            </motion.div>
                          </FloatingMenu>
                        </td>

                        <td className="px-5 py-4 hidden md:table-cell text-sm text-muted-foreground">
                          {app.source ? (
                            toExternalUrl(app.source) ? (
                              <a
                                href={toExternalUrl(app.source)!}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Open source link in a new tab"
                                className="flex items-center gap-1.5 truncate hover:text-primary hover:underline transition-colors"
                              >
                                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                {app.source}
                              </a>
                            ) : (
                              <div className="flex items-center gap-1.5 truncate">
                                <ExternalLink className="w-3.5 h-3.5" />
                                {app.source}
                              </div>
                            )
                          ) : '-'
                          }
                        </td>

                        <td className="px-5 py-4 hidden lg:table-cell text-sm text-muted-foreground truncate">
                          {app.salary_range || '-'}
                        </td>

                        <td className="px-5 py-4 text-sm text-muted-foreground whitespace-nowrap">
                          {formatRelativeDate(app.applied_at)}
                        </td>

                        <td className="px-5 py-4 text-right relative dropdown-container">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => router.push(`/applications/${app.id}`)}
                              className="p-2 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                              title="View Details">
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                const willOpen = openActionDropdownId !== app.id;
                                setOpenActionDropdownId(willOpen ? app.id : null);
                                setActionMenuAnchor(willOpen ? e.currentTarget : null);
                                setOpenStatusDropdownId(null);
                                setStatusMenuAnchor(null);
                              }}
                              className="p-2 rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-foreground transition-colors">
                              <MoreVertical className="w-4 h-4" />
                            </button>
                          </div>

                          <FloatingMenu
                            open={openActionDropdownId === app.id}
                            anchor={actionMenuAnchor}
                            width={144}
                            estimatedHeight={80}
                            align="right"
                          >
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ duration: 0.1 }}
                              className="w-full bg-card border border-border rounded-md shadow-lg py-1"
                              onClick={(e) => e.stopPropagation()}>

                              <button
                                onClick={() => {
                                  handleEdit(app);
                                  setOpenActionDropdownId(null);
                                  setActionMenuAnchor(null);
                                }}
                                className="w-full text-left px-3 py-1.5 text-sm text-foreground hover:bg-primary/10 flex items-center gap-2">

                                <Pencil className="w-3.5 h-3.5" /> Edit
                              </button>
                              <button
                                onClick={() => confirmDelete(app.id)}
                                className="w-full text-left px-3 py-1.5 text-sm text-destructive hover:bg-destructive/15 flex items-center gap-2">

                                <Trash2 className="w-3.5 h-3.5" /> Delete
                              </button>
                            </motion.div>
                          </FloatingMenu>
                        </td>
                      </motion.tr>
                    )}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              totalItems={filteredApplications.length}
              pageSize={PAGE_SIZE}
              onPageChange={goToPage}
            />
          </div>
        ) : (

          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <div ref={listScrollRef} className="min-h-0 flex-1 overflow-y-auto p-4">
            <div className="max-w-4xl mx-auto">
            <div className="space-y-4 relative before:absolute before:inset-0 before:ml-4 md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
              <AnimatePresence>
                {pagedApplications.map((app, index) =>
                  <motion.div
                    key={app.id}
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.3, delay: index * 0.1 }}
                    className={`relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group ${openStatusDropdownId === app.id || openActionDropdownId === app.id ? 'z-[90]' : 'z-0'}`}>

                    {/* Center Node */}
                    <div className="flex items-center justify-center w-10 h-10 rounded-full border-[3px] border-background bg-primary/10 text-primary font-bold shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm z-10 hover:bg-primary/20 hover:scale-105 transition-all text-[11px]">
                      {app.company?.name === 'Unknown Company' ? '?' : app.company ? getInitials(app.company.name) : <Building2 className="w-4 h-4" />}
                    </div>

                    {/* Card Content */}
                    <div className="w-[calc(100%-3rem)] md:w-[calc(50%-2.5rem)] bg-card border border-border rounded-xl p-2.5 shadow-sm hover:shadow-md transition-all flex flex-col relative">
                      {/* Tiny arrow pointing to center (only visible on desktop) */}
                      <div className="hidden md:block absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-card border-border rotate-45 z-0 group-odd:-left-[6.5px] group-odd:border-b group-odd:border-l group-even:-right-[6.5px] group-even:border-t group-even:border-r"></div>

                      <div className="relative z-10">
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center gap-2">
                            <Checkbox
                              size="sm"
                              checked={selection.isSelected(app.id)}
                              onChange={() => selection.toggle(app.id)}
                              label={`Select ${app.position}`}
                            />
                            <div className="bg-muted/50 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md text-muted-foreground border border-border flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5" />
                              {formatRelativeDate(app.applied_at)}
                            </div>
                          </div>

                          <div className="flex items-center gap-0.5 dropdown-container">
                            <button onClick={() => router.push(`/applications/${app.id}`)} className="p-1 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded transition-colors" title="View Details">
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <div className="relative">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const willOpen = openActionDropdownId !== app.id;
                                  setOpenActionDropdownId(willOpen ? app.id : null);
                                  setActionMenuAnchor(willOpen ? e.currentTarget : null);
                                  setOpenStatusDropdownId(null);
                                  setStatusMenuAnchor(null);
                                }}
                                className="p-1 rounded-md text-muted-foreground hover:bg-primary/10 hover:text-foreground transition-colors focus:outline-none">
                                <MoreVertical className="w-3.5 h-3.5" />
                              </button>
                              <FloatingMenu
                                open={openActionDropdownId === app.id}
                                anchor={actionMenuAnchor}
                                width={144}
                                estimatedHeight={80}
                                align="right"
                              >
                                <motion.div
                                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.1 }}
                                  className="w-full bg-card border border-border rounded-md shadow-lg py-1"
                                  onClick={(e) => e.stopPropagation()}>
                                  <button onClick={() => { handleEdit(app); setOpenActionDropdownId(null); setActionMenuAnchor(null); }} className="w-full text-left px-3 py-1.5 text-sm text-foreground hover:bg-primary/10 flex items-center gap-2">
                                    <Pencil className="w-3.5 h-3.5" /> Edit
                                  </button>
                                  <button onClick={() => confirmDelete(app.id)} className="w-full text-left px-3 py-1.5 text-sm text-destructive hover:bg-destructive/15 flex items-center gap-2">
                                    <Trash2 className="w-3.5 h-3.5" /> Delete
                                  </button>
                                </motion.div>
                              </FloatingMenu>
                            </div>
                          </div>
                        </div>

                        <div className="flex-1 mb-2">
                          <h3 className="font-bold text-foreground text-sm mb-0.5 truncate cursor-pointer hover:text-primary transition-colors" onClick={() => router.push(`/applications/${app.id}`)}>
                            {app.position}
                          </h3>
                          <p className="text-[11px] font-medium text-muted-foreground mb-2 flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5" />
                            {app.company?.name || 'Unknown Company'}
                          </p>

                          <div className="relative dropdown-container">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                const willOpen = openStatusDropdownId !== app.id;
                                setOpenStatusDropdownId(willOpen ? app.id : null);
                                setStatusMenuAnchor(willOpen ? e.currentTarget : null);
                                setOpenActionDropdownId(null);
                                setActionMenuAnchor(null);
                              }}
                              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border bg-background hover:bg-primary/10 transition-all w-full text-left focus:outline-none focus:ring-1 focus:ring-primary/50 ${openStatusDropdownId === app.id ? 'border-primary/50 shadow-sm' : 'border-border'}`}>
                              <span className={`w-2 h-2 rounded-full shrink-0 ${STATUS_CONFIG[app.status].color} ring-2 ring-background`} />
                              <span className="font-medium text-foreground text-xs flex-1 truncate">
                                {STATUS_CONFIG[app.status].label}
                              </span>
                              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                            </button>
                            <FloatingMenu
                              open={openStatusDropdownId === app.id}
                              anchor={statusMenuAnchor}
                              width={200}
                              estimatedHeight={210}
                            >
                              <motion.div
                                initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.15 }}
                                className="w-full bg-card border border-border rounded-lg shadow-xl py-1"
                                onClick={(e) => e.stopPropagation()}>
                                {Object.entries(STATUS_CONFIG).map(([status, config]) =>
                                  <button
                                    key={status}
                                    disabled={busyStatusId === app.id}
                                    onClick={() => handleStatusChange(app.id, status as ApplicationStatus)}
                                    className="w-full flex items-center gap-3 px-3 py-2 text-sm text-foreground hover:bg-primary/10 transition-colors disabled:opacity-50">
                                    <span className={`w-2 h-2 rounded-full ${config.color}`} />
                                    <span className="font-medium">{config.label}</span>
                                    {app.status === status && <span className="ml-auto text-xs text-primary font-bold">✓</span>}
                                  </button>
                                )}
                              </motion.div>
                            </FloatingMenu>
                          </div>
                        </div>

                        {app.salary_range && (
                          <div className="pt-4 border-t border-border mt-auto">
                            <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/50 px-2.5 py-1 rounded-md border border-border">
                              <span className="font-medium text-foreground">{app.salary_range}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            </div>
            </div>
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              totalItems={filteredApplications.length}
              pageSize={PAGE_SIZE}
              onPageChange={goToPage}
            />
          </div>
        )
      ) : (

        <EmptyState
          icon={Briefcase}
          title="No applications found"
          description={
            searchQuery || activeTab !== 'ALL' ?
              "Try adjusting your search or filters to find what you're looking for." :
              "You haven't added any job applications yet. Start tracking your job search!"
          }
          action={
            !searchQuery && activeTab === 'ALL' ?
              {
                label: 'Add Application',
                onClick: handleAdd
              } :
              undefined
          }
          className="h-full bg-card border border-border rounded-xl" />
      )}
      </div>
      </div>

      {/* Enhanced Create/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingApp ? 'Fast Edit Application' : 'Fast Add Application'}
        description={
          editingApp ?
            'Quickly update basic application details.' :
            'Quickly add a basic job application to track. For full details, use the New Application page.'
        }
        size="lg">

        <form onSubmit={handleFormSubmit} className="space-y-6 py-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Position Title"
              value={formData.position || ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  position: e.target.value
                })
              }
              required />


            <div className="space-y-1.5" ref={companyDropdownRef}>
              <label className="block text-sm font-medium leading-5 text-foreground">
                Company
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setIsCompanyDropdownOpen(!isCompanyDropdownOpen);
                    setIsStatusDropdownOpen(false);
                    setIsCvDropdownOpen(false);
                  }}
                  className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 hover:border-primary/40 transition-all"
                  style={selectStyle}
                >
                  <span className={!formData.company_id ? 'text-muted-foreground' : ''}>
                    {formData.company_id === 'new'
                      ? '+ Add New Company'
                      : formData.company_id === 'unknown'
                      ? 'Unknown Company'
                      : companies.find(c => c.id === formData.company_id)?.name || 'Select a company'}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isCompanyDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {isCompanyDropdownOpen && (
                  <div
                    className="absolute z-[100] w-full mt-1 rounded-lg border border-border shadow-xl max-h-60 overflow-y-auto"
                    style={{ backgroundColor: isDark ? '#1e293b' : '#ffffff', boxShadow: isDark ? '0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.4)' : '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)' }}
                  >
                    <div className="px-2 py-1.5">
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Existing Companies</span>
                    </div>
                    {companies.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setFormData({ ...formData, company_id: c.id });
                          setIsCompanyDropdownOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors flex items-center gap-2"
                        style={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                      >
                        <div className="w-6 h-6 rounded bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold shrink-0">
                          {c.name.charAt(0)}
                        </div>
                        {c.name}
                        {formData.company_id === c.id && <span className="ml-auto text-xs text-primary">✓</span>}
                      </button>
                    ))}
                    <div className="border-t border-border my-1" />
                    <div className="px-2 py-1.5">
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Other Options</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFormData({ ...formData, company_id: 'unknown' });
                        setIsCompanyDropdownOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors"
                      style={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                    >
                      Unknown Company
                      {formData.company_id === 'unknown' && <span className="ml-auto text-xs text-primary">✓</span>}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFormData({ ...formData, company_id: 'new' });
                        setIsCompanyDropdownOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors text-primary font-medium"
                    >
                      + Add New Company
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Inline New Company Fields */}
          <AnimatePresence>
            {formData.company_id === 'new' &&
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
                className="bg-muted/30 p-4 rounded-lg border border-border space-y-4 overflow-hidden">

                <h4 className="text-sm font-medium text-foreground">
                  New Company Details
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input
                    placeholder="Company Name"
                    value={newCompanyData.name}
                    onChange={(e) =>
                      setNewCompanyData({
                        ...newCompanyData,
                        name: e.target.value
                      })
                    }
                    required />

                  <Input
                    placeholder="Location (Optional)"
                    value={newCompanyData.location}
                    onChange={(e) =>
                      setNewCompanyData({
                        ...newCompanyData,
                        location: e.target.value
                      })
                    } />

                  <Input
                    placeholder="Website (Optional)"
                    value={newCompanyData.website}
                    onChange={(e) =>
                      setNewCompanyData({
                        ...newCompanyData,
                        website: e.target.value
                      })
                    } />

                </div>
              </motion.div>
            }
          </AnimatePresence>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5" ref={statusDropdownRef}>
              <label className="block text-sm font-medium leading-5 text-foreground">
                Status
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setIsStatusDropdownOpen(!isStatusDropdownOpen);
                    setIsCompanyDropdownOpen(false);
                    setIsCvDropdownOpen(false);
                  }}
                  className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 hover:border-primary/40 transition-all"
                  style={selectStyle}
                >
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${STATUS_CONFIG[formData.status as ApplicationStatus]?.color || 'bg-muted'}`} />
                    <span>{STATUS_CONFIG[formData.status as ApplicationStatus]?.label || 'Select status'}</span>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isStatusDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {isStatusDropdownOpen && (
                  <div
                    className="absolute z-[100] w-full mt-1 rounded-lg border border-border shadow-xl py-1"
                    style={{ backgroundColor: isDark ? '#1e293b' : '#ffffff', boxShadow: isDark ? '0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.4)' : '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)' }}
                  >
                    {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setFormData({ ...formData, status: key as ApplicationStatus });
                          setIsStatusDropdownOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors flex items-center gap-2"
                        style={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                      >
                        <span className={`w-2 h-2 rounded-full shrink-0 ${config.color}`} />
                        {config.label}
                        {formData.status === key && <span className="ml-auto text-xs text-primary">✓</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium leading-5 text-foreground">
                Source
              </label>
              <input
                list="sources"
                className="w-full h-10 px-3 rounded-lg border border-input text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 hover:border-primary/40 transition-all"
                style={selectStyle}
                placeholder="e.g. LinkedIn"
                value={formData.source || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    source: e.target.value
                  })
                } />

              <datalist id="sources">
                {SOURCES.map((s) =>
                  <option key={s} value={s} />
                )}
              </datalist>
            </div>

            <Input
              label="Salary Range"
              placeholder="e.g. $120k - $150k"
              value={formData.salary_range || ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  salary_range: e.target.value
                })
              } />

          </div>

          <div className="space-y-1.5" ref={cvDropdownRef}>
            <label className="block text-sm font-medium leading-5 text-foreground">
              CV Used (Optional)
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setIsCvDropdownOpen(!isCvDropdownOpen);
                  setIsCompanyDropdownOpen(false);
                  setIsStatusDropdownOpen(false);
                }}
                className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 hover:border-primary/40 transition-all"
                style={selectStyle}
              >
                <span className={!formData.cv_id ? 'text-muted-foreground' : ''}>
                  {formData.cv_id
                    ? cvs.find(cv => cv.id === formData.cv_id)?.name || 'Selected CV'
                    : 'None selected'}
                </span>
                <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isCvDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {isCvDropdownOpen && (
                <div
                  className="absolute z-[100] w-full mt-1 rounded-lg border border-border shadow-xl py-1 max-h-60 overflow-y-auto"
                  style={{ backgroundColor: isDark ? '#1e293b' : '#ffffff', boxShadow: isDark ? '0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.4)' : '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)' }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setFormData({ ...formData, cv_id: '' });
                      setIsCvDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors text-muted-foreground"
                    style={{ color: isDark ? '#94a3b8' : '#64748b' }}
                  >
                    None selected
                    {!formData.cv_id && <span className="ml-auto text-xs text-primary">✓</span>}
                  </button>
                  <div className="border-t border-border my-1" />
                  {cvs.map((cv) => (
                    <button
                      key={cv.id}
                      type="button"
                      onClick={() => {
                        setFormData({ ...formData, cv_id: cv.id });
                        setIsCvDropdownOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors flex items-center gap-2"
                      style={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                    >
                      <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                      {cv.name}
                      {formData.cv_id === cv.id && <span className="ml-auto text-xs text-primary">✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <Textarea
            label="Notes"
            placeholder="Any initial thoughts or details..."
            value={formData.notes || ''}
            onChange={(e) =>
              setFormData({
                ...formData,
                notes: e.target.value
              })
            }
            rows={3} />


          {/* Dynamic Custom Fields */}
          <div className="pt-4 border-t border-border">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-medium text-foreground">
                Custom Fields
              </h4>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addCustomField}
                icon={<Plus className="w-3.5 h-3.5" />}>

                Add Field
              </Button>
            </div>

            <div className="space-y-3">
              {customFields.map((field) =>
                <div key={field.id} className="flex items-center gap-3">
                  <input
                    type="text"
                    placeholder="Field name (e.g. Referral)"
                    value={field.key}
                    onChange={(e) =>
                      updateCustomField(field.id, e.target.value, field.value)
                    }
                    className="w-1/3 h-9 px-3 rounded-md border border-input text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    style={selectStyle} />

                  <input
                    type="text"
                    placeholder="Value"
                    value={field.value}
                    onChange={(e) =>
                      updateCustomField(field.id, field.key, e.target.value)
                    }
                    className="flex-1 h-9 px-3 rounded-md border border-input text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    style={selectStyle} />

                  <button
                    type="button"
                    onClick={() => removeCustomField(field.id)}
                    className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/15 rounded-md transition-colors">

                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
              {customFields.length === 0 &&
                <p className="text-sm text-muted-foreground italic">
                  No custom fields added yet.
                </p>
              }
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-border">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsModalOpen(false)}
              disabled={isSubmitting}>

              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting} disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : editingApp ? 'Save Changes' : 'Create Application'}
            </Button>
          </div>
        </form>
      </Modal>

      <DeleteConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDelete}
        loading={isDeleting}
        title="Delete Application"
        description="Are you sure you want to delete this application? This action cannot be undone and will remove all associated notes and custom fields." />

      <BulkActionBar count={selection.count} onClear={selection.clear}>
        <BulkMenu
          label="Status"
          icon={<Briefcase className="h-3.5 w-3.5" />}
          disabled={bulkBusy}
          items={Object.entries(STATUS_CONFIG).map(([value, config]) => ({
            label: config.label,
            value,
          }))}
          onSelect={(value) => handleBulkStatusChange(value as ApplicationStatus)}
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
        onConfirm={handleBulkDelete}
        loading={bulkBusy}
        title={`Delete ${selection.count} application(s)`}
        description="Are you sure you want to delete the selected applications? This cannot be undone." />

    </DashboardLayout>);

}

export default function ApplicationsPage() {
  return (
    <Suspense fallback={null}>
      <ApplicationsPageContent />
    </Suspense>
  );
}