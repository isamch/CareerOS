"use client";
import React, { useState } from 'react';
import {
  FileText,
  Upload,
  Trash2,
  Download,
  Eye,
  File,
  CheckCircle2,
  Plus,
  ExternalLink,
  BarChart3,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import {
  deleteCV,
  getCVDownloadUrl,
  listApplications,
  listCVs,
  updateCV
} from '@/lib/data';
import { useAsyncData } from '@/lib/hooks/useAsyncData';
import { CV } from '@/lib/types';
import { formatDate, formatFileSize } from '@/lib/utils';

export default function CVsPage() {
  const toast = useToast();
  const { data: cvsData, setData: setCvs, loading: cvsLoading } = useAsyncData(() => listCVs(), []);
  const { data: applicationsData } = useAsyncData(() => listApplications(), []);
  const cvs = cvsData ?? [];
  const applications = applicationsData ?? [];
  const [searchQuery, setSearchQuery] = useState('');
  const [defaultCvId, setDefaultCvId] = useState<string | null>(null);
  const [editingCvId, setEditingCvId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [selectedCv, setSelectedCv] = useState<CV | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [cvToDelete, setCvToDelete] = useState<CV | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [busyDownloadId, setBusyDownloadId] = useState<string | null>(null);
  const router = useRouter();

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const cv = cvs.find((c) => c.id === id);
    if (cv) {
      setCvToDelete(cv);
      setDeleteModalOpen(true);
    }
  };

  const confirmDelete = async () => {
    if (!cvToDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteCV(cvToDelete.id);
      setCvs((prev) => (prev ?? []).filter((cv) => cv.id !== cvToDelete.id));
      if (selectedCv?.id === cvToDelete.id) setSelectedCv(null);
      setDeleteModalOpen(false);
      setCvToDelete(null);
      toast.success('CV deleted.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the CV');
    } finally {
      setIsDeleting(false);
    }
  };

  const getUsageCount = (cvId: string) => {
    return applications.filter((app) => app.cv_id === cvId).length;
  };

  const filteredCvs = cvs.filter(cv =>
    cv.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSetDefault = (id: string) => {
    setDefaultCvId(id);
  };

  const handleDownload = async (cv: CV, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (busyDownloadId) return;
    setBusyDownloadId(cv.id);
    try {
      const url = await getCVDownloadUrl(cv.file_path);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not open the CV');
    } finally {
      setBusyDownloadId(null);
    }
  };

  const handleRename = async (id: string, newName: string) => {
    const trimmed = newName.trim();
    setEditingCvId(null);
    if (!trimmed) return;
    setCvs((prev) => (prev ?? []).map((cv) => (cv.id === id ? { ...cv, name: trimmed } : cv)));
    try {
      await updateCV(id, { name: trimmed });
      toast.success('CV renamed.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not rename the CV');
    }
  };

  const effectiveDefaultCvId = defaultCvId ?? cvs[0]?.id ?? null;
  const mostUsedCv = [...cvs].sort(
    (a, b) => getUsageCount(b.id) - getUsageCount(a.id)
  )[0];

  const linkedApps = selectedCv
    ? applications.filter((app) => app.cv_id === selectedCv.id)
    : [];

  return (
    <DashboardLayout
      title="CV Management"
      subtitle="Organize and track your resume versions">

      <div className="space-y-4">

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card padding="md" className="flex items-center gap-4">
            <div className="p-3 bg-primary/10 rounded-xl text-primary">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1">Total Documents</p>
              <h3 className="text-xl font-bold text-foreground">{cvs.length} CVs</h3>
            </div>
          </Card>
          <Card padding="md" className="flex items-center gap-4">
            <div className="p-3 bg-success/10 rounded-xl text-success">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1">Most Used</p>
              <h3 className="text-sm font-bold text-foreground truncate max-w-[160px]">{mostUsedCv?.name || 'None'}</h3>
            </div>
          </Card>
          <Card padding="md" className="flex items-center gap-4">
            <div className="p-3 bg-accent/10 rounded-xl text-accent">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1">Last Upload</p>
              <h3 className="text-sm font-bold text-foreground">{cvs.length > 0 ? formatDate(cvs[0].created_at) : 'Never'}</h3>
            </div>
          </Card>
        </div>

        {/* Search + Full Creator */}
        <div className="flex items-center gap-3">
          <div className="flex-1 relative">
            <Eye className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search CVs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Link href="/cvs/new">
            <Button>
              <Plus className="w-4 h-4" /> Full Creator
            </Button>
          </Link>
        </div>

        {/* CV Table */}
        {cvsLoading ? (
          <TableSkeleton rows={4} columns={5} />
        ) : (
        <Card padding="none" className="overflow-hidden border-border/50 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-xs text-muted-foreground uppercase bg-muted/30 border-b border-border">
                <tr>
                  <th className="px-5 py-3 font-bold">Document</th>
                  <th className="px-5 py-3 font-bold">Created Date</th>
                  <th className="px-5 py-3 font-bold">Usage</th>
                  <th className="px-5 py-3 font-bold w-24">Size</th>
                  <th className="px-5 py-3 font-bold text-right w-32">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredCvs.map((cv) => {
                  const usage = getUsageCount(cv.id);
                  const isDefault = effectiveDefaultCvId === cv.id;
                  return (
                    <tr
                      key={cv.id}
                      onClick={() => setSelectedCv(cv)}
                      className="transition-colors cursor-pointer group hover:bg-muted/50"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-background rounded-lg border border-border shadow-sm group-hover:border-primary/30 transition-colors">
                            <File className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                          </div>
                          <div className="flex flex-col">
                            {editingCvId === cv.id ? (
                              <Input
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                onBlur={() => handleRename(cv.id, editName)}
                                onKeyDown={(e) => e.key === 'Enter' && handleRename(cv.id, editName)}
                                autoFocus
                                className="h-8 text-sm px-2"
                              />
                            ) : (
                              <span
                                className="text-sm font-medium text-foreground hover:text-primary transition-colors cursor-text"
                                onDoubleClick={(e) => { e.stopPropagation(); setEditingCvId(cv.id); setEditName(cv.name); }}
                                title="Double click to rename"
                              >
                                {cv.name}
                              </span>
                            )}
                            {isDefault && (
                              <span className="text-xs text-primary font-semibold flex items-center gap-1 mt-0.5">
                                <CheckCircle2 className="w-3 h-3" /> Default
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-sm text-muted-foreground">
                        {formatDate(cv.created_at)}
                      </td>
                      <td className="px-5 py-3">
                        <Badge variant={usage > 0 ? 'primary' : 'default'}>
                          {usage} jobs
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-sm text-muted-foreground">
                        {formatFileSize(cv.file_size)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => { e.stopPropagation(); setSelectedCv(cv); }}
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => handleDownload(cv, e)}
                            disabled={busyDownloadId === cv.id}
                            title="Download"
                          >
                            <Download className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="hover:text-destructive hover:bg-destructive/15"
                            onClick={(e) => handleDelete(cv.id, e)}
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {cvs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                      No CVs uploaded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
        )}
      </div>

      {/* CV Detail Modal */}
      <Modal
        isOpen={!!selectedCv}
        onClose={() => setSelectedCv(null)}
        title={selectedCv?.name || ''}
        description={selectedCv ? `Uploaded ${formatDate(selectedCv.created_at)}` : ''}
        size="lg"
      >
        {selectedCv && (
          <div className="space-y-6">
            {/* Preview + Stats side by side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* PDF Preview */}
              <div className="aspect-[1/1.4] w-full bg-muted/20 border border-border rounded-xl flex flex-col items-center justify-center text-muted-foreground relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background/20 pointer-events-none" />
                <FileText className="w-14 h-14 mb-3 opacity-10 group-hover:scale-110 transition-transform duration-500" />
                <span className="text-xs font-semibold tracking-wide uppercase opacity-40">Document Preview</span>
                <Badge variant="default" className="mt-3 text-[10px] bg-background/50 backdrop-blur-sm border-border/50">
                  PDF Format
                </Badge>
              </div>

              {/* Stats */}
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-muted/30 border border-border">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Added</p>
                    <p className="text-sm font-bold text-foreground">{formatDate(selectedCv.created_at)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-muted/30 border border-border">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Usage</p>
                    <p className="text-sm font-bold text-foreground">{getUsageCount(selectedCv.id)} jobs</p>
                  </div>
                  <div className="p-3 rounded-xl bg-muted/30 border border-border">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">File Size</p>
                    <p className="text-sm font-bold text-foreground">{formatFileSize(selectedCv.file_size)}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-muted/30 border border-border">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Applicants</p>
                    <p className="text-sm font-bold text-primary">{linkedApps.length}</p>
                  </div>
                </div>

                {/* Default CV Toggle */}
                <button
                  onClick={() => handleSetDefault(selectedCv.id)}
                  className={`w-full h-10 rounded-xl border text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                    effectiveDefaultCvId === selectedCv.id
                      ? 'border-primary/30 bg-primary/5 text-primary cursor-default'
                      : 'border-border hover:border-primary/40 hover:bg-primary/5 text-muted-foreground hover:text-foreground cursor-pointer'
                  }`}
                >
                  {effectiveDefaultCvId === selectedCv.id ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" /> Default CV
                    </>
                  ) : (
                    'Mark as Default'
                  )}
                </button>
              </div>
            </div>

            {/* Linked Applications */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-primary" />
                  Linked Applications
                </h4>
                <Badge variant="outline">{linkedApps.length}</Badge>
              </div>

              {linkedApps.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {linkedApps.map((app) => (
                    <div
                      key={app.id}
                      className="flex items-center gap-3 p-3 rounded-xl border border-border hover:border-primary/30 hover:bg-primary/5 transition-all cursor-pointer"
                      onClick={() => router.push(`/applications/${app.id}`)}
                    >
                      <div className="p-1.5 rounded-lg bg-primary/10 text-primary shrink-0">
                        <FileText className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground truncate">{app.position}</p>
                        <p className="text-[11px] text-muted-foreground truncate">{app.company?.name}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 bg-muted/10 rounded-xl border border-dashed border-border">
                  <p className="text-sm text-muted-foreground">Not used in any applications yet.</p>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3 pt-2 border-t border-border">
              <Link href={`/cvs/${selectedCv.id}`} className="flex-1">
                <Button className="w-full h-10 gap-2" variant="primary">
                  Open Workspace <ExternalLink className="w-4 h-4" />
                </Button>
              </Link>
              <Button
                variant="outline"
                className="h-10 w-10 p-0 shrink-0"
                onClick={() => handleDownload(selectedCv)}
                title="Download"
              >
                <Download className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <DeleteConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => { setDeleteModalOpen(false); setCvToDelete(null); }}
        onConfirm={confirmDelete}
        loading={isDeleting}
        title="Delete CV"
        description={`Are you sure you want to delete "${cvToDelete?.name}"? This action cannot be undone.`}
      />
    </DashboardLayout>
  );
}