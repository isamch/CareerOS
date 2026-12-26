"use client";
import React, { Suspense, useEffect, useState, useRef } from 'react';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

import { motion, AnimatePresence } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Textarea } from '@/components/ui/Textarea';
import { Input } from '@/components/ui/Input';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { DetailSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

import {
  Application,
  ApplicationStatus,
  Comment,
  Event as AppEvent,
  EventType,
  ApplicationContact,
  ContactMethod,
  Company,
  CV,
  CustomField
} from '@/lib/types';
import {
  createApplicationContact,
  createComment,
  createCompany,
  createEvent,
  deleteApplication,
  deleteApplicationContact,
  deleteComment,
  deleteEvent,
  getApplication,
  listApplicationContacts,
  listComments,
  listCompanies,
  listCustomFields,
  listCVs,
  listEvents,
  saveCustomFields,
  updateApplication,
  updateApplicationContact,
} from '@/lib/data';
import { useAuth } from '@/contexts/AuthContext';
import { getInitials, formatDate, formatRelativeDate, generateId, toExternalUrl } from '@/lib/utils';
import {
  ArrowLeft, Building2, ExternalLink, Calendar, DollarSign,
  FileText, Clock, Plus, X, MessageSquare, Send, Edit2, 
  Trash2, ChevronDown, Users, Activity,
  Globe, Mail, Linkedin, MapPin, Target, Phone, Briefcase, Link as LinkIcon
} from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';

type TabType = 'overview' | 'company' | 'interviews' | 'activity';

const TAB_IDS: TabType[] = ['overview', 'company', 'interviews', 'activity'];

const PIPELINE_STEPS = [
  { id: ApplicationStatus.APPLIED, label: 'Applied', color: 'bg-blue-500' },
  { id: ApplicationStatus.INTERVIEW, label: 'Interview', color: 'bg-amber-500' },
  { id: ApplicationStatus.OFFER, label: 'Offer', color: 'bg-purple-500' },
  { id: ApplicationStatus.ACCEPTED, label: 'Accepted', color: 'bg-emerald-500' }
];

// --- Inline Edit Component ---
interface InlineEditProps {
  value: string;
  displayValue?: string;
  onSave: (val: string) => void;
  type?: 'text' | 'textarea' | 'select' | 'number' | 'date';
  options?: {label: string, value: string}[];
  placeholder?: string;
  prefixIcon?: React.ReactNode;
  isDark?: boolean;
}
function InlineEdit({ value, displayValue, onSave, type = 'text', options, placeholder, prefixIcon, isDark = false }: InlineEditProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [tempValue, setTempValue] = useState(value);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [calendarDate, setCalendarDate] = useState(() => {
    if (value) { const d = new Date(value + 'T00:00:00'); return isNaN(d.getTime()) ? new Date() : d; }
    return new Date();
  });
  const inputRef = useRef<any>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current && type !== 'select') {
      inputRef.current.focus();
    }
  }, [isEditing, type]);

  useEffect(() => {
    if (!isEditing) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsEditing(false);
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isEditing]);

  const handleSave = () => {
    setIsEditing(false);
    setIsDropdownOpen(false);
    if (tempValue !== value) {
      onSave(tempValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && type !== 'textarea') handleSave();
    if (e.key === 'Escape') {
      setTempValue(value);
      setIsEditing(false);
      setIsDropdownOpen(false);
    }
  };

  const selectStyle = { backgroundColor: isDark ? '#1e293b' : '#f8fafc', color: isDark ? '#f8fafc' : '#0f172a' };
  const dropdownStyle = { backgroundColor: isDark ? '#1e293b' : '#ffffff', boxShadow: isDark ? '0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.4)' : '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)' };

  if (isEditing) {
    if (type === 'select' && options) {
      return (
        <div ref={dropdownRef} className="relative w-full">
          <button
            type="button"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="w-full h-8 px-2 text-sm border border-primary/50 rounded-md focus:outline-none focus:ring-1 focus:ring-primary transition-all text-left flex items-center justify-between"
            style={selectStyle}
          >
            <span className={!tempValue ? 'text-muted-foreground' : ''}>
              {tempValue ? options.find(o => o.value === tempValue)?.label : (placeholder || 'Select...')}
            </span>
            <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
          </button>
          {isDropdownOpen && (
            <div
              className="absolute z-[100] w-full mt-1 rounded-lg border border-border py-1 max-h-48 overflow-y-auto"
              style={dropdownStyle}
            >
              <button
                type="button"
                onClick={() => {
                  setTempValue('');
                  setIsDropdownOpen(false);
                  setIsEditing(false);
                  if (value !== '') onSave('');
                }}
                className="w-full text-left px-3 py-1.5 text-sm hover:bg-primary/10 transition-colors text-muted-foreground"
                style={{ color: isDark ? '#94a3b8' : '#64748b' }}
              >
                {placeholder || 'Select...'}
              </button>
              {options.map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => { setTempValue(opt.value); setIsDropdownOpen(false); if (tempValue !== opt.value) onSave(opt.value); setIsEditing(false); }}
                  className="w-full text-left px-3 py-1.5 text-sm hover:bg-primary/10 transition-colors flex items-center justify-between"
                  style={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                >
                  {opt.label}
                  {tempValue === opt.value && <span className="text-xs text-primary">✓</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      );
    }
    if (type === 'textarea') {
      return (
        <Textarea
          ref={inputRef}
          value={tempValue}
          onChange={e => setTempValue(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          className="min-h-[120px] text-sm bg-background border-primary/50 focus:border-primary w-full text-foreground"
          placeholder={placeholder}
        />
      );
    }
    if (type === 'date') {
      return (
        <div ref={dropdownRef} className="relative w-full">
          <button
            type="button"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="w-full h-8 px-2 text-sm border border-primary/50 rounded-md focus:outline-none focus:ring-1 focus:ring-primary transition-all text-left flex items-center justify-between"
            style={selectStyle}
          >
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className={!tempValue ? 'text-muted-foreground' : ''}>
                {tempValue ? new Date(tempValue + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : (placeholder || 'Pick a date')}
              </span>
            </div>
            <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
          </button>
          {isDropdownOpen && (
            <div
              className="absolute z-[100] w-[264px] mt-1 rounded-lg border border-border shadow-xl p-2.5"
              style={dropdownStyle}
            >
              <div className="flex items-center justify-between mb-2">
                <button type="button" onClick={() => setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1))} className="p-1 rounded hover:bg-primary/10 transition-colors">
                  <ChevronDown className="w-4 h-4 text-muted-foreground rotate-90" />
                </button>
                <span className="text-xs font-semibold text-foreground">
                  {calendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </span>
                <button type="button" onClick={() => setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1))} className="p-1 rounded hover:bg-primary/10 transition-colors">
                  <ChevronDown className="w-4 h-4 text-muted-foreground -rotate-90" />
                </button>
              </div>
              <div className="grid grid-cols-7 gap-0.5 mb-1">
                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
                  <div key={d} className="text-[9px] font-semibold text-muted-foreground text-center py-0.5">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-0.5">
                {(() => {
                  const year = calendarDate.getFullYear();
                  const month = calendarDate.getMonth();
                  const firstDay = new Date(year, month, 1).getDay();
                  const daysInMonth = new Date(year, month + 1, 0).getDate();
                  const daysInPrevMonth = new Date(year, month, 0).getDate();
                  const today = new Date();
                  const cells: React.ReactNode[] = [];
                  for (let i = 0; i < firstDay; i++) {
                    const day = daysInPrevMonth - firstDay + i + 1;
                    cells.push(
                      <button key={`prev-${i}`} type="button" className="w-7 h-7 text-[10px] rounded text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => setCalendarDate(new Date(year, month - 1, day))}>
                        {day}
                      </button>
                    );
                  }
                  for (let day = 1; day <= daysInMonth; day++) {
                    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const isSelected = tempValue === dateStr;
                    const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
                    cells.push(
                      <button
                        key={`current-${day}`}
                        type="button"
                        onClick={() => { setTempValue(dateStr); setIsDropdownOpen(false); setIsEditing(false); if (tempValue !== dateStr) onSave(dateStr); }}
                        className={`w-7 h-7 text-[10px] rounded transition-colors flex items-center justify-center font-medium ${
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
                      <button key={`next-${i}`} type="button" className="w-7 h-7 text-[10px] rounded text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => setCalendarDate(new Date(year, month + 1, i))}>
                        {i}
                      </button>
                    );
                  }
                  return cells;
                })()}
              </div>
              <div className="mt-1.5 pt-1.5 border-t border-border flex justify-between">
                <button type="button" onClick={() => { setTempValue(''); setIsDropdownOpen(false); setIsEditing(false); if (tempValue !== '') onSave(''); }} className="text-[10px] text-muted-foreground hover:text-foreground">Clear</button>
                <button
                  type="button"
                  onClick={() => {
                    const today = new Date();
                    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                    setTempValue(dateStr);
                    setCalendarDate(today);
                    setIsDropdownOpen(false);
                    setIsEditing(false);
                    if (tempValue !== dateStr) onSave(dateStr);
                  }}
                  className="text-[10px] text-primary font-medium hover:underline"
                >
                  Today
                </button>
              </div>
            </div>
          )}
        </div>
      );
    }
    return (
        <input
        ref={inputRef}
        type={type}
        value={tempValue}
        onChange={e => setTempValue(e.target.value)}
        onBlur={handleSave}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="w-full h-8 px-2 text-sm bg-transparent border border-primary/50 text-foreground rounded-md focus:outline-none focus:ring-1 focus:ring-primary transition-all placeholder:text-muted-foreground"
      />
    );
  }

  return (
    <div 
      onClick={() => {
        setTempValue(value);
        setIsEditing(true);
      }}
      className="group flex items-center gap-2 cursor-pointer hover:bg-muted/50 p-1 -mx-1 rounded-md transition-colors min-h-[32px] w-full"
      title="Click to edit"
    >
      {prefixIcon}
      {(displayValue ?? value) ? (
        <span className={`text-sm font-medium ${type === 'textarea' ? 'whitespace-pre-wrap' : 'truncate'}`}>{displayValue ?? value}</span>
      ) : (
        <span className="text-sm font-medium italic text-muted-foreground opacity-60">{placeholder || 'Click to add...'}</span>
      )}
      <Edit2 className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity ml-auto shrink-0" />
    </div>
  );
}

// ------------------------------

function ApplicationDetailPageContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isDark } = useTheme();
  const selectStyle = { backgroundColor: isDark ? '#1e293b' : '#f8fafc', color: isDark ? '#f8fafc' : '#0f172a' };
  const dropdownStyle = { backgroundColor: isDark ? '#1e293b' : '#ffffff', boxShadow: isDark ? '0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.4)' : '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)' };
  
  const { user } = useAuth();
  const toast = useToast();
  const [app, setApp] = useState<Application | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const tabParam = searchParams.get('tab');
  const activeTab: TabType = TAB_IDS.includes(tabParam as TabType)
    ? (tabParam as TabType)
    : 'overview';
  const setActiveTab = (tab: TabType) => {
    if (tab === activeTab) return;
    const params = new URLSearchParams(searchParams.toString());
    if (tab === 'overview') {
      params.delete('tab');
    } else {
      params.set('tab', tab);
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };
  const [companies, setCompanies] = useState<Company[]>([]);
  const [cvs, setCvs] = useState<CV[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSavingContact, setIsSavingContact] = useState(false);
  const [isUnlinkingCompany, setIsUnlinkingCompany] = useState(false);
  const [isSavingStage, setIsSavingStage] = useState(false);
  const [isSavingComment, setIsSavingComment] = useState(false);
  const [busyContactId, setBusyContactId] = useState<string | null>(null);
  const [busyStageId, setBusyStageId] = useState<string | null>(null);
  const [busyCommentId, setBusyCommentId] = useState<string | null>(null);

  // Custom fields editing state
  const [isAddingField, setIsAddingField] = useState(false);
  const [newFieldKey, setNewFieldKey] = useState('');
  const [newFieldValue, setNewFieldValue] = useState('');
  const [isSavingFields, setIsSavingFields] = useState(false);
  
  const [comments, setComments] = useState<Comment[]>([]);
  const [appEvents, setAppEvents] = useState<AppEvent[]>([]);
  
  const [newComment, setNewComment] = useState('');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [openStatusDropdown, setOpenStatusDropdown] = useState(false);

  // Link Company State
  const [isLinkingCompany, setIsLinkingCompany] = useState(false);
  const [isFastAddingCompany, setIsFastAddingCompany] = useState(false);
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [newCompanyData, setNewCompanyData] = useState({ name: '', location: '', website: '' });

  // Add/Edit Contact State
  const [isAddingContact, setIsAddingContact] = useState(false);
  const [editingContactId, setEditingContactId] = useState<string | null>(null);
  const [newContactName, setNewContactName] = useState('');
  const [newContactRole, setNewContactRole] = useState('');
  const [newContactMethods, setNewContactMethods] = useState<ContactMethod[]>([
    { id: generateId(), type: 'LinkedIn', value: '' }
  ]);

  // Add Stage State
  const [isAddingStage, setIsAddingStage] = useState(false);
  const [newStage, setNewStage] = useState<Partial<AppEvent>>({ type: EventType.INTERVIEW });

  // Custom Dropdown States
  const [isCompanyDropdownOpen, setIsCompanyDropdownOpen] = useState(false);
  const companyDropdownRef = useRef<HTMLDivElement>(null);
  const [isContactMethodDropdownOpen, setIsContactMethodDropdownOpen] = useState<string | null>(null);
  const contactMethodDropdownRef = useRef<HTMLDivElement>(null);
  const [isStageTypeDropdownOpen, setIsStageTypeDropdownOpen] = useState(false);
  const stageTypeDropdownRef = useRef<HTMLDivElement>(null);
  const [isStageDateDropdownOpen, setIsStageDateDropdownOpen] = useState(false);
  const stageDateDropdownRef = useRef<HTMLDivElement>(null);
  const [stageCalendarDate, setStageCalendarDate] = useState(new Date());

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      getApplication(id),
      listComments('application', id),
      listEvents(),
      listCompanies(),
      listApplicationContacts(id),
      listCustomFields('application', id),
      listCVs()
    ])
      .then(([application, loadedComments, events, loadedCompanies, contacts, fields, loadedCvs]) => {
        if (cancelled) return;
        if (application) {
          setApp({ ...application, contacts, custom_fields: fields });
        }
        setCvs(loadedCvs);
        setComments(loadedComments);
        setAppEvents(
          events
            .filter((event) => event.application_id === id)
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        );
        setCompanies(loadedCompanies);
      })
      .catch((error: unknown) => {
        console.error('Could not load the application', error);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Click outside handlers for custom dropdowns
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (companyDropdownRef.current && !companyDropdownRef.current.contains(e.target as Node)) {
        setIsCompanyDropdownOpen(false);
      }
      if (contactMethodDropdownRef.current && !contactMethodDropdownRef.current.contains(e.target as Node)) {
        setIsContactMethodDropdownOpen(null);
      }
      if (stageTypeDropdownRef.current && !stageTypeDropdownRef.current.contains(e.target as Node)) {
        setIsStageTypeDropdownOpen(false);
      }
      if (stageDateDropdownRef.current && !stageDateDropdownRef.current.contains(e.target as Node)) {
        setIsStageDateDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (isLoading) {
    return (
      <DashboardLayout title="Loading..." subtitle="">
        <DetailSkeleton />
      </DashboardLayout>
    );
  }

  if (!app) {
    return (
      <DashboardLayout title="Application Not Found" subtitle="">
        <EmptyState
          icon={Briefcase}
          title="Application not found"
          description="This application may have been deleted, or it belongs to another account."
        >
          <Button variant="outline" onClick={() => router.push('/applications')}>
            Back to Applications
          </Button>
        </EmptyState>
      </DashboardLayout>
    );
  }

  const handleUpdateApp = async (updates: Partial<Application>) => {
    if (!app) return;
    const previous = app;
    setApp({ ...app, ...updates, updated_at: new Date().toISOString() });
    try {
      const patch: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(updates)) {
        if (key === 'company' || key === 'contacts' || key === 'custom_fields' || key === 'comments') {
          continue;
        }
        patch[key] = value === undefined ? null : value;
      }
      if (Object.keys(patch).length === 0) return;
      const updated = await updateApplication(app.id, patch as never);
      setApp({ ...updated, contacts: app.contacts, custom_fields: app.custom_fields });
      toast.success('Changes saved.');
    } catch (error) {
      setApp(previous);
      toast.error(error instanceof Error ? error.message : 'Could not save the changes');
    }
  };

  const handleStatusChange = async (status: ApplicationStatus) => {
    setOpenStatusDropdown(false);
    await handleUpdateApp({ status });
  };

  // Custom Fields Handlers
  const persistCustomFields = async (fields: CustomField[]) => {
    if (!app) return;
    setIsSavingFields(true);
    try {
      const saved = await saveCustomFields('application', app.id, fields);
      setApp((prev) => (prev ? { ...prev, custom_fields: saved } : prev));
      toast.success('Custom fields saved.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save the custom fields');
    } finally {
      setIsSavingFields(false);
    }
  };
  const handleAddCustomField = async () => {
    if (!app) return;
    const key = newFieldKey.trim();
    if (!key) return;
    await persistCustomFields([
      ...(app.custom_fields ?? []),
      { id: generateId(), key, value: newFieldValue.trim() }
    ]);
    setNewFieldKey('');
    setNewFieldValue('');
    setIsAddingField(false);
  };
  const handleUpdateCustomField = async (fieldId: string, key: string, value: string) => {
    if (!app) return;
    await persistCustomFields(
      (app.custom_fields ?? []).map((field) => (field.id === fieldId ? { ...field, key, value } : field))
    );
  };
  const handleDeleteCustomField = async (fieldId: string) => {
    if (!app) return;
    await persistCustomFields((app.custom_fields ?? []).filter((field) => field.id !== fieldId));
  };

  const handleDelete = async () => {
    if (!app || isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteApplication(app.id);
      toast.success('Application deleted.');
      router.push('/applications');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the application');
    } finally {
      setIsDeleting(false);
    }
  };

  // Company Handlers
  const handleLinkCompany = async () => {
    if (!selectedCompanyId) return;
    const company = companies.find(c => c.id === selectedCompanyId);
    if (company) {
      await handleUpdateApp({ company_id: company.id, company });
    }
    setIsLinkingCompany(false);
  };

  const handleFastAddCompany = async () => {
    if (!newCompanyData.name) return;
    try {
      const newCompany = await createCompany({
        name: newCompanyData.name,
        location: newCompanyData.location || null,
        website: newCompanyData.website || null
      });
      setCompanies((prev) => [...prev, newCompany]);
      await handleUpdateApp({ company_id: newCompany.id, company: newCompany });
      setIsFastAddingCompany(false);
      setIsLinkingCompany(false);
      setNewCompanyData({ name: '', location: '', website: '' });
      toast.success('Company created and linked.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create the company');
    }
  };

  const handleUnlinkCompany = async () => {
    if (!app?.company || isUnlinkingCompany) return;
    setIsUnlinkingCompany(true);
    const previousCompany = app.company;
    setApp({ ...app, company_id: '', company: undefined });
    try {
      const updated = await updateApplication(app.id, { company_id: null } as never);
      setApp({ ...updated, contacts: app.contacts, custom_fields: app.custom_fields });
      setSelectedCompanyId('');
      toast.success('Company unlinked.');
    } catch (error) {
      setApp((prev) => (prev ? { ...prev, company_id: previousCompany.id, company: previousCompany } : prev));
      toast.error(error instanceof Error ? error.message : 'Could not unlink the company');
    } finally {
      setIsUnlinkingCompany(false);
    }
  };

  // Contacts Handlers
  const openEditContact = (contact: ApplicationContact) => {
    setEditingContactId(contact.id);
    setNewContactName(contact.name);
    setNewContactRole(contact.role || '');
    setNewContactMethods(contact.methods?.length > 0 ? contact.methods : [{ id: generateId(), type: 'LinkedIn', value: '' }]);
    setIsAddingContact(true);
  };

  const resetContactForm = () => {
    setIsAddingContact(false);
    setEditingContactId(null);
    setNewContactName('');
    setNewContactRole('');
    setNewContactMethods([{ id: generateId(), type: 'LinkedIn', value: '' }]);
  };

  const handleSaveContact = async () => {
    if (!newContactName || !app || isSavingContact) return;
    const cleanedMethods = newContactMethods.filter(m => m.value.trim() !== '');
    setIsSavingContact(true);
    try {
      if (editingContactId) {
        const updatedContact = await updateApplicationContact(editingContactId, {
          name: newContactName,
          role: newContactRole.trim(),
          methods: cleanedMethods
        });
        setApp({
          ...app,
          contacts: (app.contacts ?? []).map(c => c.id === editingContactId ? updatedContact : c)
        });
      } else {
        const contact = await createApplicationContact(app.id, {
          name: newContactName,
          role: newContactRole.trim() || undefined,
          methods: cleanedMethods,
          date_contacted: new Date().toISOString()
        });
        setApp({ ...app, contacts: [...(app.contacts ?? []), contact] });
      }
      resetContactForm();
      toast.success(editingContactId ? 'Contact updated.' : 'Contact added.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save the contact');
    } finally {
      setIsSavingContact(false);
    }
  };

  const handleDeleteContact = async (contactId: string) => {
    if (!app || busyContactId) return;
    setBusyContactId(contactId);
    try {
      await deleteApplicationContact(contactId);
      setApp({ ...app, contacts: (app.contacts ?? []).filter(c => c.id !== contactId) });
      toast.success('Contact removed.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the contact');
    } finally {
      setBusyContactId(null);
    }
  };

  const addContactMethodField = () => {
    setNewContactMethods([...newContactMethods, { id: generateId(), type: 'Email', value: '' }]);
  };

  const updateContactMethod = (methodId: string, updates: Partial<ContactMethod>) => {
    setNewContactMethods(newContactMethods.map(m => m.id === methodId ? { ...m, ...updates } : m));
  };
  const removeContactMethod = (methodId: string) => {
    setNewContactMethods(newContactMethods.filter(m => m.id !== methodId));
  };

  // Stage Handlers
  const handleAddStage = async () => {
    if (!app || !newStage.title || !newStage.date || isSavingStage) return;
    setIsSavingStage(true);
    try {
      const stage = await createEvent({
        application_id: app.id,
        title: newStage.title,
        type: (newStage.type as EventType) ?? EventType.INTERVIEW,
        date: newStage.date,
        description: newStage.description ?? null
      });
      setAppEvents(
        [...appEvents, stage].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      );
      setIsAddingStage(false);
      setNewStage({ type: EventType.INTERVIEW });
      toast.success('Stage added.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not add the stage');
    } finally {
      setIsSavingStage(false);
    }
  };

  const handleDeleteStage = async (stageId: string) => {
    if (busyStageId) return;
    setBusyStageId(stageId);
    try {
      await deleteEvent(stageId);
      setAppEvents(appEvents.filter((stage) => stage.id !== stageId));
      toast.success('Stage removed.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the stage');
    } finally {
      setBusyStageId(null);
    }
  };

  // Comments Handlers
  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !app || isSavingComment) return;
    setIsSavingComment(true);
    try {
      const comment = await createComment(
        'application',
        app.id,
        newComment.trim(),
        user?.name ?? 'Me'
      );
      setComments([...comments, comment]);
      setNewComment('');
      toast.success('Comment added.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not add the comment');
    } finally {
      setIsSavingComment(false);
    }
  };
  const handleDeleteComment = async (commentId: string) => {
    if (busyCommentId) return;
    setBusyCommentId(commentId);
    try {
      await deleteComment(commentId);
      setComments(comments.filter((c) => c.id !== commentId));
      toast.success('Comment deleted.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the comment');
    } finally {
      setBusyCommentId(null);
    }
  };

  const currentStepIndex = PIPELINE_STEPS.findIndex((s) => s.id === app.status);
  const isRejected = app.status === ApplicationStatus.REJECTED;

  const tabs: { id: TabType, label: string, icon: any, count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: FileText },
    { id: 'company', label: 'Company & People', icon: Users, count: (app.contacts?.length || 0) + (app.company ? 1 : 0) },
    { id: 'interviews', label: 'Logs & Stages', icon: Target, count: appEvents.length },
    { id: 'activity', label: 'Activity Notes', icon: Activity, count: comments.length }
  ];

  return (
    <DashboardLayout title="Application Workspace" subtitle="Inline editable workspace for this opportunity">
      <div className="space-y-6">
        
        {/* Back Button */}
        <button onClick={() => router.push('/applications')} className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors w-fit">
          <ArrowLeft className="w-4 h-4" /> Back to Applications
        </button>

        {/* Hero Header */}
        <div className="bg-card border border-border rounded-xl px-4 sm:px-6 pt-4 sm:pt-6 pb-12 shadow-sm relative overflow-visible z-[50]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-30">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xl shrink-0 shadow-inner border border-primary/20">
                {app.company?.name === 'Unknown Company' ? '?' : app.company ? getInitials(app.company.name) : <Building2 className="w-6 h-6" />}
              </div>
              <div className="flex-1 min-w-[200px]">
                <h1 className="text-xl md:text-2xl font-extrabold text-foreground mb-0.5 truncate">
                  <InlineEdit value={app.position} onSave={(val) => handleUpdateApp({ position: val })} placeholder="Job Title" />
                </h1>
                <div className="flex items-center gap-2 text-muted-foreground text-xs">
                  <span className="font-semibold text-foreground/80">{app.company?.name || 'Unknown Company'}</span>
                  {app.company?.location && (
                    <><span>•</span><span>{app.company.location}</span></>
                  )}
                  {app.work_model && (
                     <><span>•</span><Badge variant="outline" size="sm">{app.work_model}</Badge></>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {isRejected && <Badge variant="destructive" size="md" className="px-4 py-1.5 text-sm uppercase tracking-wider">Rejected</Badge>}
              <div className="relative">
                <Button variant="outline" onClick={() => setOpenStatusDropdown(!openStatusDropdown)} className="bg-background">
                  Current: {app.status} <ChevronDown className="w-4 h-4 ml-2" />
                </Button>
                <AnimatePresence>
                  {openStatusDropdown && (
                    <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 5 }} className="absolute right-0 top-full mt-2 w-48 bg-card border border-border rounded-lg shadow-xl z-30 py-1">
                      {[...PIPELINE_STEPS, { id: ApplicationStatus.REJECTED, label: 'Rejected', color: 'bg-rose-500' }].map((step) => (
                        <button key={step.id} onClick={() => handleStatusChange(step.id)} className="w-full flex items-center gap-3 px-4 py-2 text-sm text-foreground hover:bg-primary/10 transition-colors">
                          <span className={`w-2.5 h-2.5 rounded-full ${step.color}`} />
                          {step.label}
                          {app.status === step.id && <span className="ml-auto text-xs text-muted-foreground">✓</span>}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {!isRejected && (
            <div className="mt-6 pt-5 border-t border-border relative z-10">
              <div className="flex items-center justify-between relative px-2">
                <div className="absolute left-4 right-4 top-1/2 -translate-y-1/2 h-1 bg-muted rounded-full z-0" />
                <div className="absolute left-4 top-1/2 -translate-y-1/2 h-1 bg-primary rounded-full z-0 transition-all duration-500" style={{ width: `calc(${Math.max(0, currentStepIndex) / (PIPELINE_STEPS.length - 1) * 100}% - 32px)` }} />
                {PIPELINE_STEPS.map((step, index) => {
                  const isCompleted = index <= currentStepIndex;
                  const isCurrent = index === currentStepIndex;
                  return (
                    <div key={step.id} className="relative z-10 flex flex-col items-center gap-1.5">
                      <div className={`w-4 h-4 rounded-full flex items-center justify-center transition-all duration-300 ${isCompleted ? step.color : 'bg-muted border-2 border-background'} ${isCurrent ? 'ring-2 ring-primary/20 scale-125' : ''}`}>
                        {isCompleted && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                      </div>
                      <span className={`text-[10px] font-bold uppercase tracking-tight absolute top-6 whitespace-nowrap ${isCurrent ? 'text-foreground' : 'text-muted-foreground'}`}>{step.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Tab Navigation */}
        <div className="flex overflow-x-auto hide-scrollbar border-b border-border">
          {tabs.map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center gap-2 px-4 py-2 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${activeTab === tab.id ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'}`}>
              <tab.icon className="w-3.5 h-3.5" /> {tab.label}
              {tab.count !== undefined && tab.count > 0 && <span className={`text-[10px] px-1.5 py-0.5 rounded-full ml-1 ${activeTab === tab.id ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{tab.count}</span>}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="min-h-[400px] relative z-[90]">
          <AnimatePresence mode="wait">
            <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
              
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-stretch">
                  <div className="xl:col-span-2 flex flex-col gap-4">
                    <Card padding="none" className="p-5">
                      <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
                        <h3 className="text-[13px] font-bold text-foreground flex items-center gap-2"><FileText className="w-3.5 h-3.5 text-muted-foreground" /> Core Information</h3>
                      </div>

                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6">
                          <div className="flex flex-col">
                            <p className="text-[13px] font-semibold text-muted-foreground uppercase mb-1">Applied Date</p>
                            <InlineEdit type="date" value={app.applied_at.split('T')[0]} onSave={(val) => handleUpdateApp({ applied_at: new Date(val).toISOString() })} prefixIcon={<Calendar className="w-3.5 h-3.5 text-primary" />} isDark={isDark} />
                          </div>
                          <div className="flex flex-col">
                            <p className="text-[13px] font-semibold text-muted-foreground uppercase mb-1">Work Model</p>
                            <InlineEdit type="select" options={[{label:'Remote', value:'Remote'},{label:'Hybrid', value:'Hybrid'},{label:'On-site', value:'On-site'}]} value={app.work_model || ''} placeholder="Set work model" onSave={(val) => handleUpdateApp({ work_model: val })} prefixIcon={<Briefcase className="w-3.5 h-3.5 text-primary" />} isDark={isDark} />
                          </div>
                          <div className="flex flex-col">
                            <p className="text-[13px] font-semibold text-muted-foreground uppercase mb-1">Salary Range</p>
                            <InlineEdit value={app.salary_range || ''} placeholder="e.g. $100k - $120k" onSave={(val) => handleUpdateApp({ salary_range: val })} prefixIcon={<DollarSign className="w-3.5 h-3.5 text-primary" />} />
                          </div>
                          <div className="flex flex-col">
                            <p className="text-[13px] font-semibold text-muted-foreground uppercase mb-1">Source Link</p>
                            <div className="flex items-center gap-2">
                              <div className="min-w-0 flex-1">
                                <InlineEdit
                                  value={app.source || ''}
                                  placeholder="URL to job exact post"
                                  onSave={(val) => handleUpdateApp({ source: val })}
                                  prefixIcon={
                                    toExternalUrl(app.source) ? (
                                      <a
                                        href={toExternalUrl(app.source)!}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={(e) => e.stopPropagation()}
                                        title="Open source link in a new tab"
                                        className="shrink-0 text-primary hover:text-primary/80 transition-colors"
                                      >
                                        <ExternalLink className="w-3.5 h-3.5" />
                                      </a>
                                    ) : (
                                      <ExternalLink className="w-3.5 h-3.5 text-primary" />
                                    )
                                  }
                                />
                              </div>
                              {toExternalUrl(app.source) && (
                                <a
                                  href={toExternalUrl(app.source)!}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] font-semibold text-primary hover:underline shrink-0"
                                >
                                  Open
                                </a>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-col">
                            <p className="text-[13px] font-semibold text-muted-foreground uppercase mb-1">CV Used</p>
                            <div className="flex items-center gap-2">
                              <div className="min-w-0 flex-1">
                                <InlineEdit
                                  type="select"
                                  options={cvs.map((cv) => ({ label: cv.name, value: cv.id }))}
                                  value={app.cv_id || ''}
                                  displayValue={cvs.find((cv) => cv.id === app.cv_id)?.name || ''}
                                  placeholder="Link a CV"
                                  onSave={(val) => handleUpdateApp({ cv_id: val || undefined })}
                                  prefixIcon={<FileText className="w-3.5 h-3.5 text-primary" />}
                                  isDark={isDark}
                                />
                              </div>
                              {app.cv_id && (
                                <Link href={`/cvs/${app.cv_id}`} className="text-[11px] font-semibold text-primary hover:underline shrink-0">
                                  Open
                                </Link>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="pt-3 border-t border-border">
                          <p className="text-[13px] font-semibold text-muted-foreground uppercase mb-1.5">Job Description</p>
                          <div className="bg-muted/10 p-3 rounded-lg text-foreground/90">
                            <InlineEdit type="textarea" value={app.job_description || ''} placeholder="Paste the full job description here..." onSave={(val) => handleUpdateApp({ job_description: val })} />
                          </div>
                        </div>
                      </div>
                    </Card>

                    <Card padding="none" className="p-5">
                      <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
                        <h3 className="text-[13px] font-bold text-foreground flex items-center gap-2"><Plus className="w-3.5 h-3.5 text-muted-foreground" /> Custom Fields</h3>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setIsAddingField(true)}
                          disabled={isAddingField || isSavingFields}
                          icon={<Plus className="w-3.5 h-3.5" />}
                        >
                          Add Field
                        </Button>
                      </div>

                      <div className="space-y-2">
                        {(app.custom_fields ?? []).map((field) => (
                          <div key={field.id} className="flex items-center gap-3 group">
                            <span className="w-1/3 text-[13px] font-semibold text-muted-foreground uppercase truncate" title={field.key}>
                              {field.key}
                            </span>
                            <div className="flex-1 min-w-0">
                              <InlineEdit
                                value={field.value}
                                placeholder="Click to add a value..."
                                onSave={(val) => handleUpdateCustomField(field.id, field.key, val)}
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomField(field.id)}
                              disabled={isSavingFields}
                              aria-label={`Remove ${field.key}`}
                              className="p-1.5 rounded-md text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-destructive hover:bg-destructive/10 transition-all shrink-0 disabled:opacity-40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}

                        {isAddingField && (
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-border">
                            <input
                              autoFocus
                              type="text"
                              placeholder="Field name (e.g. Referral)"
                              value={newFieldKey}
                              onChange={(e) => setNewFieldKey(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') { e.preventDefault(); handleAddCustomField(); }
                                if (e.key === 'Escape') { setIsAddingField(false); setNewFieldKey(''); setNewFieldValue(''); }
                              }}
                              className="flex-1 h-9 px-3 rounded-md border border-input text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary"
                              style={selectStyle}
                            />
                            <input
                              type="text"
                              placeholder="Value"
                              value={newFieldValue}
                              onChange={(e) => setNewFieldValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') { e.preventDefault(); handleAddCustomField(); }
                                if (e.key === 'Escape') { setIsAddingField(false); setNewFieldKey(''); setNewFieldValue(''); }
                              }}
                              className="flex-1 h-9 px-3 rounded-md border border-input text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary"
                              style={selectStyle}
                            />
                            <div className="flex items-center gap-2">
                              <Button type="button" size="sm" onClick={handleAddCustomField} disabled={!newFieldKey.trim() || isSavingFields}>
                                Add
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => { setIsAddingField(false); setNewFieldKey(''); setNewFieldValue(''); }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        )}

                        {!isAddingField && (app.custom_fields ?? []).length === 0 && (
                          <button
                            type="button"
                            onClick={() => setIsAddingField(true)}
                            className="w-full rounded-lg border border-dashed border-border px-3 py-4 text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground hover:bg-muted/20 transition-colors"
                          >
                            No custom fields yet — click to add your first one.
                          </button>
                        )}
                      </div>
                    </Card>
                  </div>
                  
                  <div className="flex h-full flex-col gap-4">
                    <Card padding="none" className="flex flex-1 flex-col p-5">
                      <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
                        <h3 className="text-[13px] font-bold text-foreground flex items-center gap-2"><MessageSquare className="w-3.5 h-3.5 text-muted-foreground" /> Notes</h3>
                      </div>
                      <div className="flex-1">
                        <InlineEdit type="textarea" value={app.notes || ''} placeholder="Add referral details, tech stack notes, or anything worth remembering..." onSave={(val) => handleUpdateApp({ notes: val })} />
                      </div>
                    </Card>
                    <Card padding="none" className="bg-primary/5 border-primary/20 p-4">
                      <div className="flex items-center gap-3">
                        <Clock className="w-4 h-4 text-primary opacity-80" />
                        <div><p className="text-[11px] font-bold text-primary uppercase leading-tight">Last Updated</p><p className="text-xs font-medium text-foreground/80 leading-tight mt-1">{formatRelativeDate(app.updated_at)}</p></div>
                      </div>
                    </Card>
                    <Card padding="none" className="mt-auto border-dashed p-4">
                      <h3 className="text-[11px] font-bold text-muted-foreground uppercase mb-2">Workspace Controls</h3>
                      <Button variant="outline" size="sm" className="w-full justify-start text-destructive hover:bg-destructive/15 border-transparent" icon={<Trash2 className="w-4 h-4" />} onClick={() => setIsDeleteModalOpen(true)}>Drop Application</Button>
                    </Card>
                  </div>
                </div>
              )}

              {/* COMPANY TAB */}
              {activeTab === 'company' && (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-stretch">
                  <div className="flex h-full flex-col gap-4">
                    <Card padding="none" className="flex flex-1 flex-col p-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border pb-3 mb-4 gap-4">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2"><Building2 className="w-4 h-4 text-muted-foreground" /> Linked Company</h3>
                        <div className="flex gap-2">
                          {app.company && (
                            <Link href={`/companies/${app.company.id}`}>
                              <Button variant="outline" size="sm" icon={<ExternalLink className="w-4 h-4" />}>View Company</Button>
                            </Link>
                          )}
                          <Button variant="outline" size="sm" onClick={() => setIsLinkingCompany(!isLinkingCompany)}>
                             {app.company ? 'Change Company' : 'Link Company'}
                          </Button>
                        </div>
                      </div>

                      <div className="flex-1">
                      {isLinkingCompany && (
                         <div className="mb-6 p-4 bg-muted/30 rounded-lg border border-border">
                            {!isFastAddingCompany ? (
                              <>
                                <h4 className="text-sm font-semibold mb-2">Select Existing Company</h4>
                                <div className="flex gap-2 items-center">
                                  <div className="flex-1 relative" ref={companyDropdownRef}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setIsCompanyDropdownOpen(!isCompanyDropdownOpen);
                                        setIsContactMethodDropdownOpen(null);
                                        setIsStageTypeDropdownOpen(false);
                                      }}
                                      className="w-full h-10 px-3 rounded-md border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-1 focus:ring-primary"
                                      style={selectStyle}
                                    >
                                      <span className={!selectedCompanyId ? 'text-muted-foreground' : ''}>
                                        {selectedCompanyId ? companies.find(c => c.id === selectedCompanyId)?.name || 'Choose a company...' : 'Choose a company...'}
                                      </span>
                                      <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isCompanyDropdownOpen ? 'rotate-180' : ''}`} />
                                    </button>
                                    {isCompanyDropdownOpen && (
                                      <div
                                        className="absolute z-[100] w-full mt-1 rounded-lg border border-border shadow-xl max-h-60 overflow-y-auto py-1"
                                        style={dropdownStyle}
                                      >
                                        <button
                                          type="button"
                                          onClick={() => { setSelectedCompanyId(''); setIsCompanyDropdownOpen(false); }}
                                          className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors text-muted-foreground"
                                        >
                                          Choose a company...
                                        </button>
                                        {companies.map(c => (
                                          <button
                                            key={c.id}
                                            type="button"
                                            onClick={() => { setSelectedCompanyId(c.id); setIsCompanyDropdownOpen(false); }}
                                            className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors flex items-center gap-2"
                                            style={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                                          >
                                            <div className="w-6 h-6 rounded bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold shrink-0">
                                              {c.name.charAt(0)}
                                            </div>
                                            {c.name}
                                            {selectedCompanyId === c.id && <span className="ml-auto text-xs text-primary">✓</span>}
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                  <Button onClick={handleLinkCompany}>Link</Button>
                                </div>
                                <div className="mt-4 text-xs text-muted-foreground flex items-center gap-3">
                                   <span className="flex-1 h-px bg-border"></span>
                                   <span>Or</span>
                                   <span className="flex-1 h-px bg-border"></span>
                                </div>
                                <div className="mt-3 text-center">
                                   <Button variant="outline" size="sm" onClick={() => setIsFastAddingCompany(true)} className="w-full">
                                     <Plus className="w-4 h-4 mr-2" /> Fast Add New Company
                                   </Button>
                                </div>
                              </>
                            ) : (
                              <div className="space-y-3">
                                <div className="flex items-center justify-between mb-2">
                                  <h4 className="text-sm font-semibold">Fast Add Company</h4>
                                  <button onClick={() => setIsFastAddingCompany(false)} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4"/></button>
                                </div>
                                <Input placeholder="Company Name *" value={newCompanyData.name} onChange={e => setNewCompanyData({...newCompanyData, name: e.target.value})} />
                                <Input placeholder="Location (Optional)" value={newCompanyData.location} onChange={e => setNewCompanyData({...newCompanyData, location: e.target.value})} />
                                <div className="flex gap-2 pt-2">
                                  <Button className="w-full" onClick={handleFastAddCompany} disabled={!newCompanyData.name}>Add & Link</Button>
                                  <Button variant="outline" onClick={() => setIsFastAddingCompany(false)}>Cancel</Button>
                                </div>
                              </div>
                            )}
                         </div>
                      )}

                      {app.company ? (
                        <div className="space-y-5">
                           <div className="flex items-start gap-3">
                             <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-sm font-bold shrink-0">
                               {getInitials(app.company.name)}
                             </div>
                             <div className="min-w-0 flex-1">
                               <h4 className="text-base font-bold text-foreground">{app.company.name}</h4>
                               <div className="mt-1 flex flex-wrap items-center gap-2">
                                 {app.company.industry && <Badge variant="outline"><Briefcase className="w-3 h-3 mr-1" /> {app.company.industry}</Badge>}
                                 {app.company.size && <Badge variant="outline"><Users className="w-3 h-3 mr-1" /> {app.company.size}</Badge>}
                                 {app.company.location && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="w-3 h-3" /> {app.company.location}</span>}
                               </div>
                             </div>
                           </div>

                           {app.company.description && (
                             <p className="text-sm text-foreground/80 leading-relaxed">{app.company.description}</p>
                           )}

                           <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                             {app.company.website && (
                               <a href={toExternalUrl(app.company.website) ?? undefined} target="_blank" rel="noreferrer" className="rounded-lg border border-border bg-muted/10 p-3 hover:border-primary/40 transition-colors">
                                 <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground mb-1">Website</p>
                                 <p className="flex items-center gap-2 text-sm font-medium text-foreground truncate"><Globe className="w-3.5 h-3.5 text-primary shrink-0" /> {app.company.website} <ExternalLink className="w-3 h-3 text-primary shrink-0" /></p>
                               </a>
                             )}
                             {app.company.linkedin && (
                               <a href={toExternalUrl(app.company.linkedin) ?? undefined} target="_blank" rel="noreferrer" className="rounded-lg border border-border bg-muted/10 p-3 hover:border-primary/40 transition-colors">
                                 <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground mb-1">LinkedIn</p>
                                 <p className="flex items-center gap-2 text-sm font-medium text-foreground truncate"><Linkedin className="w-3.5 h-3.5 text-primary shrink-0" /> {app.company.linkedin} <ExternalLink className="w-3 h-3 text-primary shrink-0" /></p>
                               </a>
                             )}
                             {app.company.email && (
                               <a href={`mailto:${app.company.email}`} className="rounded-lg border border-border bg-muted/10 p-3 hover:border-primary/40 transition-colors">
                                 <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground mb-1">Email</p>
                                 <p className="flex items-center gap-2 text-sm font-medium text-foreground truncate"><Mail className="w-3.5 h-3.5 text-primary shrink-0" /> {app.company.email}</p>
                               </a>
                             )}
                             {app.company.hr_email && (
                               <a href={`mailto:${app.company.hr_email}`} className="rounded-lg border border-border bg-muted/10 p-3 hover:border-primary/40 transition-colors">
                                 <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground mb-1">HR Email</p>
                                 <p className="flex items-center gap-2 text-sm font-medium text-foreground truncate"><Mail className="w-3.5 h-3.5 text-primary shrink-0" /> {app.company.hr_email}</p>
                               </a>
                             )}
                             {app.company.phone && (
                               <a href={`tel:${app.company.phone}`} className="rounded-lg border border-border bg-muted/10 p-3 hover:border-primary/40 transition-colors">
                                 <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground mb-1">Phone</p>
                                 <p className="flex items-center gap-2 text-sm font-medium text-foreground truncate"><Phone className="w-3.5 h-3.5 text-primary shrink-0" /> {app.company.phone}</p>
                               </a>
                             )}
                           </div>

                           <div className="pt-4 border-t border-border">
                             <Button
                               variant="ghost"
                               size="sm"
                               className="w-full text-destructive hover:bg-destructive/15 hover:text-destructive"
                               icon={<Trash2 className="w-4 h-4" />}
                               loading={isUnlinkingCompany}
                               onClick={handleUnlinkCompany}
                             >
                               Unlink Company
                             </Button>
                           </div>
                        </div>
                      ) : (
                        !isLinkingCompany && <EmptyState icon={Building2} title="No Company Linked" description="Link this application to a company profile. You can change or unlink it at any time." />
                      )}
                      </div>
                    </Card>
                  </div>

                  <div className="flex h-full flex-col gap-4">
                    <Card padding="none" className="flex flex-1 flex-col p-5">
                      <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2"><Users className="w-4 h-4 text-muted-foreground" /> People &amp; Contacts</h3>
                        <div className="flex items-center gap-2">
                          {app.contacts && app.contacts.length > 0 && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground font-medium">{app.contacts.length}</span>
                          )}
                          <Button variant="outline" size="sm" icon={<Plus className="w-4 h-4" />} onClick={() => { resetContactForm(); setIsAddingContact(true); }} disabled={isAddingContact}>
                            Add Contact
                          </Button>
                        </div>
                      </div>
                      <div className="flex-1">

                      {isAddingContact && (
                         <div className="mb-4 p-5 bg-card border border-border rounded-xl shadow-sm space-y-4">
                            <div className="flex justify-between items-center">
                              <h4 className="font-semibold text-sm">{editingContactId ? 'Edit Contact' : 'New Network Contact'}</h4>
                              <button onClick={resetContactForm} className="text-muted-foreground hover:text-destructive"><X className="w-4 h-4"/></button>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <Input placeholder="Full Name *" value={newContactName} onChange={(e)=>setNewContactName(e.target.value)} />
                              <Input placeholder="Role (e.g. HR, Engineer)" value={newContactRole} onChange={(e)=>setNewContactRole(e.target.value)} />
                            </div>
                            <div className="space-y-3 pt-2">
                               <p className="text-xs font-medium text-muted-foreground">Contact Methods</p>
                               {newContactMethods.map((m) => (
                                   <div key={m.id} className="flex gap-2 items-center">
                                      <div className="relative w-[140px]" ref={contactMethodDropdownRef}>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setIsContactMethodDropdownOpen(isContactMethodDropdownOpen === m.id ? null : m.id);
                                            setIsCompanyDropdownOpen(false);
                                            setIsStageTypeDropdownOpen(false);
                                          }}
                                          className="w-full h-10 px-3 rounded-md border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-1 focus:ring-primary"
                                          style={selectStyle}
                                        >
                                          <span>{m.type}</span>
                                          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isContactMethodDropdownOpen === m.id ? 'rotate-180' : ''}`} />
                                        </button>
                                        {isContactMethodDropdownOpen === m.id && (
                                          <div
                                            className="absolute z-[100] w-full mt-1 rounded-lg border border-border shadow-xl py-1"
                                            style={dropdownStyle}
                                          >
                                            {['LinkedIn', 'Email', 'WhatsApp', 'Phone', 'Other'].map(type => (
                                              <button
                                                key={type}
                                                type="button"
                                                onClick={() => { updateContactMethod(m.id, { type }); setIsContactMethodDropdownOpen(null); }}
                                                className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors flex items-center justify-between"
                                                style={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                                              >
                                                {type}
                                                {m.type === type && <span className="text-xs text-primary">✓</span>}
                                              </button>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                      <Input placeholder="URL, number, or username..." value={m.value} onChange={(e)=>updateContactMethod(m.id, {value: e.target.value})} containerClassName="flex-1 min-w-0" />
                                      {newContactMethods.length > 1 && (
                                        <button onClick={() => removeContactMethod(m.id)} className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/15 rounded-md transition-colors"><X className="w-4 h-4" /></button>
                                      )}
                                   </div>
                                ))}
                               <button onClick={addContactMethodField} className="text-xs text-primary font-medium hover:underline flex items-center gap-1"><Plus className="w-3 h-3"/> Add another method</button>
                            </div>
                            <div className="pt-4 border-t border-border flex justify-end gap-2">
                              <Button variant="outline" onClick={resetContactForm} disabled={isSavingContact}>Cancel</Button>
                              <Button onClick={handleSaveContact} loading={isSavingContact} disabled={!newContactName || isSavingContact}>{isSavingContact ? 'Saving…' : editingContactId ? 'Save Changes' : 'Save Contact'}</Button>
                            </div>
                         </div>
                      )}

                      {app.contacts && app.contacts.length > 0 ? (
                        <div className="space-y-3">
                          {app.contacts.map(contact => (
                            <div key={contact.id} className="p-4 border border-border bg-muted/10 rounded-xl hover:border-primary/30 transition-colors group">
                              <div className="flex justify-between items-start mb-3">
                                <div>
                                  <p className="font-semibold text-foreground text-sm">{contact.name}</p>
                                  {contact.role && <p className="text-xs text-muted-foreground">{contact.role}</p>}
                                  {contact.date_contacted && <p className="text-[10px] text-muted-foreground mt-1">Logged: {formatDate(contact.date_contacted)}</p>}
                                </div>
                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                  <button onClick={() => openEditContact(contact)} className="p-1.5 rounded text-muted-foreground hover:bg-primary/10 hover:text-primary">
                                    <Edit2 className="w-4 h-4" />
                                  </button>
                                  <button onClick={() => handleDeleteContact(contact.id)} disabled={busyContactId === contact.id} className="p-1.5 rounded text-muted-foreground hover:bg-destructive/15 hover:text-destructive disabled:opacity-40">
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                              <div className="flex flex-col gap-2 border-t border-border pt-3">
                                {contact.methods && contact.methods.map(m => {
                                  let icon = <LinkIcon className="w-3 h-3"/>;
                                  if (m.type === 'LinkedIn') icon = <Linkedin className="w-3 h-3" />;
                                  if (m.type === 'Email') icon = <Mail className="w-3 h-3" />;
                                  if (m.type === 'WhatsApp' || m.type === 'Phone') icon = <Phone className="w-3 h-3" />;
                                  return (
                                    <div key={m.id} className="flex items-center gap-2 text-xs">
                                      <Badge variant="outline" className="text-[10px] min-w-[70px] justify-center px-1 flex gap-1 items-center">{icon} {m.type}</Badge>
                                      <span className="text-foreground/80 font-medium truncate">
                                        {m.type === 'Email' ? <a href={`mailto:${m.value}`} className="hover:underline text-blue-500">{m.value}</a> : <a href={m.value.startsWith('http') ? m.value : `//${m.value}`} target="_blank" rel="noreferrer" className="hover:underline text-blue-500">{m.value}</a>}
                                      </span>
                                    </div>
                                  )
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                         !isAddingContact && (
                           <div className="flex flex-col items-center justify-center py-8 text-center gap-2">
                             <p className="text-sm text-muted-foreground italic">No contacts yet.</p>
                             <p className="text-xs text-muted-foreground">Add the people you network with or apply to directly.</p>
                           </div>
                         )
                      )}
                      </div>
                    </Card>
                  </div>
                </div>
              )}

              {/* INTERVIEWS & LOGS TAB */}
              {activeTab === 'interviews' && (
                <div className="space-y-6">
                     <Card padding="none" className="p-6">
                      <div className="flex items-center justify-between border-b border-border pb-4 mb-6">
                        <h3 className="text-lg font-semibold text-foreground flex items-center gap-2"><Target className="w-5 h-5 text-muted-foreground" /> Pipeline Logs & Stages</h3>
                        <Button size="sm" icon={<Plus className="w-4 h-4"/>} onClick={() => setIsAddingStage(!isAddingStage)}>{isAddingStage ? 'Cancel' : 'Log Stage'}</Button>
                      </div>

                      {isAddingStage && (
                         <div className="mb-8 p-5 bg-card border border-border rounded-xl shadow-md space-y-4">
                           <h4 className="font-semibold text-sm">Record new stage</h4>
                           <div className="grid grid-cols-2 gap-4">
                              <div className="relative" ref={stageDateDropdownRef}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsStageDateDropdownOpen(!isStageDateDropdownOpen);
                                    setIsStageTypeDropdownOpen(false);
                                    setIsCompanyDropdownOpen(false);
                                    setIsContactMethodDropdownOpen(null);
                                  }}
                                  className="w-full h-10 px-3 rounded-md border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-1 focus:ring-primary"
                                  style={selectStyle}
                                >
                                  <div className="flex items-center gap-2">
                                    <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
                                    <span>{newStage.date ? new Date(newStage.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Select date'}</span>
                                  </div>
                                  <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isStageDateDropdownOpen ? 'rotate-180' : ''}`} />
                                </button>
                                {isStageDateDropdownOpen && (
                                  <div
                                    className="absolute z-[100] w-[280px] mt-1 rounded-lg border border-border shadow-xl p-3"
                                    style={dropdownStyle}
                                  >
                                    {/* Month Navigation */}
                                    <div className="flex items-center justify-between mb-3">
                                      <button
                                        type="button"
                                        onClick={() => setStageCalendarDate(new Date(stageCalendarDate.getFullYear(), stageCalendarDate.getMonth() - 1, 1))}
                                        className="p-1 rounded hover:bg-primary/10 transition-colors"
                                      >
                                        <ChevronDown className="w-4 h-4 text-muted-foreground rotate-90" />
                                      </button>
                                      <span className="text-sm font-semibold text-foreground">
                                        {stageCalendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setStageCalendarDate(new Date(stageCalendarDate.getFullYear(), stageCalendarDate.getMonth() + 1, 1))}
                                        className="p-1 rounded hover:bg-primary/10 transition-colors"
                                      >
                                        <ChevronDown className="w-4 h-4 text-muted-foreground -rotate-90" />
                                      </button>
                                    </div>
                                    {/* Day Headers */}
                                    <div className="grid grid-cols-7 gap-0.5 mb-1">
                                      {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
                                        <div key={d} className="text-[10px] font-semibold text-muted-foreground text-center py-1">{d}</div>
                                      ))}
                                    </div>
                                    {/* Calendar Grid */}
                                    <div className="grid grid-cols-7 gap-0.5">
                                      {(() => {
                                        const year = stageCalendarDate.getFullYear();
                                        const month = stageCalendarDate.getMonth();
                                        const firstDay = new Date(year, month, 1).getDay();
                                        const daysInMonth = new Date(year, month + 1, 0).getDate();
                                        const daysInPrevMonth = new Date(year, month, 0).getDate();
                                        const today = new Date();
                                        const cells: React.ReactNode[] = [];
                                        for (let i = 0; i < firstDay; i++) {
                                          const day = daysInPrevMonth - firstDay + i + 1;
                                          cells.push(
                                            <button key={`prev-${i}`} type="button" className="w-8 h-8 text-xs rounded-md text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => { const d = new Date(year, month - 1, day); setStageCalendarDate(d); }}>
                                              {day}
                                            </button>
                                          );
                                        }
                                        for (let day = 1; day <= daysInMonth; day++) {
                                          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                                          const isSelected = newStage.date === dateStr;
                                          const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
                                          cells.push(
                                            <button
                                              key={`current-${day}`}
                                              type="button"
                                              onClick={() => { setNewStage({...newStage, date: dateStr}); setIsStageDateDropdownOpen(false); }}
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
                                            <button key={`next-${i}`} type="button" className="w-8 h-8 text-xs rounded-md text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => { const d = new Date(year, month + 1, i); setStageCalendarDate(d); }}>
                                              {i}
                                            </button>
                                          );
                                        }
                                        return cells;
                                      })()}
                                    </div>
                                    {/* Today Button */}
                                    <div className="mt-2 pt-2 border-t border-border flex justify-center">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const today = new Date();
                                          const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                                          setNewStage({...newStage, date: dateStr});
                                          setStageCalendarDate(today);
                                          setIsStageDateDropdownOpen(false);
                                        }}
                                        className="text-xs text-primary font-medium hover:underline"
                                      >
                                        Today
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                              <div className="relative flex-1" ref={stageTypeDropdownRef}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsStageTypeDropdownOpen(!isStageTypeDropdownOpen);
                                    setIsCompanyDropdownOpen(false);
                                    setIsContactMethodDropdownOpen(null);
                                  }}
                                  className="w-full h-10 px-3 rounded-md border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-1 focus:ring-primary"
                                  style={selectStyle}
                                >
                                  <span>{newStage.type === EventType.INTERVIEW ? 'Interview' : newStage.type === EventType.TASK ? 'Assessment / Task' : newStage.type === EventType.DEADLINE ? 'Deadline' : 'Select type...'}</span>
                                  <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isStageTypeDropdownOpen ? 'rotate-180' : ''}`} />
                                </button>
                                {isStageTypeDropdownOpen && (
                                  <div
                                    className="absolute z-[100] w-full mt-1 rounded-lg border border-border shadow-xl py-1"
                                    style={dropdownStyle}
                                  >
                                    {[
                                      { value: EventType.INTERVIEW, label: 'Interview' },
                                      { value: EventType.TASK, label: 'Assessment / Task' },
                                      { value: EventType.DEADLINE, label: 'Deadline' }
                                    ].map(opt => (
                                      <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => { setNewStage({...newStage, type: opt.value as any}); setIsStageTypeDropdownOpen(false); }}
                                        className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors flex items-center justify-between"
                                        style={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                                      >
                                        {opt.label}
                                        {newStage.type === opt.value && <span className="text-xs text-primary">✓</span>}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                           <Input placeholder="Title (e.g. HR Screening, System Design Round)" value={newStage.title||''} onChange={(e)=>setNewStage({...newStage, title: e.target.value})} className="bg-background" />
                           <Textarea className="min-h-[80px] bg-background text-foreground" placeholder="Notes, questions asked, performance..." value={newStage.description||''} onChange={(e)=>setNewStage({...newStage, description: e.target.value})} />
                           <div className="flex justify-end pt-2 border-t border-border mt-2">
                             <Button onClick={handleAddStage} loading={isSavingStage} disabled={isSavingStage}>{isSavingStage ? 'Saving…' : 'Save Stage Log'}</Button>
                           </div>
                         </div>
                      )}
                      
                      {appEvents.length > 0 ? (
                        <div className="space-y-6 relative before:absolute before:inset-0 before:ml-[1.2rem] before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-border before:via-border before:to-transparent">
                          {appEvents.map(evt => (
                            <div key={evt.id} className="relative flex items-start gap-4">
                              <div className="w-10 h-10 rounded-full border-4 border-card bg-primary text-primary-foreground flex items-center justify-center shrink-0 z-10 shadow-sm">
                                <Target className="w-4 h-4" />
                              </div>
                              <div className="flex-1 p-4 rounded-xl border border-border bg-muted/10 hover:bg-muted/50 transition-colors shadow-sm">
                                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 mb-2">
                                  <div>
                                    <h4 className="font-semibold text-foreground">{evt.title}</h4>
                                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1"><Calendar className="w-3 h-3"/> {formatDate(evt.date)}</p>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Badge variant="outline" className="bg-background">{evt.type}</Badge>
                                    <button onClick={() => handleDeleteStage(evt.id)} disabled={busyStageId === evt.id} className="p-1 rounded text-muted-foreground hover:bg-destructive/15 hover:text-destructive transition-colors disabled:opacity-40">
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                                {evt.description && (
                                  <div className="mt-3 pt-3 border-t border-border/50">
                                     <p className="text-sm text-foreground/80 whitespace-pre-wrap">{evt.description}</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                         !isAddingStage && <EmptyState icon={Target} title="No stages logged yet" description="Keep an organized timeline of your application progress. Add an HR call or technical round." />
                      )}
                     </Card>
                </div>
              )}

              {/* ACTIVITY TAB */}
              {activeTab === 'activity' && (
                <div className="space-y-6">
                  <Card padding="none" className="p-6 border-border/50 shadow-sm">
                    <h3 className="text-lg font-semibold text-foreground mb-6 flex items-center gap-2"><MessageSquare className="w-5 h-5 text-muted-foreground" /> Conversation & Activity</h3>

                    <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
                      <AnimatePresence>
                        {comments.map((comment) => (
                          <motion.div key={comment.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group">
                            <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-card bg-primary/20 text-primary text-xs font-bold shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm z-10">
                              {getInitials(comment.user_name)}
                            </div>
                            <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-muted/20 hover:bg-muted/40 transition-colors p-4 rounded-xl border border-border shadow-sm">
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-semibold text-sm text-foreground">{comment.user_name}</span>
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] text-muted-foreground bg-background px-2 py-0.5 rounded-full border border-border">{formatDate(comment.created_at)}</span>
                                  <button onClick={() => handleDeleteComment(comment.id)} disabled={busyCommentId === comment.id} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all disabled:opacity-40"><Trash2 className="w-3.5 h-3.5" /></button>
                                </div>
                              </div>
                              <p className="text-sm text-foreground/90 whitespace-pre-wrap">{comment.text}</p>
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                      {comments.length === 0 && (
                        <div className="text-center py-10 opacity-70">
                          <Activity className="w-8 h-8 mx-auto text-muted-foreground mb-2 opacity-50"/>
                          <p className="text-sm text-muted-foreground italic">No activity logged yet.</p>
                        </div>
                      )}
                    </div>

                    <form onSubmit={handleAddComment} className="mt-8 pt-6 border-t border-border flex gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold shrink-0">{getInitials(user?.name ?? 'Me')}</div>
                      <div className="flex-1 relative">
                        <Textarea placeholder="Add a comment or personal note..." value={newComment} onChange={(e) => setNewComment(e.target.value)} className="min-h-[100px] pb-12 bg-background focus:bg-background transition-colors text-foreground" />
                        <Button type="submit" size="sm" className="absolute bottom-3 right-3" loading={isSavingComment} disabled={!newComment.trim() || isSavingComment} icon={<Send className="w-4 h-4" />}>{isSavingComment ? 'Posting…' : 'Post Note'}</Button>
                      </div>
                    </form>
                  </Card>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <DeleteConfirmModal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} onConfirm={handleDelete} loading={isDeleting} title="Delete Application" description="Are you sure you want to delete this application? All data will be permanently lost." />
    </DashboardLayout>
  );
}

export default function ApplicationDetailPage() {
  return (
    <Suspense fallback={null}>
      <ApplicationDetailPageContent />
    </Suspense>
  );
}