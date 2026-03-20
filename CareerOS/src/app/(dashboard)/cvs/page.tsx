"use client";
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Upload,
  Trash2,
  Download,
  Eye,
  MoreVertical,
  File,
  CheckCircle2,
  X } from
'lucide-react';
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
  const mostUsedCv = [...cvs].sort(
    (a, b) => getUsageCount(b.id) - getUsageCount(a.id)
  )[0];
  return (
    <DashboardLayout
      title="CV Management"
      subtitle="Organize and track your resume versions">
      
      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Card padding="md" className="flex items-center gap-4">
          <div className="p-3 bg-primary/10 rounded-full text-primary">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              Total Documents
            </p>
            <h3 className="text-xl font-bold text-foreground">
              {cvs.length} CVs
            </h3>
          </div>
        </Card>
        <Card padding="md" className="flex items-center gap-4">
          <div className="p-3 bg-success/10 rounded-full text-success">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              Most Used
            </p>
            <h3 className="text-sm font-bold text-foreground truncate w-48">
              {mostUsedCv?.name || 'None'}
            </h3>
          </div>
        </Card>
        <Card padding="md" className="flex items-center gap-4">
          <div className="p-3 bg-accent/10 rounded-full text-accent">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              Last Upload
            </p>
            <h3 className="text-sm font-bold text-foreground">
              {cvs.length > 0 ? formatDate(cvs[0].created_at) : 'Never'}
            </h3>
          </div>
        </Card>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Main Content: Upload + Table */}
        <div className="flex-1 space-y-8">
          {/* Compact Upload Area */}
          <Card padding="md" className="bg-muted/30 border-dashed border-2">
            <form
              onSubmit={handleUpload}
              className="flex flex-col sm:flex-row items-center gap-4">
              
              <div className="flex items-center gap-3 flex-1 w-full">
                <div className="p-2 bg-background rounded-md shadow-sm border border-border">
                  <Upload className="w-5 h-5 text-muted-foreground" />
                </div>
                <div className="flex-1">
                  <Input
                    placeholder="Enter CV name (e.g., Frontend Resume 2026)"
                    value={uploadName}
                    onChange={(e) => setUploadName(e.target.value)}
                    className="bg-background h-9"
                    required />
                  
                </div>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <span className="text-xs text-muted-foreground hidden md:inline-block">
                  PDF, DOC up to 10MB
                </span>
                <Button
                  type="submit"
                  loading={isUploading}
                  className="w-full sm:w-auto">
                  
                  Upload CV
                </Button>
              </div>
            </form>
          </Card>

          {/* CV Table */}
          <Card padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
                  <tr>
                    <th className="px-6 py-4 font-medium">Document</th>
                    <th className="px-6 py-4 font-medium">Created Date</th>
                    <th className="px-6 py-4 font-medium">Usage</th>
                    <th className="px-6 py-4 font-medium">Size</th>
                    <th className="px-6 py-4 font-medium text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {cvs.map((cv) => {
                    const usage = getUsageCount(cv.id);
                    const isSelected = previewCv?.id === cv.id;
                    return (
                      <tr
                        key={cv.id}
                        onClick={() => setPreviewCv(cv)}
                        className={`transition-colors cursor-pointer ${isSelected ? 'bg-primary/5' : 'hover:bg-muted/30'}`}>
                        
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <File
                              className={`w-5 h-5 ${isSelected ? 'text-primary' : 'text-muted-foreground'}`} />
                            
                            <span className="font-medium text-foreground">
                              {cv.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-muted-foreground">
                          {formatDate(cv.created_at)}
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant={usage > 0 ? 'primary' : 'default'}>
                            {usage} applications
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-muted-foreground">
                          {Math.floor(Math.random() * 500 + 100)} KB
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="px-2"
                              title="Preview">
                              
                              <Eye className="w-4 h-4 text-muted-foreground" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="px-2"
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

        {/* Preview Panel */}
        <AnimatePresence>
          {previewCv &&
          <motion.div
            initial={{
              opacity: 0,
              x: 20,
              width: 0
            }}
            animate={{
              opacity: 1,
              x: 0,
              width: '320px'
            }}
            exit={{
              opacity: 0,
              x: 20,
              width: 0
            }}
            className="hidden lg:block shrink-0">
            
              <Card className="h-full flex flex-col sticky top-24">
                <div className="p-4 border-b border-border flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold text-foreground break-all">
                      {previewCv.name}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Uploaded {formatDate(previewCv.created_at)}
                    </p>
                  </div>
                  <button
                  onClick={() => setPreviewCv(null)}
                  className="p-1 text-muted-foreground hover:bg-muted rounded">
                  
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex-1 bg-muted/30 border border-border rounded-lg flex flex-col items-center justify-center text-muted-foreground mb-6 min-h-[300px]">
                    <FileText className="w-12 h-12 mb-2 opacity-20" />
                    <span className="text-sm font-medium">PDF Preview</span>
                    <span className="text-xs opacity-50 mt-1">
                      Simulated view
                    </span>
                  </div>

                  <div>
                    <h4 className="text-sm font-medium text-foreground mb-3">
                      Linked Applications
                    </h4>
                    <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2">
                      {mockApplications.
                    filter((app) => app.cv_id === previewCv.id).
                    map((app) =>
                    <div
                      key={app.id}
                      className="text-xs p-2 bg-muted/50 rounded border border-border">
                      
                            <span className="font-medium text-foreground block">
                              {app.position}
                            </span>
                            <span className="text-muted-foreground">
                              {app.company?.name}
                            </span>
                          </div>
                    )}
                      {getUsageCount(previewCv.id) === 0 &&
                    <p className="text-xs text-muted-foreground italic">
                          Not used in any applications yet.
                        </p>
                    }
                    </div>
                  </div>
                </div>

                <div className="p-4 border-t border-border">
                  <Button className="w-full" variant="outline">
                    Set as Default CV
                  </Button>
                </div>
              </Card>
            </motion.div>
          }
        </AnimatePresence>
      </div>
    </DashboardLayout>);

}