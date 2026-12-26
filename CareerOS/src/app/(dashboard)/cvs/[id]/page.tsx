"use client";

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Textarea } from '@/components/ui/Textarea';
import { 
  ArrowLeft, 
  FileText, 
  Download, 
  CheckCircle2, 
  Layers, 
  Briefcase, 
  Calendar, 
  Clock,
  Trash2,
  ExternalLink,
  Info,
  Building2,
  Activity
} from 'lucide-react';
import { deleteCV, getCV, getCVDownloadUrl, listApplications, updateCV } from '@/lib/data';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { DetailSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { CV, Application } from '@/lib/types';
import { formatDate, formatFileSize, formatRelativeDate } from '@/lib/utils';

type TabType = 'overview' | 'applications' | 'notes';

export default function CvDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const [cv, setCv] = useState<CV | null>(null);
  const [linkedApps, setLinkedApps] = useState<Application[]>([]);
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [isDefault, setIsDefault] = useState(false);
  const [notes, setNotes] = useState('');
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  const openSignedUrl = async () => {
    if (!cv || isOpening) return;
    setIsOpening(true);
    try {
      const url = await getCVDownloadUrl(cv.file_path);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not open the CV');
    } finally {
      setIsOpening(false);
    }
  };

  const handleDownload = openSignedUrl;
  const handleOpenOriginal = openSignedUrl;

  useEffect(() => {
    let cancelled = false;
    Promise.all([getCV(id), listApplications()])
      .then(([foundCv, applications]) => {
        if (cancelled || !foundCv) return;
        setCv(foundCv);
        setNotes(foundCv.notes ?? '');
        const storedDefault = window.localStorage.getItem('careeros-default-cv');
        setIsDefault(storedDefault ? storedDefault === foundCv.id : false);
        setLinkedApps(applications.filter((app) => app.cv_id === id));
      })
      .catch((error: unknown) => {
        console.error('Could not load the CV', error);
        toast.error('Could not load the CV.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, toast]);

  const handleSaveNotes = async () => {
    if (isSavingNotes) return;
    setIsSavingNotes(true);
    try {
      const updated = await updateCV(id, { notes: notes.trim() || null });
      setCv(updated);
      toast.success('Notes saved.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save the notes');
    } finally {
      setIsSavingNotes(false);
    }
  };

  const handleSetDefault = () => {
    window.localStorage.setItem('careeros-default-cv', id);
    setIsDefault(true);
    toast.success('Default CV updated.');
  };

  if (isLoading) {
    return (
      <DashboardLayout title="Loading..." subtitle="">
        <DetailSkeleton />
      </DashboardLayout>
    );
  }

  if (!cv) {
    return (
      <DashboardLayout title="CV Not Found" subtitle="">
        <EmptyState icon={FileText} title="CV not found" description="This CV may have been deleted.">
          <Button variant="outline" onClick={() => router.push('/cvs')}>Back to CVs</Button>
        </EmptyState>
      </DashboardLayout>
    );
  }

  const tabs: { id: TabType, label: string, icon: any, count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: FileText },
    { id: 'applications', label: 'Applied Jobs', icon: Briefcase, count: linkedApps.length },
    { id: 'notes', label: 'Revision Notes', icon: Activity },
  ];

  return (
    <DashboardLayout title="CV Workspace" subtitle="Manage and track your specific resume version">
      <div className="space-y-6">
        
        {/* Back Button */}
        <button onClick={() => router.push('/cvs')} className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors w-fit">
          <ArrowLeft className="w-4 h-4" /> Back to CVs
        </button>

        {/* Hero Header */}
        <div className="bg-card border border-border rounded-xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full -mr-32 -mt-32 blur-3xl" />
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-2xl shrink-0 shadow-inner border border-primary/20">
                <FileText className="w-8 h-8" />
              </div>
              <div className="flex-1 min-w-[250px]">
                <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-1 truncate">
                  {cv.name}
                </h1>
                <div className="flex items-center gap-3 text-muted-foreground text-sm pt-1">
                  <span className="flex items-center gap-1.5"><Layers className="w-4 h-4" /> {cv.category || 'Uncategorized'}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" /> {formatDate(cv.created_at)}</span>
                  {isDefault && (
                    <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                      <CheckCircle2 className="w-3 h-3 mr-1" /> Default CV
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Button variant="outline" icon={<Download className="w-4 h-4" />} onClick={handleDownload} loading={isOpening} disabled={isOpening}>Download PDF</Button>
              <Button onClick={handleSetDefault} disabled={isDefault}>
                {isDefault ? 'Current Default' : 'Set as Default'}
              </Button>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex overflow-x-auto hide-scrollbar border-b border-border">
          {tabs.map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center gap-2 px-6 py-4 text-sm font-bold border-b-2 whitespace-nowrap transition-colors ${activeTab === tab.id ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'}`}>
              <tab.icon className="w-4 h-4" /> {tab.label}
              {tab.count !== undefined && tab.count > 0 && <span className={`text-xs px-2 py-0.5 rounded-full ml-1 ${activeTab === tab.id ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{tab.count}</span>}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="min-h-[400px]">
          <AnimatePresence mode="wait">
            <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
              
              {activeTab === 'overview' && (
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  <div className="xl:col-span-2 space-y-6">
                    <Card padding="lg">
                      <h3 className="text-lg font-semibold text-foreground mb-6 flex items-center gap-2">
                        <Info className="w-5 h-5 text-muted-foreground" /> Version Metadata
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-4">
                          <div className="flex flex-col">
                            <p className="text-xs font-medium text-muted-foreground uppercase mb-1">Experience Level</p>
                            <p className="text-sm font-medium text-foreground flex items-center gap-2">
                              <Briefcase className="w-4 h-4 text-primary" /> {cv.experience_level || 'Not set'}
                            </p>
                          </div>
                          <div className="flex flex-col">
                            <p className="text-xs font-medium text-muted-foreground uppercase mb-1">Primary Category</p>
                            <p className="text-sm font-medium text-foreground flex items-center gap-2">
                              <Layers className="w-4 h-4 text-primary" /> {cv.category || 'Not set'}
                            </p>
                          </div>
                          <div className="flex flex-col">
                            <p className="text-xs font-medium text-muted-foreground uppercase mb-1">Target Roles</p>
                            <p className="text-sm font-medium text-foreground">{cv.target_roles || 'Not set'}</p>
                          </div>
                        </div>
                        <div className="space-y-4">
                          <div className="flex flex-col">
                            <p className="text-xs font-medium text-muted-foreground uppercase mb-1">File Size</p>
                            <p className="text-sm font-medium text-foreground">
                              {cv.file_size != null ? formatFileSize(cv.file_size) : 'Unknown'}
                            </p>
                          </div>
                          <div className="flex flex-col">
                            <p className="text-xs font-medium text-muted-foreground uppercase mb-1">File Type</p>
                            <p className="text-sm font-medium text-foreground">{cv.mime_type || 'application/pdf'}</p>
                          </div>
                          <div className="flex flex-col">
                            <p className="text-xs font-medium text-muted-foreground uppercase mb-1">Uploaded</p>
                            <p className="text-sm font-medium text-foreground">{formatDate(cv.created_at)}</p>
                          </div>
                        </div>
                      </div>

                      {cv.notes && (
                        <div className="mt-8 pt-6 border-t border-border">
                          <p className="text-xs font-medium text-muted-foreground uppercase mb-3">Notes</p>
                          <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap bg-muted/20 p-4 rounded-xl border border-border">
                            {cv.notes}
                          </p>
                        </div>
                      )}
                    </Card>
                  </div>
                  
                  <div className="space-y-6">
                    <Card padding="md" className="bg-primary/5 border-primary/20">
                      <div className="flex items-center gap-3">
                        <Clock className="w-8 h-8 text-primary opacity-80" />
                        <div>
                          <p className="text-xs font-semibold text-primary uppercase">Last Updated</p>
                          <p className="text-sm font-medium">{formatRelativeDate(cv.created_at)}</p>
                        </div>
                      </div>
                    </Card>
                    
                    <Card padding="md" className="space-y-4">
                      <h3 className="text-xs font-semibold text-muted-foreground uppercase">File Handling</h3>
                      <div className="space-y-2">
                        <Button variant="outline" className="w-full justify-start h-10" icon={<ExternalLink className="w-4 h-4" />} onClick={handleOpenOriginal} loading={isOpening} disabled={isOpening}>Open Original</Button>
                        <Button variant="outline" className="w-full justify-start h-10 text-destructive hover:bg-destructive/15 border-transparent shadow-none" icon={<Trash2 className="w-4 h-4" />} onClick={() => setDeleteModalOpen(true)}>Destroy Version</Button>
                      </div>
                    </Card>
                  </div>
                </div>
              )}

              {activeTab === 'applications' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-foreground">Used in {linkedApps.length} Applications</h3>
                    <Button variant="outline" size="sm" onClick={() => router.push('/applications/new')}>Link to New Job</Button>
                  </div>
                  
                  {linkedApps.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {linkedApps.map(app => (
                        <Card key={app.id} padding="md" className="hover:border-primary/30 transition-all group cursor-pointer" onClick={() => router.push(`/applications/${app.id}`)}>
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center font-bold text-lg text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                              {app.company ? app.company.name.charAt(0) : '?'}
                            </div>
                            <div className="flex-1">
                              <h4 className="font-semibold text-foreground group-hover:text-primary transition-colors">{app.position}</h4>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                                <Building2 className="w-3 h-3" /> {app.company?.name} • Applied {formatDate(app.applied_at)}
                              </div>
                            </div>
                            <ExternalLink className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-all" />
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <Card className="py-20 flex flex-col items-center justify-center text-center">
                      <Briefcase className="w-12 h-12 text-muted-foreground opacity-20 mb-4" />
                      <p className="text-lg font-medium text-foreground">No applications linked yet</p>
                      <p className="text-sm text-muted-foreground max-w-sm mt-1">
                        Select this resume when creating a new application to track its performance.
                      </p>
                    </Card>
                  )}
                </div>
              )}

              {activeTab === 'notes' && (
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  <div className="xl:col-span-2">
                    <Card padding="lg">
                      <h3 className="text-lg font-semibold text-foreground mb-4">Version Specific Notes</h3>
                      <Textarea 
                        value={notes} 
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Add notes about what makes this resume version unique..."
                        className="min-h-[300px] text-base leading-relaxed"
                      />
                      <div className="flex justify-end mt-4">
                        <Button onClick={handleSaveNotes} loading={isSavingNotes} disabled={isSavingNotes}>Save Notes</Button>
                      </div>
                    </Card>
                  </div>
                  
                  <div className="space-y-6">
                     <Card padding="md" className="bg-amber-500/5 border-amber-500/20">
                        <h4 className="text-sm font-semibold text-amber-600 mb-2 flex items-center gap-2">
                          <Activity className="w-4 h-4" /> History Tip
                        </h4>
                        <p className="text-xs text-amber-700 leading-normal">
                          Keeping detailed notes on each CV revision helps you identify which skills or project descriptions resonate most with recruiters in your target industry.
                        </p>
                     </Card>
                  </div>
                </div>
              )}

            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <DeleteConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={async () => {
          if (isDeleting) return;
          setIsDeleting(true);
          try {
            await deleteCV(id);
            toast.success('CV deleted.');
            router.push('/cvs');
          } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Could not delete the CV');
          } finally {
            setIsDeleting(false);
          }
        }}
        loading={isDeleting}
        title="Delete CV"
        description={`Are you sure you want to permanently delete "${cv.name}"? This action cannot be undone.`}
      />
    </DashboardLayout>
  );
}
