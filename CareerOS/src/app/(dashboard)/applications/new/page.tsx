"use client";

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Card } from '@/components/ui/Card';
import Link from 'next/link';
import { ArrowLeft, Save, Building2, Briefcase, MapPin, Link as LinkIcon, DollarSign, Calendar, Target, Globe, ChevronDown, FileText, Plus, X } from 'lucide-react';
import { ApplicationStatus, type CustomField } from '@/lib/types';
import { createApplication, createCompany, listCompanies, listCVs, saveCustomFields } from '@/lib/data';
import { useAsyncData } from '@/lib/hooks/useAsyncData';
import { generateId, getInitials } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import { useTheme } from '@/contexts/ThemeContext';

const STATUS_CONFIG = {
  [ApplicationStatus.APPLIED]: { color: 'bg-blue-500', label: 'Applied' },
  [ApplicationStatus.INTERVIEW]: { color: 'bg-amber-500', label: 'Interviewing' },
  [ApplicationStatus.OFFER]: { color: 'bg-purple-500', label: 'Offer' },
  [ApplicationStatus.ACCEPTED]: { color: 'bg-emerald-500', label: 'Accepted' },
  [ApplicationStatus.REJECTED]: { color: 'bg-rose-500', label: 'Rejected' },
};

const SOURCES = ['LinkedIn', 'Indeed', 'Glassdoor', 'Company Website', 'Referral', 'Direct'];
const WORK_MODELS = ['Remote', 'Hybrid', 'On-site'];

