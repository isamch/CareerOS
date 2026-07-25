"use client";

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Card } from '@/components/ui/Card';
import { ArrowLeft, Save, Building2, Briefcase, MapPin, Link as LinkIcon, DollarSign, Calendar, Target, Globe, ChevronDown, FileText } from 'lucide-react';
import { ApplicationStatus, Company } from '@/lib/types';
import { mockCompanies, currentUser } from '@/lib/mockData';
import { generateId, getInitials } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/Badge';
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
  const selectStyle = { backgroundColor: isDark ? '#1e293b' : '#f8fafc', color: isDark ? '#f8fafc' : '#0f172a' };
  const [companies] = useState<Company[]>(mockCompanies);
  const [activeTab, setActiveTab] = useState<'core' | 'details' | 'context'>('core');
  
  // Dropdown states
  const [isCompanyDropdownOpen, setIsCompanyDropdownOpen] = useState(false);
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
  const [isWorkModelDropdownOpen, setIsWorkModelDropdownOpen] = useState(false);
  const [isDateDropdownOpen, setIsDateDropdownOpen] = useState(false);
  const [dateCalendarDate, setDateCalendarDate] = useState(new Date());
  const companyDropdownRef = useRef<HTMLDivElement>(null);
  const statusDropdownRef = useRef<HTMLDivElement>(null);
  const workModelDropdownRef = useRef<HTMLDivElement>(null);
  const dateDropdownRef = useRef<HTMLDivElement>(null);
  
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
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!position || !companyId) return;

    let finalCompanyId = companyId;
    
    // Simulate creating a new company if 'new' is selected
    if (finalCompanyId === 'new') {
      const newComp: Company = {
        id: generateId(),
        user_id: currentUser.id,
        name: newCompanyData.name || 'Unknown Company',
        location: newCompanyData.location,
        website: newCompanyData.website,
        industry: 'Unknown',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      // normally you would dispatch to global store here
      finalCompanyId = newComp.id;
    } else if (finalCompanyId === 'unknown') {
      finalCompanyId = 'unknown';
    }

    // Route back to applications list
    router.push('/applications');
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
            <Button variant="ghost" type="button" onClick={() => router.push('/applications')}>Cancel</Button>
            <Button type="submit" form="new-app-form" icon={<Save className="w-4 h-4" />} disabled={!position || !companyId}>Save Application</Button>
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
                        <label className="text-sm font-medium text-foreground">Position Title *</label>
                        <Input
                          placeholder="e.g. Senior Frontend Engineer"
                          value={position}
                          onChange={(e) => setPosition(e.target.value)}
                          required
                          className="text-lg font-medium h-12"
                        />
                      </div>

                      <div className="space-y-1.5 z-10" ref={companyDropdownRef}>
                        <label className="text-sm font-medium text-foreground">Company *</label>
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
                        <label className="text-sm font-medium text-foreground">Current Status *</label>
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
                    <Card padding="lg" className={`border-border grid grid-cols-1 sm:grid-cols-2 gap-6 relative overflow-visible ${isWorkModelDropdownOpen ? 'z-[90]' : ''}`}>
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-foreground">Source</label>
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
                        <label className="text-sm font-medium text-foreground">Work Model</label>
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
                        <label className="text-sm font-medium text-foreground">Estimated Salary</label>
                        <Input
                          icon={DollarSign}
                          value={salaryRange}
                          onChange={e => setSalaryRange(e.target.value)}
                          placeholder="$100k - $140k"
                        />
                      </div>

                      <div className="col-span-1 space-y-1.5 relative z-10" ref={dateDropdownRef}>
                        <label className="text-sm font-medium text-foreground">Date Applied</label>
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
                        <label className="text-sm font-medium text-foreground">Job Description (Optional)</label>
                        <Textarea 
                          placeholder="Paste the full job description here..."
                          value={jobDescription}
                          onChange={e => setJobDescription(e.target.value)}
                          className="min-h-[350px] bg-transparent focus:bg-background transition-colors resize-y text-foreground shadow-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-sm font-medium text-foreground">Initial Research Notes (Optional)</label>
                        <Textarea 
                          placeholder="Any crucial insights, referral details, or company tech stack notes..."
                          value={notes}
                          onChange={e => setNotes(e.target.value)}
                          className="min-h-[350px] bg-transparent focus:bg-background transition-colors resize-y text-foreground shadow-sm"
                        />
                      </div>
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
