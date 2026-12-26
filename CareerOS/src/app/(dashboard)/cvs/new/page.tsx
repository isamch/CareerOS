"use client";

import React, { useState, useRef, useEffect } from 'react';
import { updateCV, uploadCVFile } from '@/lib/data';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Card } from '@/components/ui/Card';
import { FloatingMenu } from '@/components/ui/FloatingMenu';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/components/ui/Toast';
import { 
  ArrowLeft, 
  Save, 
  FileText, 
  Upload, 
  Target, 
  Layers, 
  Info,
  CheckCircle2,
  ChevronDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/Badge';

const CATEGORIES = ['Frontend', 'Backend', 'Full Stack', 'Data Science', 'Mobile', 'DevOps', 'Management'];
const EXPERIENCE_LEVELS = ['Junior', 'Mid-level', 'Senior', 'Lead', 'Principal', 'Executive'];

export default function NewCvPage() {
  const router = useRouter();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'upload' | 'details'>('upload');
  
  // Form State
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [targetRoles, setTargetRoles] = useState('');
  const [notes, setNotes] = useState('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const { isDark } = useTheme();
  const selectStyle = { backgroundColor: isDark ? '#1e293b' : '#f8fafc', color: isDark ? '#f8fafc' : '#0f172a' };

  const [openDropdown, setOpenDropdown] = useState<'category' | 'experience' | null>(null);
  const categoryRef = useRef<HTMLButtonElement>(null);
  const experienceRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleMouseDownOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('[data-dropdown]')) return;
      setOpenDropdown(null);
    };
    document.addEventListener('mousedown', handleMouseDownOutside);
    return () => document.removeEventListener('mousedown', handleMouseDownOutside);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !uploadedFile) {
      toast.error('Please choose a PDF file and give it a name.');
      return;
    }
    if (uploadedFile.type !== 'application/pdf') {
      toast.error('Only PDF files are supported.');
      return;
    }
    if (uploadedFile.size > 10 * 1024 * 1024) {
      toast.error('The file must be 10 MB or smaller.');
      return;
    }
    setIsSaving(true);
    try {
      const created = await uploadCVFile(uploadedFile, name.trim());
      const details = {
        category: category || null,
        experience_level: experienceLevel || null,
        target_roles: targetRoles.trim() || null,
        notes: notes.trim() || null,
      };
      if (details.category || details.experience_level || details.target_roles || details.notes) {
        await updateCV(created.id, details);
      }
      toast.success('CV uploaded.');
      router.push('/cvs');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not upload the CV');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      setUploadedFile(files[0]);
      if (!name) setName(files[0].name.replace('.pdf', ''));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setUploadedFile(e.target.files[0]);
      if (!name) setName(e.target.files[0].name.replace('.pdf', ''));
    }
  };

  const tabs = [
    { id: 'upload' as const, label: 'Upload & Core', icon: Upload },
    { id: 'details' as const, label: 'Categorization & Info', icon: Layers },
  ];

  return (
    <DashboardLayout title="Add New CV" subtitle="Upload and categorize your resume for target tracking">
      <div className="space-y-6">
        
        <div className="flex items-center justify-between">
          <button 
            type="button"
            onClick={() => router.push('/cvs')} 
            className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors w-fit"
          >
            <ArrowLeft className="w-4 h-4" /> Back to CVs
          </button>
          
          <div className="flex items-center gap-3">
            <Button variant="ghost" type="button" onClick={() => router.push('/cvs')}>Cancel</Button>
            <Button type="submit" form="new-cv-form" icon={<Save className="w-4 h-4" />} loading={isSaving} disabled={!name || isSaving}>
              {isSaving ? 'Uploading...' : 'Save CV'}
            </Button>
          </div>
        </div>

        {/* Dynamic Hero Preview */}
        <div className="bg-card border border-border rounded-xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full -mr-32 -mt-32 blur-3xl" />
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-2xl shrink-0 shadow-inner border border-primary/20">
                <FileText className="w-8 h-8" />
              </div>
              <div className="flex-1 min-w-[250px]">
                <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-1 truncate">
                  {name || 'Untitled Resume'}
                </h1>
                <div className="flex items-center gap-3 text-muted-foreground text-sm pt-1">
                  <span className="flex items-center gap-1.5">
                    <Layers className="w-4 h-4" /> {category || 'Uncategorized'}
                  </span>
                  {uploadedFile && (
                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Ready to Upload
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <form id="new-cv-form" onSubmit={handleSubmit} className="space-y-6">
          
          <div className="flex overflow-x-auto hide-scrollbar border-b border-border">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-bold border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
                }`}
              >
                <tab.icon className="w-4 h-4" /> {tab.label}
              </button>
            ))}
          </div>

          <div className="min-h-[400px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {activeTab === 'upload' && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                      <Card padding="lg" className="border-border space-y-6">
                        <div className="space-y-1.5">
                          <label className="block text-sm font-medium leading-5 text-foreground">CV Name *</label>
                          <Input
                            placeholder="e.g. Senior Frontend Engineer - Google Optimized"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                            className="text-lg font-medium h-12"
                          />
                        </div>

                        <div 
                          className={`border-2 border-dashed rounded-xl p-12 transition-all duration-200 flex flex-col items-center justify-center gap-4 ${
                            isDragging 
                              ? 'border-primary bg-primary/5 scale-[1.01]' 
                              : 'border-border bg-muted/20'
                          }`}
                          onDragOver={handleDragOver}
                          onDragLeave={handleDragLeave}
                          onDrop={handleDrop}
                        >
                          <div className={`p-4 rounded-full ${uploadedFile ? 'bg-emerald-500/10 text-emerald-500' : 'bg-primary/10 text-primary'}`}>
                            {uploadedFile ? <CheckCircle2 className="w-8 h-8" /> : <Upload className="w-8 h-8" />}
                          </div>
                          <div className="text-center">
                            <p className="text-base font-semibold text-foreground">
                              {uploadedFile ? uploadedFile.name : 'Drag and drop your resume'}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1">
                              PDF up to 10MB
                            </p>
                          </div>
                          <div className="relative">
                            <input 
                              type="file" 
                              className="absolute inset-0 opacity-0 cursor-pointer" 
                              onChange={handleFileChange}
                              accept=".pdf,application/pdf"
                            />
                            <Button type="button" variant="outline" size="sm">
                              {uploadedFile ? 'Change File' : 'Choose File'}
                            </Button>
                          </div>
                        </div>
                      </Card>
                      
                      <div className="flex justify-end p-2">
                        <Button type="button" onClick={() => setActiveTab('details')} className="w-fit">Next: Categorization →</Button>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <Card padding="md" className="bg-primary/5 border-primary/10">
                        <h4 className="font-semibold text-foreground flex items-center gap-2 mb-3">
                          <Info className="w-4 h-4 text-primary" /> Pro Tip
                        </h4>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          Tailoring your CV name helps you track which version works best for specific applications. Use clear labels like <span className="text-foreground font-medium">&quot;Machine Learning - Meta Edition&quot;</span>.
                        </p>
                      </Card>
                      
                      <Card padding="md" className="space-y-4">
                        <h4 className="font-semibold text-foreground flex items-center gap-2">
                          <Target className="w-4 h-4 text-accent" /> ATS Check
                        </h4>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Standard Format</span>
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">File size (Optimal)</span>
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Keywords Detected</span>
                            <Badge variant="outline" className="text-[10px] h-4">Coming Soon</Badge>
                          </div>
                        </div>
                      </Card>
                    </div>
                  </div>
                )}

                {activeTab === 'details' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card padding="lg" className="border-border space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5" data-dropdown onClick={(e) => e.stopPropagation()}>
                          <label className="block text-sm font-medium leading-5 text-foreground">Category</label>
                          <button
                            type="button"
                            data-dropdown
                            ref={categoryRef}
                            onClick={() => setOpenDropdown(openDropdown === 'category' ? null : 'category')}
                            className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 transition-all"
                            style={selectStyle}
                          >
                            <span className={category ? 'text-foreground' : 'text-muted-foreground'}>
                              {category || 'Select Category'}
                            </span>
                            <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${openDropdown === 'category' ? 'rotate-180' : ''}`} />
                          </button>
                          <FloatingMenu
                            open={openDropdown === 'category'}
                            onClose={() => setOpenDropdown(null)}
                            triggerRef={categoryRef}
                          >
                            {CATEGORIES.map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => { setCategory(c); setOpenDropdown(null); }}
                                className={`w-full flex items-center px-3 py-2 text-sm transition-colors ${
                                  category === c ? 'bg-primary/10 text-primary font-medium' : 'text-foreground hover:bg-primary/10'
                                }`}
                              >
                                {c}
                              </button>
                            ))}
                          </FloatingMenu>
                        </div>
                        <div className="space-y-1.5" data-dropdown onClick={(e) => e.stopPropagation()}>
                          <label className="block text-sm font-medium leading-5 text-foreground">Experience Level</label>
                          <button
                            type="button"
                            data-dropdown
                            ref={experienceRef}
                            onClick={() => setOpenDropdown(openDropdown === 'experience' ? null : 'experience')}
                            className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 transition-all"
                            style={selectStyle}
                          >
                            <span className={experienceLevel ? 'text-foreground' : 'text-muted-foreground'}>
                              {experienceLevel || 'Select Level'}
                            </span>
                            <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${openDropdown === 'experience' ? 'rotate-180' : ''}`} />
                          </button>
                          <FloatingMenu
                            open={openDropdown === 'experience'}
                            onClose={() => setOpenDropdown(null)}
                            triggerRef={experienceRef}
                          >
                            {EXPERIENCE_LEVELS.map((l) => (
                              <button
                                key={l}
                                type="button"
                                onClick={() => { setExperienceLevel(l); setOpenDropdown(null); }}
                                className={`w-full flex items-center px-3 py-2 text-sm transition-colors ${
                                  experienceLevel === l ? 'bg-primary/10 text-primary font-medium' : 'text-foreground hover:bg-primary/10'
                                }`}
                              >
                                {l}
                              </button>
                            ))}
                          </FloatingMenu>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-sm font-medium leading-5 text-foreground">Target Roles</label>
                        <Input 
                          placeholder="e.g. Frontend, React Native, UI Engineer"
                          value={targetRoles}
                          onChange={(e) => setTargetRoles(e.target.value)}
                        />
                        <p className="text-[10px] text-muted-foreground">Separate with commas for better matching</p>
                      </div>
                    </Card>

                    <Card padding="lg" className="border-border space-y-4">
                      <div className="space-y-1.5">
                        <label className="block text-sm font-medium leading-5 text-foreground">Additional Notes</label>
                        <Textarea 
                          placeholder="What makes this version unique? (e.g. Focus on Python, highlighted AWS projects...)"
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          className="min-h-[180px]"
                        />
                      </div>
                    </Card>

                    <div className="lg:col-span-2 flex justify-end gap-3 p-2">
                       <Button type="button" variant="ghost" onClick={() => setActiveTab('upload')}>← Back to Upload</Button>
                       <Button type="submit" icon={<Save className="w-4 h-4" />} loading={isSaving} disabled={!name || isSaving}>
                         {isSaving ? 'Uploading...' : 'Save Portfolio Version'}
                       </Button>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
