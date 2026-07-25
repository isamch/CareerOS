"use client";
import React, { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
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

import {
  Application,
  ApplicationStatus,
  Comment,
  Event as AppEvent,
  EventType,
  ApplicationContact,
  ContactMethod,
  Company
} from '@/lib/types';
import { mockApplications, mockEvents, mockCompanies, currentUser } from '@/lib/mockData';
import { getInitials, formatDate, formatRelativeDate, generateId } from '@/lib/utils';
import {
  ArrowLeft, Building2, ExternalLink, Calendar, DollarSign,
  FileText, Clock, Plus, X, MessageSquare, Send, Edit2, 
  Trash2, ChevronDown, Users, Activity,
  Globe, Mail, Linkedin, MapPin, Target, Phone, Briefcase, Link as LinkIcon
} from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';

type TabType = 'overview' | 'company' | 'interviews' | 'activity';

const PIPELINE_STEPS = [
  { id: ApplicationStatus.APPLIED, label: 'Applied', color: 'bg-blue-500' },
  { id: ApplicationStatus.INTERVIEW, label: 'Interview', color: 'bg-amber-500' },
  { id: ApplicationStatus.OFFER, label: 'Offer', color: 'bg-purple-500' },
  { id: ApplicationStatus.ACCEPTED, label: 'Accepted', color: 'bg-emerald-500' }
];

// --- Inline Edit Component ---
interface InlineEditProps {
  value: string;
  onSave: (val: string) => void;
  type?: 'text' | 'textarea' | 'select' | 'number' | 'date';
  options?: {label: string, value: string}[];
  placeholder?: string;
  prefixIcon?: React.ReactNode;
  isDark?: boolean;
}
function InlineEdit({ value, onSave, type = 'text', options, placeholder, prefixIcon, isDark = false }: InlineEditProps) {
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
                onClick={() => { setTempValue(''); setIsDropdownOpen(false); setIsEditing(false); }}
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
      {value ? (
        <span className={`text-sm font-medium ${type === 'textarea' ? 'whitespace-pre-wrap' : 'truncate'}`}>{value}</span>
      ) : (
        <span className="text-sm font-medium italic text-muted-foreground opacity-60">{placeholder || 'Click to add...'}</span>
      )}
      <Edit2 className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity ml-auto shrink-0" />
    </div>
  );
}
// ------------------------------

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { isDark } = useTheme();
  const selectStyle = { backgroundColor: isDark ? '#1e293b' : '#f8fafc', color: isDark ? '#f8fafc' : '#0f172a' };
  const dropdownStyle = { backgroundColor: isDark ? '#1e293b' : '#ffffff', boxShadow: isDark ? '0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.4)' : '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)' };
  
  const [app, setApp] = useState<Application | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  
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
    const foundApp = mockApplications.find((a) => a.id === id);
    if (foundApp) {
      setApp(foundApp);
      setComments(foundApp.comments || []);
    }
    
    const events = mockEvents.filter(e => e.application_id === id).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    setAppEvents(events);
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

  if (!app) {
    return (
      <DashboardLayout title="Loading..." subtitle="">
        <div className="flex items-center justify-center h-64">
          <div className="animate-pulse flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-muted-foreground">Loading application details...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const handleUpdateApp = (updates: Partial<Application>) => {
    setApp({ ...app, ...updates, updated_at: new Date().toISOString() });
  };

  const handleStatusChange = (status: ApplicationStatus) => {
    handleUpdateApp({ status });
    setOpenStatusDropdown(false);
  };

  const handleDelete = () => router.push('/applications');

  // Company Handlers
  const handleLinkCompany = () => {
    if (!selectedCompanyId) return;
    const company = mockCompanies.find(c => c.id === selectedCompanyId);
    if (company) {
      handleUpdateApp({ company_id: company.id, company });
    }
    setIsLinkingCompany(false);
  };

  const handleFastAddCompany = () => {
    if (!newCompanyData.name) return;
    const newCompany: Company = {
      id: generateId(),
      name: newCompanyData.name,
      location: newCompanyData.location,
      website: newCompanyData.website,
      industry: 'Unknown',
      user_id: currentUser.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    // In a real app we would save this to backend / global state here.
    // For now we simulate by assigning directly to the application.
    handleUpdateApp({ company_id: newCompany.id, company: newCompany });
    setIsFastAddingCompany(false);
    setIsLinkingCompany(false);
    setNewCompanyData({ name: '', location: '', website: '' });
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

  const handleSaveContact = () => {
    if (!newContactName) return;
    const cleanedMethods = newContactMethods.filter(m => m.value.trim() !== '');
    
    if (editingContactId) {
      handleUpdateApp({
        contacts: app.contacts?.map(c => 
          c.id === editingContactId 
            ? { ...c, name: newContactName, role: newContactRole, methods: cleanedMethods } 
            : c
        )
      });
    } else {
      const contact: ApplicationContact = {
        id: generateId(),
        name: newContactName,
        role: newContactRole,
        methods: cleanedMethods,
        date_contacted: new Date().toISOString()
      };
      handleUpdateApp({ contacts: [...(app.contacts || []), contact] });
    }
    resetContactForm();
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
  const handleAddStage = () => {
    if (!newStage.title || !newStage.date) return;
    const stage: AppEvent = {
      id: generateId(),
      user_id: currentUser.id,
      application_id: app.id,
      title: newStage.title,
      type: newStage.type as EventType,
      date: newStage.date,
      description: newStage.description,
      created_at: new Date().toISOString()
    };
    setAppEvents([...appEvents, stage].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
    setIsAddingStage(false);
    setNewStage({ type: EventType.INTERVIEW });
  };

  // Comments Handlers
  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    const comment: Comment = {
      id: generateId(),
      user_id: currentUser.id,
      user_name: currentUser.name,
      text: newComment,
      created_at: new Date().toISOString()
    };
    setComments([...comments, comment]);
    setNewComment('');
  };
  const handleDeleteComment = (commentId: string) => setComments(comments.filter((c) => c.id !== commentId));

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
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                  <div className="xl:col-span-2 space-y-4">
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
                            <InlineEdit value={app.source || ''} placeholder="URL to job exact post" onSave={(val) => handleUpdateApp({ source: val })} prefixIcon={<ExternalLink className="w-3.5 h-3.5 text-primary" />} />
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
                  </div>
                  
                  <div className="space-y-3">
                    <Card padding="none" className="bg-primary/5 border-primary/20 p-4">
                      <div className="flex items-center gap-3">
                        <Clock className="w-4 h-4 text-primary opacity-80" />
                        <div><p className="text-[11px] font-bold text-primary uppercase leading-tight">Last Updated</p><p className="text-xs font-medium text-foreground/80 leading-tight mt-1">{formatRelativeDate(app.updated_at)}</p></div>
                      </div>
                    </Card>
                    <Card padding="none" className="border-dashed p-4">
                      <h3 className="text-[11px] font-bold text-muted-foreground uppercase mb-2">Workspace Controls</h3>
                      <Button variant="outline" size="sm" className="w-full justify-start text-destructive hover:bg-destructive/15 border-transparent" icon={<Trash2 className="w-4 h-4" />} onClick={() => setIsDeleteModalOpen(true)}>Drop Application</Button>
                    </Card>
                  </div>
                </div>
              )}

              {/* COMPANY TAB */}
              {activeTab === 'company' && (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  <div className="space-y-4">
                    <Card padding="none" className="p-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border pb-3 mb-4 gap-4">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2"><Building2 className="w-4 h-4 text-muted-foreground" /> Company Link</h3>
                        <div className="flex gap-2">
                          {app.company && (
                            <Link href={`/companies/${app.company.id}`}>
                              <Button variant="outline" size="sm" icon={<ExternalLink className="w-4 h-4"/>}>Profile</Button>
                            </Link>
                          )}
                          <Button variant="outline" size="sm" onClick={() => setIsLinkingCompany(!isLinkingCompany)}>
                             {app.company ? 'Change Company' : 'Link Company'}
                          </Button>
                        </div>
                      </div>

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
                                        {selectedCompanyId ? mockCompanies.find(c => c.id === selectedCompanyId)?.name || 'Choose a company...' : 'Choose a company...'}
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
                                        {mockCompanies.map(c => (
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
                        <div className="space-y-4">
                           {app.company.description && <p className="text-sm text-foreground/80">{app.company.description}</p>}
                           <div className="flex flex-wrap gap-4 pt-2">
                             {app.company.location && <Badge variant="outline"><MapPin className="w-3 h-3 mr-1"/> {app.company.location}</Badge>}
                             {app.company.website && <a href={app.company.website} target="_blank" rel="noreferrer" className="inline-flex items-center text-xs font-semibold text-blue-500 hover:underline"><Globe className="w-3 h-3 mr-1"/> Website</a>}
                           </div>
                           <Button variant="ghost" size="sm" className="w-full mt-4 text-xs text-muted-foreground hover:bg-destructive/15 hover:text-destructive" onClick={() => { setApp({...app, company_id: '', company: undefined}); setSelectedCompanyId(''); }}>Unlink Company</Button>
                        </div>
                      ) : (
                        !isLinkingCompany && <EmptyState icon={Building2} title="No Company Linked" description="You haven't linked this application to a company profile. Link one to organize your data." />
                      )}
                    </Card>
                  </div>

                  <div className="space-y-4">
                    <Card padding="none" className="p-5">
                      <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2"><Users className="w-4 h-4 text-muted-foreground" /> People reached out to</h3>
                        <Button size="sm" variant="outline" icon={<Plus className="w-4 h-4"/>} onClick={() => { resetContactForm(); setIsAddingContact(true); }}>Add Contact</Button>
                      </div>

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
                                      <Input placeholder="URL, number, or username..." value={m.value} onChange={(e)=>updateContactMethod(m.id, {value: e.target.value})} className="flex-1" />
                                      {newContactMethods.length > 1 && (
                                        <button onClick={() => removeContactMethod(m.id)} className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/15 rounded-md transition-colors"><X className="w-4 h-4" /></button>
                                      )}
                                   </div>
                                ))}
                               <button onClick={addContactMethodField} className="text-xs text-primary font-medium hover:underline flex items-center gap-1"><Plus className="w-3 h-3"/> Add another method</button>
                            </div>
                            <div className="pt-4 border-t border-border flex justify-end gap-2">
                              <Button variant="outline" onClick={resetContactForm}>Cancel</Button>
                              <Button onClick={handleSaveContact} disabled={!newContactName}>{editingContactId ? 'Save Changes' : 'Save Contact'}</Button>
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
                                <button onClick={() => openEditContact(contact)} className="opacity-0 group-hover:opacity-100 p-1.5 rounded text-muted-foreground hover:bg-primary/10 hover:text-primary transition-all">
                                  <Edit2 className="w-4 h-4" />
                                </button>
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
                         !isAddingContact && <p className="text-sm text-muted-foreground italic text-center py-4">Track the people you network with or apply to directly.</p>
                      )}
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
                             <Button onClick={handleAddStage}>Save Stage Log</Button>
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
                                  <Badge variant="outline" className="bg-background">{evt.type}</Badge>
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
                                  <button onClick={() => handleDeleteComment(comment.id)} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"><Trash2 className="w-3.5 h-3.5" /></button>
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
                      <div className="w-10 h-10 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold shrink-0">{getInitials(currentUser.name)}</div>
                      <div className="flex-1 relative">
                        <Textarea placeholder="Add a comment or personal note..." value={newComment} onChange={(e) => setNewComment(e.target.value)} className="min-h-[100px] pb-12 bg-background focus:bg-background transition-colors text-foreground" />
                        <Button type="submit" size="sm" className="absolute bottom-3 right-3" disabled={!newComment.trim()} icon={<Send className="w-4 h-4" />}>Post Note</Button>
                      </div>
                    </form>
                  </Card>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <DeleteConfirmModal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} onConfirm={handleDelete} title="Delete Application" description="Are you sure you want to delete this application? All data will be permanently lost." />
    </DashboardLayout>
  );
}