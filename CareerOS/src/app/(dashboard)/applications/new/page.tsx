"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { ArrowLeft, Save, Building2, Briefcase, MapPin, Link as LinkIcon, DollarSign, Calendar, Target, Globe } from 'lucide-react';
import { ApplicationStatus, Company } from '@/lib/types';
import { mockCompanies, currentUser } from '@/lib/mockData';
import { generateId, getInitials } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/Badge';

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
  const [companies] = useState<Company[]>(mockCompanies);
  const [activeTab, setActiveTab] = useState<'core' | 'details' | 'context'>('core');
  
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
                    <Card padding="lg" className="border-border grid grid-cols-1 md:grid-cols-2 gap-6 relative overflow-visible">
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

                      <div className="space-y-1.5 z-10">
                        <label className="text-sm font-medium text-foreground">Company *</label>
                        <Select
                          icon={Building2}
                          value={companyId}
                          onChange={(e) => setCompanyId(e.target.value)}
                          required
                          options={[
                            { value: '', label: 'Select Company', disabled: true },
                            ...companies.map(c => ({ value: c.id, label: c.name })),
                            { value: 'unknown', label: 'Unknown Company' },
                            { value: 'new', label: '+ Fast Add New Company' }
                          ]}
                        />
                      </div>

                      <div className="space-y-1.5 z-10">
                        <label className="text-sm font-medium text-foreground">Current Status *</label>
                        <Select
                          value={status}
                          onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
                          options={Object.entries(STATUS_CONFIG).map(([key, config]) => ({
                            value: key,
                            label: config.label
                          }))}
                        />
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
                    <Card padding="lg" className="border-border grid grid-cols-1 sm:grid-cols-2 gap-6 relative overflow-visible">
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

                      <div className="space-y-1.5 z-10">
                        <label className="text-sm font-medium text-foreground">Work Model</label>
                        <Select
                          value={workModel}
                          onChange={e => setWorkModel(e.target.value)}
                          options={[
                            { value: '', label: 'Not Specified' },
                            ...WORK_MODELS.map(s => ({ value: s, label: s }))
                          ]}
                        />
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

                      <div className="col-span-1 space-y-1.5 relative z-10">
                        <label className="text-sm font-medium text-foreground">Date Applied</label>
                        <Input
                          type="date"
                          icon={Calendar}
                          value={appliedDate}
                          onChange={e => setAppliedDate(e.target.value)}
                          style={{ colorScheme: 'dark' }}
                        />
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
