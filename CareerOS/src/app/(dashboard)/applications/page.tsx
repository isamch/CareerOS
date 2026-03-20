"use client";
import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { EmptyState } from '@/components/ui/EmptyState';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import {
  Application,
  ApplicationStatus,
  Company,
  CustomField
} from '@/lib/types';
import {
  mockApplications,
  mockCompanies,
  mockCVs,
  currentUser
} from '@/lib/mockData';
import { generateId, formatRelativeDate, getInitials } from '@/lib/utils';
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
  Zap
} from
  'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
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

export default function ApplicationsPage() {
  const router = useRouter();
  const [applications, setApplications] =
    useState<Application[]>(mockApplications);
  const [companies, setCompanies] = useState<Company[]>(mockCompanies);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  // Dropdown states
  const [openStatusDropdownId, setOpenStatusDropdownId] = useState<
    string | null>(
      null);
  const [openActionDropdownId, setOpenActionDropdownId] = useState<
    string | null>(
      null);
  // Delete Modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [appToDelete, setAppToDelete] = useState<string | null>(null);
  // Edit/Create Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<Application | null>(null);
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
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.dropdown-container')) {
        setOpenStatusDropdownId(null);
        setOpenActionDropdownId(null);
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
    setIsModalOpen(true);
  };
  const handleEdit = (app: Application) => {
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
    setIsModalOpen(true);
  };
  const confirmDelete = (id: string) => {
    setAppToDelete(id);
    setDeleteModalOpen(true);
    setOpenActionDropdownId(null);
  };
  const handleDelete = () => {
    if (appToDelete) {
      setApplications((prev) => prev.filter((app) => app.id !== appToDelete));
      setDeleteModalOpen(false);
      setAppToDelete(null);
    }
  };
  const handleStatusChange = (id: string, newStatus: ApplicationStatus) => {
    setApplications((prev) =>
      prev.map((app) =>
        app.id === id ?
          {
            ...app,
            status: newStatus,
            updated_at: new Date().toISOString()
          } :
          app
      )
    );
    setOpenStatusDropdownId(null);
  };
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let finalCompanyId = formData.company_id;
    let finalCompany: Company | undefined;
    if (finalCompanyId === 'new') {
      const newComp: Company = {
        id: generateId(),
        user_id: currentUser.id,
        name: newCompanyData.name,
        location: newCompanyData.location,
        website: newCompanyData.website,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      setCompanies([...companies, newComp]);
      finalCompanyId = newComp.id;
      finalCompany = newComp;
    } else if (finalCompanyId === 'unknown') {
      finalCompany = {
        id: 'unknown',
        user_id: currentUser.id,
        name: 'Unknown Company',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    } else {
      finalCompany = companies.find((c) => c.id === finalCompanyId);
    }
    if (editingApp) {
      setApplications((prev) =>
        prev.map((app) => {
          if (app.id === editingApp.id) {
            return {
              ...app,
              ...formData,
              company_id: finalCompanyId!,
              company: finalCompany,
              custom_fields: customFields,
              updated_at: new Date().toISOString()
            } as Application;
          }
          return app;
        })
      );
    } else {
      const newApp: Application = {
        id: generateId(),
        user_id: currentUser.id,
        position: formData.position!,
        company_id: finalCompanyId!,
        status: formData.status as ApplicationStatus,
        source: formData.source,
        salary_range: formData.salary_range,
        cv_id: formData.cv_id,
        notes: formData.notes,
        custom_fields: customFields,
        comments: [],
        applied_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        company: finalCompany
      };
      setApplications(prev => [newApp, ...prev]);
    }
    setIsModalOpen(false);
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
      title="Applications"
      subtitle="Track and manage your job applications">

      {/* Status Progress Overview */}
      <div className="bg-card border border-border rounded-xl p-2.5 mb-2.5 shadow-sm">
        <h3 className="text-[11px] font-semibold text-foreground mb-1.5 font-mono uppercase tracking-tight">
          Pipeline Overview
        </h3>
        <div className="flex h-2 w-full rounded-full overflow-hidden bg-muted mb-2">
          {pipelineStats.map(
            (stat) =>
              stat.count > 0 &&
              <div
                key={stat.status}
                className={stat.color}
                style={{
                  width: `${stat.percentage}%`
                }}
                title={`${STATUS_CONFIG[stat.status].label}: ${stat.count}`} />


          )}
        </div>
        <div className="flex flex-wrap gap-3 text-[10px]">
          {pipelineStats.map((stat) =>
            <div key={stat.status} className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${stat.color}`} />
              <span className="text-muted-foreground">
                {STATUS_CONFIG[stat.status].label}
              </span>
              <span className="font-medium text-foreground">{stat.count}</span>
            </div>
          )}
        </div>
      </div>

      {/* Top Bar */}
      <div className="flex flex-col gap-2.5 mb-2.5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div className="flex items-center gap-1.5">
            <h2 className="text-sm font-bold text-foreground">
              All Applications
            </h2>
            <span className="bg-muted text-muted-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider">
              {applications.length}
            </span>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative w-full sm:w-56">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search position or company..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-7.5 pl-8 pr-3 rounded-md border border-input bg-background text-[11px] focus:outline-none focus:ring-1 focus:ring-primary transition-all" />

            </div>

            <div className="flex items-center bg-background border border-input rounded-md h-7.5 p-1 shadow-sm shrink-0">
              <button
                onClick={() => setViewMode('table')}
                className={`w-6 h-6 rounded flex items-center justify-center transition-all ${viewMode === 'table' ? 'bg-muted text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}>
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`w-6 h-6 rounded flex items-center justify-center transition-all ${viewMode === 'grid' ? 'bg-muted text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}>
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex gap-2 w-full sm:w-auto">
              <Button
                variant="outline"
                onClick={handleAdd}
                size="sm"
                icon={<Zap className="w-3.5 h-3.5" />}
                className="shrink-0 border-primary/40 text-primary hover:bg-primary/20">
                Quick Add
              </Button>
              <Button
                onClick={() => router.push('/applications/new')}
                icon={<Plus className="w-3.5 h-3.5" />}
                size="sm"
                className="shrink-0 font-medium">
                New Application
              </Button>
            </div>
          </div>
        </div>

        {/* Horizontal Tabs */}
        <div className="flex overflow-x-auto hide-scrollbar border-b border-border">
          {tabs.map((tab) => {
            const count =
              tab.id === 'ALL' ?
                applications.length :
                applications.filter((a) => a.status === tab.id).length;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium border-b-2 whitespace-nowrap transition-colors ${isActive ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'}`}>

                {tab.label}
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full ${isActive ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>

                  {count}
                </span>
              </button>);

          })}
        </div>
      </div>

      {/* Data Table */}
      {filteredApplications.length > 0 ? (
        viewMode === 'table' ? (
          <div className="bg-card border border-border rounded-xl shadow-sm">
            <div className="w-full">
              <table className="w-full text-xs text-left">
                <thead className="text-[10px] text-muted-foreground uppercase bg-muted/30 border-b border-border">
                  <tr>
                    <th className="px-2 py-1.5 font-bold">Company & Position</th>
                    <th className="px-2 py-1.5 font-bold w-32">Status</th>
                    <th className="px-2 py-1.5 font-bold hidden md:table-cell">
                      Source
                    </th>
                    <th className="px-2 py-1.5 font-bold hidden lg:table-cell">
                      Salary
                    </th>
                    <th className="px-2 py-1.5 font-bold">Applied</th>
                    <th className="px-2 py-1.5 font-bold text-right w-16"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <AnimatePresence initial={false}>
                    {filteredApplications.map((app) =>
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
                        className={`hover:bg-muted/20 transition-colors group ${openStatusDropdownId === app.id || openActionDropdownId === app.id ? 'relative z-50' : 'relative z-0'}`}>

                        <td className="px-2 py-1.5">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-md bg-primary/10 text-primary flex items-center justify-center font-bold text-[9px] shrink-0">
                              {app.company?.name === 'Unknown Company' ?
                                '?' :
                                app.company ?
                                  getInitials(app.company.name) :

                                  <Building2 className="w-3.5 h-3.5" />
                              }
                            </div>
                            <div className="min-w-0">
                              <div
                                className="font-semibold text-foreground truncate cursor-pointer hover:text-primary transition-colors"
                                onClick={() =>
                                  router.push(`/applications/${app.id}`)
                                }>

                                {app.position}
                              </div>
                              <div className="text-muted-foreground text-[11px] truncate">
                                {app.company?.name || 'Unknown'}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-2 relative dropdown-container">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenStatusDropdownId(
                                openStatusDropdownId === app.id ? null : app.id
                              );
                              setOpenActionDropdownId(null);
                            }}
                            className="flex items-center gap-2 px-2 py-1 rounded-md hover:bg-muted transition-colors w-full text-left focus:outline-none focus:ring-1 focus:ring-primary/50">

                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_CONFIG[app.status].color}`} />

                            <span className="font-medium text-foreground flex-1 truncate text-xs">
                              {STATUS_CONFIG[app.status].label}
                            </span>
                            <ChevronDown className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                          </button>

                          <AnimatePresence>
                            {openStatusDropdownId === app.id &&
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
                                transition={{
                                  duration: 0.15
                                }}
                                className="absolute left-5 top-full mt-1 w-48 bg-card border border-border rounded-lg shadow-lg z-20 py-1"
                                onClick={(e) => e.stopPropagation()}>

                                {Object.entries(STATUS_CONFIG).map(
                                  ([status, config]) =>
                                    <button
                                      key={status}
                                      onClick={() =>
                                        handleStatusChange(
                                          app.id,
                                          status as ApplicationStatus
                                        )
                                      }
                                      className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-foreground hover:bg-muted transition-colors">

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
                            }
                          </AnimatePresence>
                        </td>

                        <td className="px-3 py-2 hidden md:table-cell text-muted-foreground">
                          {app.source ?
                            <div className="flex items-center gap-1.5 truncate">
                              <ExternalLink className="w-3 h-3" />
                              {app.source}
                            </div> :

                            '-'
                          }
                        </td>

                        <td className="px-3 py-2 hidden lg:table-cell text-muted-foreground truncate">
                          {app.salary_range || '-'}
                        </td>

                        <td className="px-3 py-2 text-muted-foreground whitespace-nowrap text-[11px]">
                          {formatRelativeDate(app.applied_at)}
                        </td>

                        <td className="px-3 py-2 text-right relative dropdown-container">
                          <div className="flex items-center justify-end gap-0.5">
                            <button
                              onClick={() => router.push(`/applications/${app.id}`)}
                              className="p-1 px-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-primary transition-colors focus:outline-none"
                              title="View Details">

                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenActionDropdownId(
                                  openActionDropdownId === app.id ? null : app.id
                                );
                                setOpenStatusDropdownId(null);
                              }}
                              className="p-1 px-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors focus:outline-none">

                              <MoreVertical className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <AnimatePresence>
                            {openActionDropdownId === app.id &&
                              <motion.div
                                initial={{
                                  opacity: 0,
                                  scale: 0.95
                                }}
                                animate={{
                                  opacity: 1,
                                  scale: 1
                                }}
                                exit={{
                                  opacity: 0,
                                  scale: 0.95
                                }}
                                transition={{
                                  duration: 0.1
                                }}
                                className="absolute right-8 top-1/2 -translate-y-1/2 w-36 bg-card border border-border rounded-md shadow-lg z-20 py-1"
                                onClick={(e) => e.stopPropagation()}>

                                <button
                                  onClick={() => {
                                    handleEdit(app);
                                    setOpenActionDropdownId(null);
                                  }}
                                  className="w-full text-left px-3 py-1.5 text-sm text-foreground hover:bg-muted flex items-center gap-2">

                                  <Pencil className="w-3.5 h-3.5" /> Edit
                                </button>
                                <button
                                  onClick={() => confirmDelete(app.id)}
                                  className="w-full text-left px-3 py-1.5 text-sm text-destructive hover:bg-destructive/10 flex items-center gap-2">

                                  <Trash2 className="w-3.5 h-3.5" /> Delete
                                </button>
                              </motion.div>
                            }
                          </AnimatePresence>
                        </td>
                      </motion.tr>
                    )}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          </div>
        ) : (

          <div className="max-w-4xl mx-auto py-4">
            <div className="space-y-4 relative before:absolute before:inset-0 before:ml-4 md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
              <AnimatePresence>
                {filteredApplications.map((app, index) =>
                  <motion.div
                    key={app.id}
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.3, delay: index * 0.1 }}
                    className={`relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group ${openStatusDropdownId === app.id || openActionDropdownId === app.id ? 'z-50' : 'z-0'}`}>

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
                          <div className="bg-muted/50 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md text-muted-foreground border border-border flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            {formatRelativeDate(app.applied_at)}
                          </div>

                          <div className="flex items-center gap-0.5 dropdown-container">
                            <button onClick={() => router.push(`/applications/${app.id}`)} className="p-1 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded transition-colors" title="View Details">
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <div className="relative">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenActionDropdownId(openActionDropdownId === app.id ? null : app.id);
                                  setOpenStatusDropdownId(null);
                                }}
                                className="p-1 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors focus:outline-none">
                                <MoreVertical className="w-3.5 h-3.5" />
                              </button>
                              <AnimatePresence>
                                {openActionDropdownId === app.id &&
                                  <motion.div
                                    initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.1 }}
                                    className="absolute right-0 top-full mt-1 w-36 bg-card border border-border rounded-md shadow-lg z-20 py-1"
                                    onClick={(e) => e.stopPropagation()}>
                                    <button onClick={() => { handleEdit(app); setOpenActionDropdownId(null); }} className="w-full text-left px-3 py-1.5 text-sm text-foreground hover:bg-muted flex items-center gap-2">
                                      <Pencil className="w-3.5 h-3.5" /> Edit
                                    </button>
                                    <button onClick={() => confirmDelete(app.id)} className="w-full text-left px-3 py-1.5 text-sm text-destructive hover:bg-destructive/10 flex items-center gap-2">
                                      <Trash2 className="w-3.5 h-3.5" /> Delete
                                    </button>
                                  </motion.div>
                                }
                              </AnimatePresence>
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
                                setOpenStatusDropdownId(openStatusDropdownId === app.id ? null : app.id);
                                setOpenActionDropdownId(null);
                              }}
                              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border bg-background hover:bg-muted transition-all w-full text-left focus:outline-none focus:ring-1 focus:ring-primary/50 ${openStatusDropdownId === app.id ? 'border-primary/50 shadow-sm' : 'border-border'}`}>
                              <span className={`w-2 h-2 rounded-full shrink-0 ${STATUS_CONFIG[app.status].color} ring-2 ring-background`} />
                              <span className="font-medium text-foreground text-xs flex-1 truncate">
                                {STATUS_CONFIG[app.status].label}
                              </span>
                              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                            </button>
                            <AnimatePresence>
                              {openStatusDropdownId === app.id &&
                                <motion.div
                                  initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.15 }}
                                  className="absolute left-0 top-full mt-2 w-full bg-card border border-border rounded-lg shadow-xl z-20 py-1"
                                  onClick={(e) => e.stopPropagation()}>
                                  {Object.entries(STATUS_CONFIG).map(([status, config]) =>
                                    <button
                                      key={status}
                                      onClick={() => handleStatusChange(app.id, status as ApplicationStatus)}
                                      className="w-full flex items-center gap-3 px-3 py-2 text-sm text-foreground hover:bg-muted transition-colors">
                                      <span className={`w-2 h-2 rounded-full ${config.color}`} />
                                      <span className="font-medium">{config.label}</span>
                                      {app.status === status && <span className="ml-auto text-xs text-primary font-bold">✓</span>}
                                    </button>
                                  )}
                                </motion.div>
                              }
                            </AnimatePresence>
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
          className="mt-12 bg-card border border-border rounded-xl" />
      )}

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


            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">
                Company
              </label>
              <select
                className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                value={formData.company_id || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    company_id: e.target.value
                  })
                }
                required>

                <option value="" disabled>
                  Select a company
                </option>
                <optgroup label="Existing Companies">
                  {companies.map((c) =>
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  )}
                </optgroup>
                <optgroup label="Other Options">
                  <option value="unknown">Unknown Company</option>
                  <option value="new">+ Add New Company</option>
                </optgroup>
              </select>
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
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">
                Status
              </label>
              <select
                className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                value={formData.status}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    status: e.target.value as ApplicationStatus
                  })
                }>

                {Object.entries(STATUS_CONFIG).map(([key, config]) =>
                  <option key={key} value={key}>
                    {config.label}
                  </option>
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">
                Source
              </label>
              <input
                list="sources"
                className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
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

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              CV Used (Optional)
            </label>
            <select
              className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              value={formData.cv_id || ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  cv_id: e.target.value
                })
              }>

              <option value="">None selected</option>
              {mockCVs.map((cv) =>
                <option key={cv.id} value={cv.id}>
                  {cv.name}
                </option>
              )}
            </select>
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
                    className="w-1/3 h-9 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary" />

                  <input
                    type="text"
                    placeholder="Value"
                    value={field.value}
                    onChange={(e) =>
                      updateCustomField(field.id, field.key, e.target.value)
                    }
                    className="flex-1 h-9 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-1 focus:ring-primary" />

                  <button
                    type="button"
                    onClick={() => removeCustomField(field.id)}
                    className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors">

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
              onClick={() => setIsModalOpen(false)}>

              Cancel
            </Button>
            <Button type="submit">
              {editingApp ? 'Save Changes' : 'Create Application'}
            </Button>
          </div>
        </form>
      </Modal>

      <DeleteConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDelete}
        title="Delete Application"
        description="Are you sure you want to delete this application? This action cannot be undone and will remove all associated notes and custom fields." />

    </DashboardLayout>);

}