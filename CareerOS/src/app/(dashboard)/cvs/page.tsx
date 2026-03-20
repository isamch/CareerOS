"use client";
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Upload,
  Trash2,
  Download,
  Eye,
  File,
  CheckCircle2,
  X,
  Plus,
  Maximize2,
  ExternalLink,
  ArrowRight
} from
'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { mockCVs, mockApplications } from '@/lib/mockData';
import { CV } from '@/lib/types';
import { formatDate, generateId } from '@/lib/utils';
export default function CVsPage() {
  const [cvs, setCvs] = useState<CV[]>(mockCVs);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadName, setUploadName] = useState('');
  const [previewCv, setPreviewCv] = useState<CV | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [defaultCvId, setDefaultCvId] = useState<string | null>(mockCVs[0]?.id || null);
  const [isDragging, setIsDragging] = useState(false);
  const [editingCvId, setEditingCvId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [selectedCvForModal, setSelectedCvForModal] = useState<CV | null>(null);
  const router = useRouter();
  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadName) return;
    setIsUploading(true);
    setTimeout(() => {
      const newCv: CV = {
        id: generateId(),
        user_id: 'usr_admin123',
        name: uploadName.endsWith('.pdf') ? uploadName : `${uploadName}.pdf`,
        file_path: `/uploads/cvs/${uploadName.toLowerCase().replace(/\s+/g, '_')}.pdf`,
        created_at: new Date().toISOString()
      };
      setCvs([newCv, ...cvs]);
      setUploadName('');
      setIsUploading(false);
    }, 1500);
  };
  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('Delete this CV?')) {
      setCvs(cvs.filter((cv) => cv.id !== id));
      if (previewCv?.id === id) setPreviewCv(null);
    }
  };
  const getUsageCount = (cvId: string) => {
    return mockApplications.filter((app) => app.cv_id === cvId).length;
  };
  const filteredCvs = cvs.filter(cv => 
    cv.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSetDefault = (id: string) => {
    setDefaultCvId(id);
  };

  const handleDownload = (cv: CV) => {
    // Simulate download
    const link = document.createElement('a');
    link.href = '#';
    link.setAttribute('download', cv.name);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
      setUploadName(files[0].name);
      // Automatically trigger upload simulation if it's a valid drop
    }
  };

  const handleRename = (id: string, newName: string) => {
    setCvs(cvs.map(cv => cv.id === id ? { ...cv, name: newName } : cv));
    setEditingCvId(null);
  };

  const mostUsedCv = [...cvs].sort(
    (a, b) => getUsageCount(b.id) - getUsageCount(a.id)
  )[0];
  return (
    <DashboardLayout
      title="CV Management"
      subtitle="Organize and track your resume versions">
      
      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mb-2.5">
        <Card padding="sm" className="flex items-center gap-2">
          <div className="p-1.5 bg-primary/10 rounded-full text-primary">
            <FileText className="w-3.5 h-3.5" />
          </div>
          <div>
            <p className="text-[10px] font-medium text-muted-foreground leading-none mb-1">
              Total Documents
            </p>
            <h3 className="text-base font-bold text-foreground leading-none">
              {cvs.length} CVs
            </h3>
          </div>
        </Card>
        <Card padding="sm" className="flex items-center gap-2">
          <div className="p-1.5 bg-success/10 rounded-full text-success">
            <CheckCircle2 className="w-3.5 h-3.5" />
          </div>
          <div>
            <p className="text-[10px] font-medium text-muted-foreground leading-none mb-1">
              Most Used
            </p>
            <h3 className="text-[11px] font-bold text-foreground truncate w-32 leading-none">
              {mostUsedCv?.name || 'None'}
            </h3>
          </div>
        </Card>
        <Card padding="sm" className="flex items-center gap-2">
          <div className="p-1.5 bg-accent/10 rounded-full text-accent">
            <Upload className="w-3.5 h-3.5" />
          </div>
          <div>
            <p className="text-[10px] font-medium text-muted-foreground leading-none mb-1">
              Last Upload
            </p>
            <h3 className="text-[11px] font-bold text-foreground leading-none">
              {cvs.length > 0 ? formatDate(cvs[0].created_at) : 'Never'}
            </h3>
          </div>
        </Card>
      </div>

  <div className="flex flex-col lg:flex-row gap-2.5">
        {/* Main Content: Upload + Table */}
        <div className="flex-1 space-y-2.5">
          
          <div className="flex flex-col md:flex-row gap-2.5">
            {/* Compact Upload Area */}
            <Card 
              padding="sm" 
              className={`flex-1 transition-all duration-200 ${isDragging ? 'bg-primary/10 border-primary scale-[1.01]' : 'bg-muted/30 border-dashed'} border-2`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <form
                onSubmit={handleUpload}
                className="flex flex-col sm:flex-row items-center gap-2">
                
                <div className="flex items-center gap-1.5 flex-1 w-full">
                  <div className="p-1 bg-background rounded-md shadow-sm border border-border">
                    <Upload className="w-3.5 h-3.5 text-muted-foreground" />
                  </div>
                  <div className="flex-1">
                    <Input
                      placeholder="Enter CV name..."
                      value={uploadName}
                      onChange={(e) => setUploadName(e.target.value)}
                      className="bg-background h-7 border-none shadow-none focus-visible:ring-0 text-[11px]"
                      required />
                    
                  </div>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Button
                    type="submit"
                    loading={isUploading}
                    size="sm"
                    className="w-full sm:w-auto">
                    Upload
                  </Button>
                  <div className="w-px h-6 bg-border hidden sm:block mx-1" />
                  <Link href="/cvs/new">
                    <Button variant="ghost" size="sm" className="w-full sm:w-auto gap-1.5 text-[11px]">
                       <Plus className="w-3.5 h-3.5" /> Full Creator
                    </Button>
                  </Link>
                </div>
              </form>
            </Card>

            {/* Search Area */}
            <Card padding="sm" className="md:w-56 flex items-center gap-1.5">
              <div className="p-1 bg-primary/5 rounded-md text-primary">
                <Eye className="w-3 h-3" />
              </div>
              <Input 
                placeholder="Search..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-7 border-none shadow-none focus-visible:ring-0 text-[11px]" 
              />
            </Card>
          </div>

          {/* CV Table */}
          <Card padding="none" className="overflow-hidden border-border/50 shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-[9px] text-muted-foreground uppercase bg-muted/30 border-b border-border">
                  <tr>
                    <th className="px-3 py-2 font-bold">Document</th>
                    <th className="px-3 py-2 font-bold">Created Date</th>
                    <th className="px-3 py-2 font-bold">Usage</th>
                    <th className="px-3 py-2 font-bold w-20">Size</th>
                    <th className="px-3 py-2 font-bold text-right w-24">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredCvs.map((cv) => {
                    const usage = getUsageCount(cv.id);
                    const isSelected = previewCv?.id === cv.id;
                    const isDefault = defaultCvId === cv.id;
                    return (
                      <tr
                        key={cv.id}
                        onClick={() => setPreviewCv(cv)}
                        className={`transition-colors cursor-pointer group ${isSelected ? 'bg-primary/[0.03]' : 'hover:bg-muted/20'}`}>
                        
                        <td className="px-3 py-1.5">
                          <div className="flex items-center gap-1.5">
                            <div className="p-1 bg-background rounded-md border border-border shadow-sm group-hover:border-primary/30 transition-colors">
                              <File
                                className={`w-3 h-3 ${isSelected ? 'text-primary' : 'text-muted-foreground'}`} />
                            </div>
                            <div className="flex flex-col flex-1">
                              {editingCvId === cv.id ? (
                                <Input
                                  value={editName}
                                  onChange={(e) => setEditName(e.target.value)}
                                  onBlur={() => handleRename(cv.id, editName)}
                                  onKeyDown={(e) => e.key === 'Enter' && handleRename(cv.id, editName)}
                                  autoFocus
                                  className="h-6 text-[11px] py-0 px-1.5"
                                />
                              ) : (
                                <span 
                                  className="font-medium text-foreground hover:text-primary transition-colors cursor-text"
                                  onDoubleClick={(e) => {
                                    e.stopPropagation();
                                    setEditingCvId(cv.id);
                                    setEditName(cv.name);
                                  }}
                                  title="Double click to rename"
                                >
                                  {cv.name}
                                </span>
                              )}
                              {isDefault && (
                                <span className="text-[9px] text-primary font-bold uppercase tracking-wider flex items-center gap-0.5 mt-0.5">
                                  <CheckCircle2 className="w-2 h-2" /> Default
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-1.5 text-muted-foreground">
                          {formatDate(cv.created_at)}
                        </td>
                        <td className="px-3 py-1.5">
                          <Badge variant={usage > 0 ? 'primary' : 'default'} size="sm" className="h-4 px-1 text-[9px]">
                            {usage} jobs
                          </Badge>
                        </td>
                        <td className="px-3 py-1.5 text-muted-foreground">
                          {Math.floor(Math.random() * 500 + 100)} KB
                        </td>
                        <td className="px-3 py-1.5 text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="px-2"
                              onClick={(e) => { e.stopPropagation(); setSelectedCvForModal(cv); }}
                              title="Quick Info">
                              
                              <Maximize2 className="w-4 h-4 text-muted-foreground" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="px-2"
                              onClick={(e) => { e.stopPropagation(); handleDownload(cv); }}
                              title="Download">
                              
                              <Download className="w-4 h-4 text-muted-foreground" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="px-2 hover:text-destructive hover:bg-destructive/10"
                              onClick={(e) => handleDelete(cv.id, e)}
                              title="Delete">
                              
                              <Trash2 className="w-4 h-4 text-muted-foreground" />
                            </Button>
                          </div>
                        </td>
                      </tr>);

                  })}
                  {cvs.length === 0 &&
                  <tr>
                      <td
                      colSpan={5}
                      className="px-6 py-12 text-center text-muted-foreground">
                      
                        No CVs uploaded yet.
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Preview Panel - Drawer Style */}
        <AnimatePresence>
          {previewCv && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setPreviewCv(null)}
                className="fixed inset-0 bg-background/40 backdrop-blur-[2px] z-[40] lg:z-[40]"
              />
              
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="fixed right-0 top-0 h-full w-full max-w-md bg-card border-l border-border shadow-2xl z-[50] flex flex-col"
              >
                <div className="p-4 border-b border-border flex justify-between items-start bg-muted/30">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-primary/10 rounded-xl text-primary">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-foreground line-clamp-1">
                        {previewCv.name}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Uploaded {formatDate(previewCv.created_at)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setPreviewCv(null)}
                    className="p-1.5 text-muted-foreground hover:bg-muted rounded-lg transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-6">
                  {/* PDF Preview Area */}
                  <div className="aspect-[1/1.4] w-full bg-muted/20 border border-border rounded-xl flex flex-col items-center justify-center text-muted-foreground shadow-inner relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background/20 pointer-events-none" />
                    <FileText className="w-16 h-16 mb-4 opacity-10 group-hover:scale-110 transition-transform duration-500" />
                    <span className="text-sm font-semibold tracking-wide uppercase opacity-40">Document Preview</span>
                    <Badge variant="default" className="mt-4 bg-background/50 backdrop-blur-sm border-border/50">
                      Standard PDF Format
                    </Badge>
                  </div>

                  {/* usage stats or details */}
                  <div className="space-y-4">
                     <div className="flex items-center justify-between">
                        <h4 className="font-bold text-foreground flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-primary" />
                          Linked Applications
                        </h4>
                        <Badge variant="outline">{getUsageCount(previewCv.id)} Total</Badge>
                     </div>
                     
                     <div className="grid grid-cols-1 gap-3">
                        {mockApplications
                          .filter((app) => app.cv_id === previewCv.id)
                          .map((app) => (
                            <div
                              key={app.id}
                              className="group p-4 bg-muted/30 hover:bg-primary/[0.03] rounded-xl border border-border transition-all hover:border-primary/20"
                            >
                              <div className="flex justify-between items-start mb-1">
                                <span className="font-bold text-foreground group-hover:text-primary transition-colors">
                                  {app.position}
                                </span>
                                <Badge variant="outline" className="text-[10px] uppercase font-bold">Applied</Badge>
                              </div>
                              <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                                <FileText className="w-3 h-3" /> {app.company?.name}
                              </span>
                            </div>
                          ))}
                        
                        {getUsageCount(previewCv.id) === 0 && (
                          <div className="text-center py-10 bg-muted/10 rounded-xl border border-dashed border-border">
                            <p className="text-sm text-muted-foreground italic">
                              Not used in any applications yet.
                            </p>
                          </div>
                        )}
                     </div>
                  </div>
                </div>

                <div className="p-4 border-t border-border bg-muted/30 flex flex-col gap-2">
                  <div className="flex gap-2">
                    <Link href={`/cvs/${previewCv.id}`} className="flex-1">
                      <Button className="w-full h-10 gap-2 rounded-lg" variant="primary">
                        Open Workspace <ExternalLink className="w-3.5 h-3.5" />
                      </Button>
                    </Link>
                    <Button 
                      variant="outline" 
                      className="h-10 w-10 p-0 rounded-lg"
                      onClick={() => handleDownload(previewCv)}
                      title="Download PDF"
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  <Button 
                    variant={defaultCvId === previewCv.id ? "secondary" : "ghost"}
                    className="w-full h-9 rounded-lg font-bold text-xs"
                    onClick={() => handleSetDefault(previewCv.id)}
                    disabled={defaultCvId === previewCv.id}
                  >
                    {defaultCvId === previewCv.id ? (
                      <span className="flex items-center gap-2 text-primary">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Default CV
                      </span>
                    ) : "Mark as Primary Default"}
                  </Button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      {/* Quick Info Modal */}
      <AnimatePresence>
        {selectedCvForModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-background/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg"
            >
              <Card padding="none" className="overflow-hidden shadow-2xl border-primary/20 bg-card/95 backdrop-blur-md">
                <div className="p-4 border-b border-border flex justify-between items-start bg-primary/5">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-primary/10 rounded-xl text-primary">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-foreground line-clamp-1">{selectedCvForModal.name}</h3>
                      <p className="text-[11px] text-muted-foreground">ID: {selectedCvForModal.id}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setSelectedCvForModal(null)} 
                    className="p-1 rounded-md hover:bg-muted transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Added</p>
                      <p className="text-sm font-semibold text-foreground">{formatDate(selectedCvForModal.created_at)}</p>
                    </div>
                    <div className="space-y-1 text-right">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Usage</p>
                      <Badge variant="primary" className="text-xs">{getUsageCount(selectedCvForModal.id)} Jobs</Badge>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                       <h4 className="text-sm font-bold text-foreground">Quick Stats</h4>
                       <span className="text-[10px] text-primary font-bold uppercase">Mock Data</span>
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                       <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border">
                          <span className="text-sm text-muted-foreground">ATS Score Coverage</span>
                          <span className="text-sm font-bold text-emerald-500">89%</span>
                       </div>
                       <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border">
                          <span className="text-sm text-muted-foreground">Response Rate Trend</span>
                          <span className="text-sm font-bold text-primary">+12.4%</span>
                       </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-0 flex gap-2">
                  <Button 
                    className="flex-1 gap-2 h-9 text-xs" 
                    onClick={() => {
                      router.push(`/cvs/${selectedCvForModal.id}`);
                      setSelectedCvForModal(null);
                    }}
                  >
                    Open Workspace <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="outline" className="h-9 w-9 p-0" onClick={() => handleDownload(selectedCvForModal)} title="Download">
                    <Download className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </Card>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </DashboardLayout>);

}