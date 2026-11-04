"use client";
import React, { Suspense, useEffect, useState, useRef } from 'react';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';

import { motion, AnimatePresence } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Textarea } from '@/components/ui/Textarea';
import { Input } from '@/components/ui/Input';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { DetailSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { EmptyState } from '@/components/ui/EmptyState';

import {
  Company,
  Comment,
  Application,
  Employee,
  ContactMethod,
  CustomField,
  ApplicationStatus
} from '@/lib/types';
import {
  createComment,
  createCompanyEmployee,
  deleteComment,
  deleteCompany,
  deleteCompanyEmployee,
  getCompany,
  listApplications,
  listComments,
  listCompanyEmployees,
  listCustomFields,
  saveCustomFields,
  updateCompany,
  updateCompanyEmployee
} from '@/lib/data';
import { useAuth } from '@/contexts/AuthContext';
import { getInitials, formatDate, formatRelativeDate, generateId } from '@/lib/utils';
import {
  ArrowLeft, Building2, ExternalLink, Users, Briefcase, 
  MapPin, Target, Send, Activity, Clock, Trash2, Edit2, Plus, X, MessageSquare, Linkedin, Mail, Phone, Link as LinkIcon, Globe, Calendar, ChevronDown
} from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';

type TabType = 'overview' | 'people' | 'applications' | 'activity';

const TAB_IDS: TabType[] = ['overview', 'people', 'applications', 'activity'];

const PIPELINE_STEPS = [
  { id: ApplicationStatus.APPLIED, label: 'Applied', color: 'bg-blue-500' },
  { id: ApplicationStatus.INTERVIEW, label: 'Interview', color: 'bg-amber-500' },
  { id: ApplicationStatus.OFFER, label: 'Offer', color: 'bg-purple-500' },
  { id: ApplicationStatus.ACCEPTED, label: 'Accepted', color: 'bg-emerald-500' },
  { id: ApplicationStatus.REJECTED, label: 'Rejected', color: 'bg-rose-500' }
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
function InlineEdit({ value, onSave, type = 'text', options, placeholder, prefixIcon, isDark }: InlineEditProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [tempValue, setTempValue] = useState(value);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<any>(null);

  useEffect(() => {
    if (isEditing && type !== 'select' && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing, type]);

  useEffect(() => {
    if (type !== 'select') return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
        setIsEditing(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [type]);

  const selectStyle = isDark
    ? { backgroundColor: '#1e293b', color: '#f8fafc', borderColor: '#334155' }
    : { backgroundColor: '#ffffff', color: '#0f172a', borderColor: '#e2e8f0' };

  const dropdownStyle = isDark
    ? { backgroundColor: '#1e293b', borderColor: '#334155', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)' }
    : { backgroundColor: '#ffffff', borderColor: '#e2e8f0', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)' };

  const handleSave = () => {
    setIsEditing(false);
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

  if (isEditing) {
    if (type === 'select' && options) {
      return (
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="w-full h-9 px-3 rounded-md border border-primary/50 text-sm text-left flex items-center justify-between focus:outline-none focus:ring-1 focus:ring-primary transition-all"
            style={selectStyle}
          >
            <div className="flex items-center gap-2">
              {prefixIcon}
              <span className={tempValue ? '' : 'text-muted-foreground'}>{tempValue ? options.find(o => o.value === tempValue)?.label : (placeholder || 'Select...')}</span>
            </div>
            <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
          </button>
          {isDropdownOpen && (
            <div
              className="absolute z-[100] w-full mt-1 rounded-lg border border-border py-1 max-h-48 overflow-y-auto"
              style={dropdownStyle}
            >
              {options.map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => { setTempValue(opt.value); setIsDropdownOpen(false); setIsEditing(false); if (opt.value !== value) onSave(opt.value); }}
                  className={`w-full text-left px-3 py-2 text-sm flex items-center gap-2 transition-colors ${opt.value === tempValue ? 'bg-primary/10 text-primary font-medium' : 'text-foreground hover:bg-primary/10'}`}
                >
                  {opt.label}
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
          className="min-h-[120px] text-sm bg-transparent border-primary/50 focus:border-primary w-full text-foreground"
          placeholder={placeholder}
        />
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

function CompanyDetailPageContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isDark } = useTheme();
  
  const { user } = useAuth();
  const toast = useToast();
  const [company, setCompany] = useState<Company | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [companyApps, setCompanyApps] = useState<Application[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);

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
  
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSavingContact, setIsSavingContact] = useState(false);
  const [isSavingComment, setIsSavingComment] = useState(false);
  const [busyContactId, setBusyContactId] = useState<string | null>(null);
  const [busyCommentId, setBusyCommentId] = useState<string | null>(null);
  const [newComment, setNewComment] = useState('');
  const [isSavingFields, setIsSavingFields] = useState(false);
  const [isAddingField, setIsAddingField] = useState(false);
  const [newFieldKey, setNewFieldKey] = useState('');
  const [newFieldValue, setNewFieldValue] = useState('');

  // Add/Edit Contact State
  const [isAddingContact, setIsAddingContact] = useState(false);
  const [editingContactId, setEditingContactId] = useState<string | null>(null);
  const [newContactName, setNewContactName] = useState('');
  const [newContactRole, setNewContactRole] = useState('');
  const [newContactMethods, setNewContactMethods] = useState<ContactMethod[]>([
    { id: generateId(), type: 'LinkedIn', value: '' }
  ]);
  const [openContactTypeDropdownId, setOpenContactTypeDropdownId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      getCompany(id),
      listCompanyEmployees(id),
      listComments('company', id),
      listApplications(),
      listCustomFields('company', id)
    ])
      .then(([loadedCompany, employees, loadedComments, applications, fields]) => {
        if (cancelled) return;
        if (loadedCompany) {
          setCompany({
            ...loadedCompany,
            custom_fields: fields,
            employees: employees.map((employee) => {
              if (employee.methods && employee.methods.length > 0) return employee;
              const methods: ContactMethod[] = [];
              if (employee.email) methods.push({ id: generateId(), type: 'Email', value: employee.email });
              if (employee.linkedin) methods.push({ id: generateId(), type: 'LinkedIn', value: employee.linkedin });
              return { ...employee, methods };
            })
          });
          setCompanyApps(applications.filter((application) => application.company_id === id));
        }
        setComments(loadedComments);
      })
      .catch((error: unknown) => {
        console.error('Could not load the company', error);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (isLoading) {
    return (
      <DashboardLayout title="Loading..." subtitle="">
        <DetailSkeleton />
      </DashboardLayout>
    );
  }

  if (!company) {
    return (
      <DashboardLayout title="Company Not Found" subtitle="">
        <EmptyState
          icon={Building2}
          title="Company not found"
          description="This company may have been deleted, or it belongs to another account."
        >
          <Button variant="outline" onClick={() => router.push('/companies')}>
            Back to Companies
          </Button>
        </EmptyState>
      </DashboardLayout>
    );
  }

  const handleUpdateCompany = async (updates: Partial<Company>) => {
    const previous = company;
    setCompany({ ...company, ...updates, updated_at: new Date().toISOString() });
    try {
      const patch: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(updates)) {
        if (key === 'employees' || key === 'comments' || key === 'custom_fields') continue;
        patch[key] = value === undefined ? null : value;
      }
      if (Object.keys(patch).length === 0) return;
      const updated = await updateCompany(company.id, patch as never);
      setCompany({ ...updated, employees: company.employees, custom_fields: company.custom_fields });
      toast.success('Changes saved.');
    } catch (error) {
      setCompany(previous);
      toast.error(error instanceof Error ? error.message : 'Could not save the changes');
    }
  };

  const persistCustomFields = async (fields: CustomField[]) => {
    if (!company) return;
    setIsSavingFields(true);
    try {
      const saved = await saveCustomFields('company', company.id, fields);
      setCompany((prev) => (prev ? { ...prev, custom_fields: saved } : prev));
      toast.success('Custom fields saved.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save the custom fields');
    } finally {
      setIsSavingFields(false);
    }
  };

  const handleAddCustomField = async () => {
    if (!company) return;
    const key = newFieldKey.trim();
    if (!key) return;
    await persistCustomFields([
      ...(company.custom_fields ?? []),
      { id: generateId(), key, value: newFieldValue.trim() }
    ]);
    setNewFieldKey('');
    setNewFieldValue('');
    setIsAddingField(false);
  };

  const handleUpdateCustomField = async (fieldId: string, key: string, value: string) => {
    if (!company) return;
    await persistCustomFields(
      (company.custom_fields ?? []).map((field) =>
        field.id === fieldId ? { ...field, key, value } : field
      )
    );
  };

  const handleDeleteCustomField = async (fieldId: string) => {
    if (!company) return;
    await persistCustomFields((company.custom_fields ?? []).filter((field) => field.id !== fieldId));
  };

  const handleDelete = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteCompany(company.id);
      toast.success('Company deleted.');
      router.push('/companies');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the company');
    } finally {
      setIsDeleting(false);
    }
  };

  // Contacts Handlers
  const openEditContact = (emp: Employee) => {
    setEditingContactId(emp.id);
    setNewContactName(emp.name);
    setNewContactRole(emp.role || '');
    setNewContactMethods(emp.methods?.length ? emp.methods : [{ id: generateId(), type: 'LinkedIn', value: '' }]);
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
    if (!newContactName || isSavingContact) return;
    const cleanedMethods = newContactMethods.filter(m => m.value.trim() !== '');
    setIsSavingContact(true);
    try {
      if (editingContactId) {
        const updatedContact = await updateCompanyEmployee(editingContactId, {
          name: newContactName,
          role: newContactRole || undefined,
          methods: cleanedMethods
        });
        setCompany({
          ...company,
          employees: (company.employees ?? []).map(c => c.id === editingContactId ? updatedContact : c)
        });
      } else {
        const contact = await createCompanyEmployee(company.id, {
          name: newContactName,
          role: newContactRole || undefined,
          methods: cleanedMethods
        });
        setCompany({ ...company, employees: [...(company.employees ?? []), contact] });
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
    if (busyContactId) return;
    setBusyContactId(contactId);
    try {
      await deleteCompanyEmployee(contactId);
      setCompany({ ...company, employees: (company.employees ?? []).filter(c => c.id !== contactId) });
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

  const contactSelectStyle = isDark
    ? { backgroundColor: '#1e293b', color: '#f8fafc', borderColor: '#334155' }
    : { backgroundColor: '#ffffff', color: '#0f172a', borderColor: '#e2e8f0' };

  const contactDropdownStyle = isDark
    ? { backgroundColor: '#1e293b', borderColor: '#334155', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)' }
    : { backgroundColor: '#ffffff', borderColor: '#e2e8f0', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)' };

  // Comments Handlers
  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || isSavingComment) return;
    setIsSavingComment(true);
    try {
      const comment = await createComment('company', company.id, newComment.trim(), user?.name ?? 'Me');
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


  const tabs: { id: TabType, label: string, icon: any, count?: number }[] = [
    { id: 'overview', label: 'Company Overview', icon: Building2 },
    { id: 'people', label: 'People / Contacts', icon: Users, count: company.employees?.length || 0 },
    { id: 'applications', label: 'Applications', icon: Target, count: companyApps.length },
    { id: 'activity', label: 'Activity Notes', icon: Activity, count: comments.length }
  ];

  return (
    <DashboardLayout title="Company Directory" subtitle="Inline editable workspace for this organization">
      <div className="space-y-4">
        
        {/* Back Button */}
        <button onClick={() => router.push('/companies')} className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors w-fit">
          <ArrowLeft className="w-4 h-4" /> Back to Companies
        </button>

        {/* Hero Header */}
        <div className="bg-card border border-border rounded-xl px-4 sm:px-6 pt-4 sm:pt-6 pb-6 shadow-sm relative overflow-visible z-[50]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xl shrink-0 shadow-inner border border-primary/20">
                {getInitials(company.name)}
              </div>
              <div className="flex-1 min-w-[200px] max-w-sm">
                <h1 className="text-xl md:text-2xl font-extrabold text-foreground mb-0.5 truncate">
                  <InlineEdit value={company.name} onSave={(val) => handleUpdateCompany({ name: val })} placeholder="Company Name" />
                </h1>
                <div className="flex items-center gap-2 text-muted-foreground text-xs pt-1">
                  {company.industry && (
                    <Badge variant="outline">{company.industry}</Badge>
                  )}
                  {company.location && (
                    <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5"/> {company.location}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
               <Button size="sm" onClick={() => window.open(company.website||'', '_blank')} disabled={!company.website} variant="outline" icon={<ExternalLink className="w-4 h-4"/>}>
                  Visit Website
               </Button>
            </div>
          </div>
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
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
                  <div className="flex flex-col gap-3">
                    <Card padding="none" className="p-4 flex flex-col">
                      <div className="flex items-center justify-between border-b border-border pb-2.5 mb-3">
                        <h3 className="text-[13px] font-bold text-foreground flex items-center gap-2"><Building2 className="w-3.5 h-3.5 text-muted-foreground" /> Company Info</h3>
                      </div>

                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-4">
                          <div className="flex flex-col">
                            <p className="text-[11px] font-semibold text-muted-foreground uppercase mb-1">Company Industry</p>
                            <div className="mt-1"><InlineEdit value={company.industry || ''} onSave={(val) => handleUpdateCompany({ industry: val })} placeholder="e.g. Technology, Health" prefixIcon={<Briefcase className="w-4 h-4 text-primary" />} /></div>
                          </div>
                          <div className="flex flex-col">
                            <p className="text-[11px] font-semibold text-muted-foreground uppercase mb-1">Company Size</p>
                            <div className="mt-1"><InlineEdit type="select" options={[{label:'1-10', value:'1-10'}, {label:'11-50', value:'11-50'}, {label:'51-200', value:'51-200'}, {label:'201-500', value:'201-500'}, {label:'500+', value:'500+'}]} value={company.size || ''} placeholder="Select size" onSave={(val) => handleUpdateCompany({ size: val })} prefixIcon={<Users className="w-4 h-4 text-primary" />} isDark={isDark} /></div>
                          </div>
                          <div className="flex flex-col">
                            <p className="text-[11px] font-semibold text-muted-foreground uppercase mb-1">HQ Location</p>
                            <div className="mt-1"><InlineEdit value={company.location || ''} placeholder="City, Country" onSave={(val) => handleUpdateCompany({ location: val })} prefixIcon={<MapPin className="w-4 h-4 text-primary" />} /></div>
                          </div>
                          <div className="flex flex-col">
                            <p className="text-[11px] font-semibold text-muted-foreground uppercase mb-1">Website URL</p>
                            <div className="mt-1"><InlineEdit value={company.website || ''} placeholder="https://example.com" onSave={(val) => handleUpdateCompany({ website: val })} prefixIcon={<Globe className="w-4 h-4 text-primary" />} /></div>
                          </div>
                          <div className="flex flex-col">
                            <p className="text-[11px] font-semibold text-muted-foreground uppercase mb-1">LinkedIn URL</p>
                            <div className="mt-1"><InlineEdit value={company.linkedin || ''} placeholder="linkedin.com/company/..." onSave={(val) => handleUpdateCompany({ linkedin: val })} prefixIcon={<Linkedin className="w-4 h-4 text-primary" />} /></div>
                          </div>
                          <div className="flex flex-col">
                            <p className="text-[11px] font-semibold text-muted-foreground uppercase mb-1">Contact Email</p>
                            <div className="mt-1"><InlineEdit value={company.email || ''} placeholder="contact@company.com" onSave={(val) => handleUpdateCompany({ email: val })} prefixIcon={<Mail className="w-4 h-4 text-primary" />} /></div>
                          </div>
                          <div className="flex flex-col">
                            <p className="text-[11px] font-semibold text-muted-foreground uppercase mb-1">Phone Number</p>
                            <div className="mt-1"><InlineEdit value={company.phone || ''} placeholder="+1 234 567 890" onSave={(val) => handleUpdateCompany({ phone: val })} prefixIcon={<Phone className="w-4 h-4 text-primary" />} /></div>
                          </div>
                        </div>
                        
                        <div className="pt-3 border-t border-border">
                          <p className="text-xs font-medium text-muted-foreground uppercase mb-2">Company Description / Notes</p>
                          <div className="bg-muted/10 p-2.5 rounded-lg text-foreground/90">
                            <InlineEdit type="textarea" value={company.description || company.notes || ''} placeholder="Paste company description or research notes here..." onSave={(val) => handleUpdateCompany({ description: val, notes: val })} />
                          </div>
                        </div>
                      </div>
                    </Card>
                  </div>

                  <div className="flex flex-col gap-3">
                    <Card padding="none" className="p-4 flex flex-col bg-primary/5 border-primary/20">
                      <div className="flex items-center gap-3">
                        <Clock className="w-8 h-8 text-primary opacity-80 shrink-0" />
                        <div>
                          <p className="text-[11px] font-semibold text-primary uppercase">Last Updated</p>
                          <p className="text-lg font-bold">{formatRelativeDate(company.updated_at)}</p>
                        </div>
                      </div>
                    </Card>

                    <Card padding="none" className="p-4 flex flex-col">
                      <div className="flex items-center justify-between border-b border-border pb-2.5 mb-3">
                        <h3 className="text-[13px] font-bold text-foreground flex items-center gap-2">
                          <Plus className="w-3.5 h-3.5 text-muted-foreground" /> Custom Fields
                        </h3>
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
                        {(company.custom_fields ?? []).map((field) => (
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
                          <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
                            <div className="mb-2 flex items-center justify-between gap-2">
                              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">New Custom Field</p>
                              <span className="text-[10px] text-muted-foreground">Enter to add</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="min-w-0 flex-1">
                                <Input
                                  autoFocus
                                  type="text"
                                  aria-label="Custom field name"
                                  placeholder="Field name"
                                  value={newFieldKey}
                                  onChange={(e) => setNewFieldKey(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') { e.preventDefault(); handleAddCustomField(); }
                                    if (e.key === 'Escape') { setIsAddingField(false); setNewFieldKey(''); setNewFieldValue(''); }
                                  }}
                                  className="h-9 rounded-lg bg-background text-sm"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <Input
                                  type="text"
                                  aria-label="Custom field value"
                                  placeholder="Value"
                                  value={newFieldValue}
                                  onChange={(e) => setNewFieldValue(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') { e.preventDefault(); handleAddCustomField(); }
                                    if (e.key === 'Escape') { setIsAddingField(false); setNewFieldKey(''); setNewFieldValue(''); }
                                  }}
                                  className="h-9 rounded-lg bg-background text-sm"
                                />
                              </div>
                              <Button
                                type="button"
                                size="sm"
                                className="h-9 shrink-0"
                                onClick={handleAddCustomField}
                                disabled={!newFieldKey.trim() || isSavingFields}
                              >
                                Add
                              </Button>
                              <button
                                type="button"
                                aria-label="Cancel new field"
                                onClick={() => { setIsAddingField(false); setNewFieldKey(''); setNewFieldValue(''); }}
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        )}

                        {!isAddingField && (company.custom_fields ?? []).length === 0 && (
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

                    <Card padding="none" className="p-4 flex flex-col border-dashed">
                      <div className="border-b border-border pb-2.5 mb-3">
                        <h3 className="text-[11px] font-semibold text-muted-foreground uppercase">Workspace Controls</h3>
                      </div>
                      <p className="text-xs text-muted-foreground">Manage this company workspace.</p>
                      <Button variant="outline" className="mt-3 w-full justify-start text-destructive hover:bg-destructive/15 border-transparent" icon={<Trash2 className="w-4 h-4" />} onClick={() => setIsDeleteModalOpen(true)}>Delete Company</Button>
                    </Card>
                  </div>
                </div>
              )}

              {/* PEOPLE TAB */}
              {activeTab === 'people' && (
                <div className="space-y-4">
                  <Card padding="none" className="p-5">
                      <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2"><Users className="w-4 h-4 text-muted-foreground" /> People & Contacts working here</h3>
                        <Button size="sm" variant="outline" icon={<Plus className="w-4 h-4"/>} onClick={() => { resetContactForm(); setIsAddingContact(true); }}>Add Contact</Button>
                      </div>

                      {isAddingContact && (
                         <div className="mb-4 p-4 bg-card border border-border rounded-xl shadow-sm space-y-3">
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
                                      <div className="relative w-[140px] shrink-0" onClick={(e) => e.stopPropagation()}>
                                        <button
                                          type="button"
                                          onClick={() => setOpenContactTypeDropdownId(openContactTypeDropdownId === m.id ? null : m.id)}
                                          className="w-full h-10 px-3 rounded-md border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-1 focus:ring-primary transition-all"
                                          style={contactSelectStyle}
                                        >
                                          <span>{m.type}</span>
                                          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${openContactTypeDropdownId === m.id ? 'rotate-180' : ''}`} />
                                        </button>
                                        {openContactTypeDropdownId === m.id && (
                                          <div className="absolute z-[150] w-full mt-1 rounded-lg border border-border py-1" style={contactDropdownStyle}>
                                            {['LinkedIn', 'Email', 'WhatsApp', 'Phone', 'Other'].map(t => (
                                              <button key={t} type="button" onClick={() => { updateContactMethod(m.id, { type: t }); setOpenContactTypeDropdownId(null); }}
                                                className={`w-full text-left px-3 py-2 text-sm flex items-center gap-2 transition-colors ${t === m.type ? 'bg-primary/10 text-primary font-medium' : 'text-foreground hover:bg-primary/10'}`}>
                                                {t}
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
                              <Button variant="outline" onClick={resetContactForm}>Cancel</Button>
                              <Button onClick={handleSaveContact} loading={isSavingContact} disabled={!newContactName || isSavingContact}>{isSavingContact ? 'Saving…' : editingContactId ? 'Save Changes' : 'Save Contact'}</Button>
                            </div>
                         </div>
                      )}

                      {company.employees && company.employees.length > 0 ? (
                        <div className="space-y-3">
                          {company.employees.map(contact => (
                            <div key={contact.id} className="p-3 border border-border bg-muted/10 rounded-xl hover:border-primary/30 transition-colors group">
                              <div className="flex justify-between items-start mb-3">
                                <div>
                                  <p className="font-semibold text-foreground text-sm">{contact.name}</p>
                                  {contact.role && <p className="text-xs text-muted-foreground">{contact.role}</p>}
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
                         !isAddingContact && <EmptyState icon={Users} title="No Employees Added" description="Keep track of people who work here for networking and referrals." />
                      )}
                  </Card>
                </div>
              )}

              {/* APPLICATIONS TAB */}
              {activeTab === 'applications' && (
                 <div>
                   <Card padding="none" className="p-5">
                     <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
                        <h3 className="text-sm font-bold text-foreground flex items-center gap-2"><Target className="w-4 h-4 text-muted-foreground" /> Tracked Applications</h3>
                        <Button size="sm" icon={<Plus className="w-4 h-4"/>} onClick={() => router.push('/applications')}>New Application</Button>
                      </div>

                      {companyApps.length > 0 ? (
                        <div className="space-y-3">
                          {companyApps.map(a => {
                             const step = PIPELINE_STEPS.find(s => s.id === a.status);
                             return (
                               <div key={a.id} onClick={() => router.push(`/applications/${a.id}`)} className="flex items-center justify-between p-3 bg-muted/10 border border-border rounded-xl cursor-pointer hover:bg-muted/50 transition-colors">
                                 <div>
                                   <p className="font-semibold text-sm">{a.position}</p>
                                   <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1"><Calendar className="w-3 h-3"/> {formatDate(a.applied_at)}</p>
                                 </div>
                                 <Badge variant="outline" className={step?.color ? `${step.color} bg-opacity-10 text-foreground` : ''}>{a.status}</Badge>
                               </div>
                             )
                          })}
                        </div>
                      ) : (
                        <EmptyState icon={Target} title="No Applications" description={`You haven't tracked any job applications for ${company.name} yet.`} />
                      )}
                   </Card>
                 </div>
              )}

              {/* ACTIVITY TAB */}
              {activeTab === 'activity' && (
                <div className="space-y-4">
                  <Card padding="none" className="p-5 border-border/50 shadow-sm">
                    <h3 className="text-sm font-bold text-foreground mb-4 flex items-center gap-2"><MessageSquare className="w-4 h-4 text-muted-foreground" /> Conversation & Activity Notes</h3>

                    <div className="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
                      <AnimatePresence>
                        {comments.map((comment) => (
                          <motion.div key={comment.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group">
                            <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-card bg-primary/20 text-primary text-xs font-bold shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm z-10">
                              {getInitials(comment.user_name)}
                            </div>
                            <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-muted/20 hover:bg-muted/40 transition-colors p-3 rounded-xl border border-border shadow-sm">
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
                          <p className="text-sm text-muted-foreground italic">No company notes or activities logged yet.</p>
                        </div>
                      )}
                    </div>

                    <form onSubmit={handleAddComment} className="mt-5 pt-4 border-t border-border flex gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold shrink-0">{getInitials(user?.name ?? 'Me')}</div>
                      <div className="flex-1 relative">
                        <Textarea placeholder="Add a research note, event, or comment..." value={newComment} onChange={(e) => setNewComment(e.target.value)} className="min-h-[100px] pb-12 bg-background focus:bg-background transition-colors text-foreground" />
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

      <DeleteConfirmModal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} onConfirm={handleDelete} loading={isDeleting} title="Delete Company" description="Are you sure you want to delete this company?" />
    </DashboardLayout>
  );
}

export default function CompanyDetailPage() {
  return (
    <Suspense fallback={null}>
      <CompanyDetailPageContent />
    </Suspense>
  );
}