export default function NewApplicationPage() {
  const router = useRouter();
  const { isDark } = useTheme();
  const toast = useToast();
  const selectStyle = { backgroundColor: isDark ? '#1e293b' : '#f8fafc', color: isDark ? '#f8fafc' : '#0f172a' };
  const { data: companiesData, loading: companiesLoading } = useAsyncData(() => listCompanies(), []);
  const companies = companiesData ?? [];
  const { data: cvsData, loading: cvsLoading } = useAsyncData(() => listCVs(), []);
  const cvs = cvsData ?? [];
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'core' | 'details' | 'context'>('core');
  
  // Dropdown states
  const [isCompanyDropdownOpen, setIsCompanyDropdownOpen] = useState(false);
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
  const [isWorkModelDropdownOpen, setIsWorkModelDropdownOpen] = useState(false);
  const [isDateDropdownOpen, setIsDateDropdownOpen] = useState(false);
  const [isCvDropdownOpen, setIsCvDropdownOpen] = useState(false);
  const [dateCalendarDate, setDateCalendarDate] = useState(new Date());
  const companyDropdownRef = useRef<HTMLDivElement>(null);
  const statusDropdownRef = useRef<HTMLDivElement>(null);
  const workModelDropdownRef = useRef<HTMLDivElement>(null);
  const dateDropdownRef = useRef<HTMLDivElement>(null);
  const cvDropdownRef = useRef<HTMLDivElement>(null);
  
  // Base Form Data
  const [position, setPosition] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [status, setStatus] = useState<ApplicationStatus>(ApplicationStatus.APPLIED);
  
  // Detailed Fields
  const [source, setSource] = useState('');
  const [workModel, setWorkModel] = useState('');
  const [salaryRange, setSalaryRange] = useState('');
  const [appliedDate, setAppliedDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [cvId, setCvId] = useState('');

  // Custom Fields
  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const addCustomField = () => {
    setCustomFields((prev) => [...prev, { id: generateId(), key: '', value: '' }]);
  };
  const updateCustomField = (id: string, key: string, value: string) => {
    setCustomFields((prev) => prev.map((field) => (field.id === id ? { ...field, key, value } : field)));
  };
  const removeCustomField = (id: string) => {
    setCustomFields((prev) => prev.filter((field) => field.id !== id));
  };

  // New Company Data
  const [newCompanyData, setNewCompanyData] = useState({ name: '', location: '', website: '' });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (companyDropdownRef.current && !companyDropdownRef.current.contains(e.target as Node)) {
        setIsCompanyDropdownOpen(false);
      }
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(e.target as Node)) {
        setIsStatusDropdownOpen(false);
      }
      if (workModelDropdownRef.current && !workModelDropdownRef.current.contains(e.target as Node)) {
        setIsWorkModelDropdownOpen(false);
      }
      if (dateDropdownRef.current && !dateDropdownRef.current.contains(e.target as Node)) {
        setIsDateDropdownOpen(false);
      }
      if (cvDropdownRef.current && !cvDropdownRef.current.contains(e.target as Node)) {
        setIsCvDropdownOpen(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    if (!position.trim() || !companyId) {
      toast.error('Please fill in the position title and company.');
      return;
    }

    setIsSaving(true);
    try {
      let finalCompanyId = companyId;

      if (finalCompanyId === 'new') {
        const newCompany = await createCompany({
          name: newCompanyData.name || 'Unknown Company',
          location: newCompanyData.location || null,
          website: newCompanyData.website || null
        });
        finalCompanyId = newCompany.id;
      } else if (finalCompanyId === 'unknown') {
        const existing = companies.find((company) => company.name === 'Unknown Company');
        const unknownCompany = existing ?? (await createCompany({ name: 'Unknown Company' }));
        finalCompanyId = unknownCompany.id;
      }

      const created = await createApplication({
        company_id: finalCompanyId,
        position: position.trim(),
        status,
        source: source.trim() || null,
        work_model: workModel || null,
        salary_range: salaryRange.trim() || null,
        applied_at: new Date(`${appliedDate}T12:00:00`).toISOString(),
        notes: notes.trim() || null,
        job_description: jobDescription.trim() || null,
        cv_id: cvId || null
      });

      const fieldsToSave = customFields.filter((field) => field.key.trim());
      if (fieldsToSave.length > 0) {
        await saveCustomFields(
          'application',
          created.id,
          fieldsToSave.map((field) => ({
            ...field,
            key: field.key.trim(),
            value: field.value.trim()
          }))
        );
      }

      toast.success('Application created successfully.');
      router.push(`/applications/${created.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create the application');
    } finally {
      setIsSaving(false);
    }
  };

  const getCompanyPreviewName = () => {
    if (companyId === 'new') return newCompanyData.name || 'New Company';
    if (companyId === 'unknown') return 'Unknown Company';
    if (companyId) return companies.find(c => c.id === companyId)?.name || 'Unknown';
    return 'Company Name';
  };

  const tabs = [
    { id: 'core' as const, label: 'Core Information', icon: Briefcase },
    { id: 'details' as const, label: 'Application Details', icon: LinkIcon },
    { id: 'context' as const, label: 'Context & Requirements', icon: MapPin },
  ];

  return (
    <DashboardLayout title="New Application" subtitle="Record full details of your new job opportunity">
      <div className="space-y-6">
        
        <div className="flex items-center justify-between">
          <button 
            type="button"
            onClick={() => router.push('/applications')} 
            className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors w-fit"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Applications
          </button>
          
          <div className="flex items-center gap-3">
            <Button variant="ghost" type="button" onClick={() => router.push('/applications')} disabled={isSaving}>Cancel</Button>
            <Button
              type="submit"
              form="new-app-form"
              icon={<Save className="w-4 h-4" />}
              loading={isSaving}
              disabled={!position || !companyId || isSaving}>
              {isSaving ? 'Saving…' : 'Save Application'}
            </Button>
          </div>
        </div>

        {/* Dynamic Hero Preview */}
        <div className="bg-card border border-border rounded-xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-2xl shrink-0 shadow-inner border border-primary/20">
                {companyId ? getInitials(getCompanyPreviewName()) : <Building2 className="w-8 h-8 opacity-50" />}
              </div>
              <div className="flex-1 min-w-[250px]">
                <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-1 truncate">
                  {position || 'New Application'}
                </h1>
                <div className="flex items-center gap-3 text-muted-foreground text-sm pt-1">
                  <span className="flex items-center gap-1.5"><Building2 className="w-4 h-4" /> {getCompanyPreviewName()}</span>
                  <Badge variant="outline" className={`${STATUS_CONFIG[status].color} bg-opacity-10 opacity-80`}>{STATUS_CONFIG[status].label}</Badge>
                </div>
              </div>
            </div>
          </div>
        </div>

        <form id="new-app-form" onSubmit={handleSubmit} className="space-y-6">
          
          {/* Tabs Navigation */}
          <div className="flex overflow-x-auto hide-scrollbar border-b border-border">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
                }`}
              >
                <tab.icon className="w-4 h-4" /> {tab.label}
              </button>
            ))}
          </div>

          <div className="min-h-[300px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {/* TAB 1: Core Information */}
                {activeTab === 'core' && (
                  <div className="space-y-6">
                    <Card padding="lg" className={`border-border grid grid-cols-1 md:grid-cols-2 gap-6 relative overflow-visible ${(isCompanyDropdownOpen || isStatusDropdownOpen) ? 'z-[90]' : ''}`}>
                      <div className="col-span-1 md:col-span-2 space-y-1.5">
                        <label className="block text-sm font-medium leading-5 text-foreground">Position Title *</label>
                        <Input
                          placeholder="e.g. Senior Frontend Engineer"
                          value={position}
                          onChange={(e) => setPosition(e.target.value)}
                          required
                          className="text-lg font-medium h-12"
                        />
                      </div>

                      <div className="space-y-1.5 z-10" ref={companyDropdownRef}>
                        <label className="block text-sm font-medium leading-5 text-foreground">Company *</label>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => {
                              setIsCompanyDropdownOpen(!isCompanyDropdownOpen);
                              setIsStatusDropdownOpen(false);
                              setIsWorkModelDropdownOpen(false);
                            }}
                            className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary hover:border-primary/40 transition-all"
                            style={selectStyle}
                          >
                            <span className={!companyId ? 'text-muted-foreground' : ''}>
                              {companyId === 'new'
                                ? '+ Fast Add New Company'
                                : companyId === 'unknown'
                                ? 'Unknown Company'
                                : companiesLoading
                                ? 'Loading companies…'
                                : companies.find(c => c.id === companyId)?.name || 'Select Company'}
                            </span>
                            <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isCompanyDropdownOpen ? 'rotate-180' : ''}`} />
                          </button>

                          {isCompanyDropdownOpen && (
                            <div
                              className="absolute z-[100] w-full mt-1 rounded-lg border border-border shadow-xl py-1"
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
                                    setCompanyId(c.id);
                                    setIsCompanyDropdownOpen(false);
                                  }}
                                  className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors flex items-center gap-2"
                                  style={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                                >
                                  <div className="w-6 h-6 rounded bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold shrink-0">
                                    {c.name.charAt(0)}
                                  </div>
                                  {c.name}
                                  {companyId === c.id && <span className="ml-auto text-xs text-primary">✓</span>}
                                </button>
                              ))}
                              <div className="border-t border-border my-1" />
                              <div className="px-2 py-1.5">
                                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Other Options</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setCompanyId('unknown');
                                  setIsCompanyDropdownOpen(false);
                                }}
                                className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors"
                                style={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                              >
                                Unknown Company
                                {companyId === 'unknown' && <span className="ml-auto text-xs text-primary">✓</span>}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setCompanyId('new');
                                  setIsCompanyDropdownOpen(false);
                                }}
                                className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors text-primary font-medium"
                              >
                                + Fast Add New Company
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1.5 z-10" ref={statusDropdownRef}>
                        <label className="block text-sm font-medium leading-5 text-foreground">Current Status *</label>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => {
                              setIsStatusDropdownOpen(!isStatusDropdownOpen);
                              setIsCompanyDropdownOpen(false);
                              setIsWorkModelDropdownOpen(false);
                            }}
                            className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary hover:border-primary/40 transition-all"
                            style={selectStyle}
                          >
                            <div className="flex items-center gap-2">
                              <span className={`w-2 h-2 rounded-full shrink-0 ${STATUS_CONFIG[status]?.color}`} />
                              <span>{STATUS_CONFIG[status]?.label}</span>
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
                                    setStatus(key as ApplicationStatus);
                                    setIsStatusDropdownOpen(false);
                                  }}
                                  className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors flex items-center gap-2"
                                  style={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                                >
                                  <span className={`w-2 h-2 rounded-full shrink-0 ${config.color}`} />
                                  {config.label}
                                  {status === key && <span className="ml-auto text-xs text-primary">✓</span>}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Dynamic Company Details if 'new' */}
                      <AnimatePresence>
                        {companyId === 'new' && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="col-span-1 md:col-span-2 bg-muted/20 p-5 rounded-xl border border-border space-y-4 shadow-inner"
                          >
                            <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                              <Target className="w-4 h-4 text-primary" /> Core Company Info
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <Input 
                                placeholder="Company Name *" 
                                value={newCompanyData.name} 
                                onChange={e => setNewCompanyData({...newCompanyData, name: e.target.value})} 
                                required 
                              />
                              <Input
                                icon={Globe}
                                placeholder="Website URL"
                                value={newCompanyData.website}
                                onChange={e => setNewCompanyData({...newCompanyData, website: e.target.value})}
                              />
                              <div className="md:col-span-2">
                                <Input
                                  icon={MapPin}
                                  placeholder="Location (City, Country)"
                                  value={newCompanyData.location}
                                  onChange={e => setNewCompanyData({...newCompanyData, location: e.target.value})}
                                />
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </Card>
                    
                    <div className="flex justify-end p-2 pb-8">
                      <Button type="button" onClick={() => setActiveTab('details')} className="w-fit">Continue to Details →</Button>
                    </div>
                  </div>
                )}

                {/* TAB 2: Application Details */}
                {activeTab === 'details' && (
                  <div className="space-y-6">
                    <Card padding="lg" className={`border-border grid grid-cols-1 sm:grid-cols-2 gap-6 relative overflow-visible ${isWorkModelDropdownOpen || isCvDropdownOpen ? 'z-[90]' : ''}`}>
                      <div className="space-y-1.5">
                        <label className="block text-sm font-medium leading-5 text-foreground">Source</label>
                        <Input
                          placeholder="e.g. LinkedIn"
                          value={source}
                          onChange={e => setSource(e.target.value)}
                          // Note: standard Input doesn't support 'list' prop directly yet, 
                          // but it passes ...props to the input element
                          autoComplete="off"
                          {...({ list: "sources" } as any)}
                        />
                        <datalist id="sources">
                          {SOURCES.map(s => <option key={s} value={s} />)}
                        </datalist>
                      </div>

                      <div className={`space-y-1.5 relative ${isWorkModelDropdownOpen ? 'z-[80]' : ''}`} ref={workModelDropdownRef}>
                        <label className="block text-sm font-medium leading-5 text-foreground">Work Model</label>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => {
                              setIsWorkModelDropdownOpen(!isWorkModelDropdownOpen);
                              setIsCompanyDropdownOpen(false);
                              setIsStatusDropdownOpen(false);
                            }}
                            className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary hover:border-primary/40 transition-all"
                            style={selectStyle}
                          >
                            <span className={!workModel ? 'text-muted-foreground' : ''}>
                              {workModel || 'Not Specified'}
                            </span>
                            <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isWorkModelDropdownOpen ? 'rotate-180' : ''}`} />
                          </button>

                          {isWorkModelDropdownOpen && (
                            <div
                              className="absolute z-[100] w-full mt-1 rounded-lg border border-border shadow-lg py-1"
                              style={{ backgroundColor: isDark ? '#1e293b' : '#ffffff' }}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setWorkModel('');
                                  setIsWorkModelDropdownOpen(false);
                                }}
                                className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors text-muted-foreground"
                                style={{ color: isDark ? '#94a3b8' : '#64748b' }}
                              >
                                Not Specified
                                {!workModel && <span className="ml-auto text-xs text-primary">✓</span>}
                              </button>
                              <div className="border-t border-border my-1" />
                              {WORK_MODELS.map((model) => (
                                <button
                                  key={model}
                                  type="button"
                                  onClick={() => {
                                    setWorkModel(model);
                                    setIsWorkModelDropdownOpen(false);
                                  }}
                                  className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors flex items-center gap-2"
                                  style={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                                >
                                  {model === 'Remote' && <Globe className="w-4 h-4 text-muted-foreground shrink-0" />}
                                  {model === 'Hybrid' && <Building2 className="w-4 h-4 text-muted-foreground shrink-0" />}
                                  {model === 'On-site' && <MapPin className="w-4 h-4 text-muted-foreground shrink-0" />}
                                  {model}
                                  {workModel === model && <span className="ml-auto text-xs text-primary">✓</span>}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="col-span-1 space-y-1.5 relative">
                        <label className="block text-sm font-medium leading-5 text-foreground">Estimated Salary</label>
                        <Input
                          icon={DollarSign}
                          value={salaryRange}
                          onChange={e => setSalaryRange(e.target.value)}
                          placeholder="$100k - $140k"
                        />
                      </div>

                      <div className="col-span-1 space-y-1.5 relative z-10" ref={dateDropdownRef}>
                        <label className="block text-sm font-medium leading-5 text-foreground">Date Applied</label>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => {
                              setIsDateDropdownOpen(!isDateDropdownOpen);
                              setIsCompanyDropdownOpen(false);
                              setIsStatusDropdownOpen(false);
                              setIsWorkModelDropdownOpen(false);
                            }}
                            className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary hover:border-primary/40 transition-all"
                            style={selectStyle}
                          >
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
                              <span>{appliedDate ? new Date(appliedDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Select date'}</span>
                            </div>
                            <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isDateDropdownOpen ? 'rotate-180' : ''}`} />
                          </button>

                          {isDateDropdownOpen && (
                            <div
                              className="absolute z-[100] w-[280px] mt-1 rounded-lg border border-border shadow-xl p-3"
                              style={{ backgroundColor: isDark ? '#1e293b' : '#ffffff', boxShadow: isDark ? '0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.4)' : '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)' }}
                            >
                              {/* Month Navigation */}
                              <div className="flex items-center justify-between mb-3">
                                <button
                                  type="button"
                                  onClick={() => setDateCalendarDate(new Date(dateCalendarDate.getFullYear(), dateCalendarDate.getMonth() - 1, 1))}
                                  className="p-1 rounded hover:bg-primary/10 transition-colors"
                                >
                                  <ChevronDown className="w-4 h-4 text-muted-foreground rotate-90" />
                                </button>
                                <span className="text-sm font-semibold text-foreground">
                                  {dateCalendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setDateCalendarDate(new Date(dateCalendarDate.getFullYear(), dateCalendarDate.getMonth() + 1, 1))}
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
                                  const year = dateCalendarDate.getFullYear();
                                  const month = dateCalendarDate.getMonth();
                                  const firstDay = new Date(year, month, 1).getDay();
                                  const daysInMonth = new Date(year, month + 1, 0).getDate();
                                  const daysInPrevMonth = new Date(year, month, 0).getDate();
                                  const today = new Date();
                                  const cells: React.ReactNode[] = [];

                                  // Previous month days
                                  for (let i = 0; i < firstDay; i++) {
                                    const day = daysInPrevMonth - firstDay + i + 1;
                                    cells.push(
                                      <button key={`prev-${i}`} type="button" className="w-8 h-8 text-xs rounded-md text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => { const d = new Date(year, month - 1, day); setDateCalendarDate(d); }}>
                                        {day}
                                      </button>
                                    );
                                  }

                                  // Current month days
                                  for (let day = 1; day <= daysInMonth; day++) {
                                    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                                    const isSelected = appliedDate === dateStr;
                                    const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
                                    cells.push(
                                      <button
                                        key={`current-${day}`}
                                        type="button"
                                        onClick={() => { setAppliedDate(dateStr); setIsDateDropdownOpen(false); }}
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

                                  // Next month days
                                  const remaining = 42 - cells.length;
                                  for (let i = 1; i <= remaining; i++) {
                                    cells.push(
                                      <button key={`next-${i}`} type="button" className="w-8 h-8 text-xs rounded-md text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => { const d = new Date(year, month + 1, i); setDateCalendarDate(d); }}>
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
                                    const tz = today.getTimezoneOffset() * 60000;
                                    setAppliedDate(new Date(today.getTime() - tz).toISOString().split('T')[0]);
                                    setIsDateDropdownOpen(false);
                                  }}
                                  className="text-xs text-primary hover:underline font-medium"
                                >
                                  Today
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="col-span-1 sm:col-span-2 space-y-1.5 relative" ref={cvDropdownRef}>
                        <label className="block text-sm font-medium leading-5 text-foreground">CV Used (Optional)</label>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => {
                              setIsCvDropdownOpen(!isCvDropdownOpen);
                              setIsCompanyDropdownOpen(false);
                              setIsStatusDropdownOpen(false);
                              setIsWorkModelDropdownOpen(false);
                              setIsDateDropdownOpen(false);
                            }}
                            className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary hover:border-primary/40 transition-all"
                            style={selectStyle}
                          >
                            <span className={`flex items-center gap-2 ${!cvId ? 'text-muted-foreground' : ''}`}>
                              <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                              {cvsLoading ? 'Loading CVs…' : cvId ? cvs.find((cv) => cv.id === cvId)?.name || 'Selected CV' : 'None selected'}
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
                                  setCvId('');
                                  setIsCvDropdownOpen(false);
                                }}
                                className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors text-muted-foreground flex items-center"
                                style={{ color: isDark ? '#94a3b8' : '#64748b' }}
                              >
                                None selected
                                {!cvId && <span className="ml-auto text-xs text-primary">✓</span>}
                              </button>
                              {cvs.length > 0 && <div className="border-t border-border my-1" />}
                              {cvs.map((cv) => (
                                <button
                                  key={cv.id}
                                  type="button"
                                  onClick={() => {
                                    setCvId(cv.id);
                                    setIsCvDropdownOpen(false);
                                  }}
                                  className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors flex items-center gap-2"
                                  style={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                                >
                                  <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                                  <span className="truncate">{cv.name}</span>
                                  {cvId === cv.id && <span className="ml-auto text-xs text-primary">✓</span>}
                                </button>
                              ))}
                              {cvs.length === 0 && (
                                <div className="px-3 py-2 text-xs text-muted-foreground">
                                  No CVs uploaded yet.{' '}
                                  <Link href="/cvs/new" className="text-primary hover:underline font-medium">
                                    Upload one
                                  </Link>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Link the resume version you submitted with this application.
                        </p>
                      </div>
                    </Card>

                    <div className="flex justify-end gap-3 p-2 pb-8">
                      <Button type="button" variant="outline" onClick={() => setActiveTab('core')} className="w-fit">← Back</Button>
                      <Button type="button" onClick={() => setActiveTab('context')} className="w-fit">Continue to Context →</Button>
                    </div>
                  </div>
                )}

                {/* TAB 3: Context & Requirements */}
                {activeTab === 'context' && (
                  <div className="space-y-6">
                    <Card padding="lg" className="border-border grid grid-cols-1 md:grid-cols-2 gap-6 relative overflow-visible">
                      <div className="space-y-1.5">
                        <label className="block text-sm font-medium leading-5 text-foreground">Job Description (Optional)</label>
                        <Textarea 
                          placeholder="Paste the full job description here..."
                          value={jobDescription}
                          onChange={e => setJobDescription(e.target.value)}
                          className="min-h-[350px] bg-transparent focus:bg-background transition-colors resize-y text-foreground shadow-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-sm font-medium leading-5 text-foreground">Initial Research Notes (Optional)</label>
                        <Textarea 
                          placeholder="Any crucial insights, referral details, or company tech stack notes..."
                          value={notes}
                          onChange={e => setNotes(e.target.value)}
                          className="min-h-[350px] bg-transparent focus:bg-background transition-colors resize-y text-foreground shadow-sm"
                        />
                      </div>
                    </Card>

                    <Card padding="lg" className="border-border space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                            <Plus className="w-4 h-4 text-primary" /> Custom Fields
                          </h3>
                          <p className="text-xs text-muted-foreground mt-1">
                            Track anything extra — referral contact, recruiter name, interview round, portfolio link…
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={addCustomField}
                          icon={<Plus className="w-3.5 h-3.5" />}
                        >
                          Add Field
                        </Button>
                      </div>

                      {customFields.length === 0 ? (
                        <button
                          type="button"
                          onClick={addCustomField}
                          className="w-full rounded-xl border border-dashed border-border px-4 py-6 text-sm text-muted-foreground hover:border-primary/40 hover:text-foreground hover:bg-muted/20 transition-colors"
                        >
                          No custom fields added yet — click to add your first one.
                        </button>
                      ) : (
                        <div className="space-y-3">
                          {customFields.map((field) => (
                            <div key={field.id} className="flex items-center gap-2 sm:gap-3">
                              <input
                                type="text"
                                placeholder="Field name (e.g. Referral)"
                                value={field.key}
                                onChange={(e) => updateCustomField(field.id, e.target.value, field.value)}
                                className="w-2/5 sm:w-1/3 h-10 px-3 rounded-lg border border-input text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary transition-all"
                                style={selectStyle}
                              />
                              <input
                                type="text"
                                placeholder="Value"
                                value={field.value}
                                onChange={(e) => updateCustomField(field.id, field.key, e.target.value)}
                                className="flex-1 h-10 px-3 rounded-lg border border-input text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary transition-all"
                                style={selectStyle}
                              />
                              <button
                                type="button"
                                onClick={() => removeCustomField(field.id)}
                                aria-label={`Remove ${field.key || 'custom field'}`}
                                className="p-2.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors shrink-0"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </Card>

                    <div className="flex justify-end gap-3 p-2 pb-8">
                       <Button type="button" variant="ghost" onClick={() => setActiveTab('details')} className="w-fit">← Back to Details</Button>
                       <Button type="submit" icon={<Save className="w-4 h-4" />} disabled={!position || !companyId}>Save Application</Button>
                    </div>
                  </div>
                )}

              </motion.div>
            </AnimatePresence>
          </div>

          {/* End of Form */}
        </form>
      </div>
    </DashboardLayout>
  );
}
