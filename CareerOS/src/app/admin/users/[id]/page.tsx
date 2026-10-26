"use client";
import React, { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';

import { motion, AnimatePresence } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { DetailSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

import {
  User,
  Application,
  ApplicationStatus
} from '@/lib/types';
import { deleteUser, getProfile, listApplications, updateUserProfile } from '@/lib/data';
import { getInitials, formatDate, formatRelativeDate } from '@/lib/utils';
import {
  ArrowLeft,
  Shield,
  Mail,
  Briefcase,
  Globe,
  Calendar,
  Trash2,
  FileText,
  Building2,
  Edit2
} from 'lucide-react';

type TabType = 'overview' | 'applications';

function InlineEdit({ value, onSave, type = 'text', placeholder }: {
  value: string;
  onSave: (val: string) => void;
  type?: 'text' | 'textarea';
  placeholder?: string;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [tempValue, setTempValue] = useState(value);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  useEffect(() => {
    if (!isEditing) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (inputRef.current && !inputRef.current.contains(e.target as Node)) {
        setIsEditing(false);
        if (tempValue !== value) onSave(tempValue);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isEditing, tempValue, value, onSave]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && type !== 'textarea') {
      setIsEditing(false);
      if (tempValue !== value) onSave(tempValue);
    }
    if (e.key === 'Escape') {
      setTempValue(value);
      setIsEditing(false);
    }
  };

  if (isEditing) {
    if (type === 'textarea') {
      return (
        <Textarea
          ref={inputRef as any}
          value={tempValue}
          onChange={e => setTempValue(e.target.value)}
          onBlur={() => { setIsEditing(false); if (tempValue !== value) onSave(tempValue); }}
          onKeyDown={handleKeyDown}
          className="min-h-[80px] text-sm bg-background border-primary/50 w-full text-foreground"
          placeholder={placeholder}
        />
      );
    }
    return (
      <Input
        ref={inputRef as any}
        value={tempValue}
        onChange={e => setTempValue(e.target.value)}
        onBlur={() => { setIsEditing(false); if (tempValue !== value) onSave(tempValue); }}
        onKeyDown={handleKeyDown}
        className="text-sm bg-background border-primary/50 w-full text-foreground"
        placeholder={placeholder}
      />
    );
  }

  return (
    <button
      onClick={() => { setTempValue(value); setIsEditing(true); }}
      className="group flex items-center gap-2 text-left hover:bg-primary/5 rounded-md px-1.5 -mx-1.5 py-0.5 transition-colors"
    >
      <span className={value ? '' : 'text-muted-foreground italic'}>
        {value || placeholder || 'Click to edit'}
      </span>
      <Edit2 className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
    </button>
  );
}

export default function AdminUserDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();

  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userApps, setUserApps] = useState<Application[]>([]);
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getProfile(params.id), listApplications(params.id)])
      .then(([profile, applications]) => {
        if (cancelled) return;
        setUser(profile);
        setUserApps(applications);
      })
      .catch((error: unknown) => {
        console.error('Could not load the user', error);
        toast.error('Could not load the user.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [params.id, toast]);

  const updateUser = async (field: 'name' | 'career_field' | 'bio', value: string) => {
    setUser(prev => prev ? { ...prev, [field]: value } : prev);
    try {
      await updateUserProfile(params.id, { [field]: value });
      toast.success('User updated.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update the user');
    }
  };

  const handleDelete = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteUser(params.id);
      setShowDeleteModal(false);
      toast.success('User deleted.');
      router.push('/admin');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the user');
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout title="Loading…" subtitle="Admin panel">
        <DetailSkeleton />
      </DashboardLayout>
    );
  }

  if (!user) {
    return (
      <DashboardLayout title="User Not Found" subtitle="Admin panel">
        <EmptyState icon={Shield} title="User not found" description="The user you are looking for does not exist.">
          <Button variant="outline" onClick={() => router.push('/admin')}>
            <ArrowLeft className="w-4 h-4" /> Back to Admin
          </Button>
        </EmptyState>
      </DashboardLayout>
    );
  }

  const tabs: { id: TabType; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: <Shield className="w-4 h-4" /> },
    { id: 'applications', label: 'Applications', icon: <FileText className="w-4 h-4" />, count: userApps.length }
  ];

  const userStats = [
    { label: 'Applications', value: userApps.length, icon: FileText, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Companies', value: [...new Set(userApps.map(a => a.company_id).filter(Boolean))].length, icon: Building2, color: 'text-warning', bg: 'bg-warning/10' },
    { label: 'Joined', value: formatDate(user.created_at), icon: Calendar, color: 'text-success', bg: 'bg-success/10' },
    { label: 'Role', value: user.role === 'ADMIN' ? 'Admin' : 'User', icon: Shield, color: 'text-accent', bg: 'bg-accent/10' }
  ];

  const getStatusBadge = (status: ApplicationStatus) => {
    switch (status) {
      case ApplicationStatus.APPLIED: return <Badge variant="outline">Applied</Badge>;
      case ApplicationStatus.INTERVIEW: return <Badge variant="warning">Interview</Badge>;
      case ApplicationStatus.OFFER: return <Badge variant="primary">Offer</Badge>;
      case ApplicationStatus.ACCEPTED: return <Badge variant="success">Accepted</Badge>;
      case ApplicationStatus.REJECTED: return <Badge variant="destructive">Rejected</Badge>;
    }
  };

  return (
    <DashboardLayout
      title={user.name}
      subtitle={`@${user.email}`}
    >
      {/* Back Button */}
      <button
        onClick={() => router.push('/admin')}
        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Admin Panel
      </button>

      {/* Hero Header */}
      <Card padding="lg" className="mb-6">
        <div className="flex items-start gap-5">
          <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xl shrink-0">
            {getInitials(user.name)}
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="text-xl font-bold text-foreground">
                <InlineEdit
                  value={user.name}
                  onSave={v => updateUser('name', v)}
                  placeholder="User name"
                />
              </div>
              {user.role === 'ADMIN' ?
                <Badge variant="primary" className="gap-1"><Shield className="w-3 h-3" /> Admin</Badge> :
                <Badge variant="outline">User</Badge>
              }
            </div>
            <div className="text-sm text-muted-foreground flex items-center gap-4 flex-wrap">
              <span className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" />
                <span className="text-sm text-muted-foreground">{user.email}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5" />
                <InlineEdit value={user.career_field || ''} onSave={v => updateUser('career_field', v)} placeholder="Career field" />
              </span>
              <span className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                {user.timezone}
              </span>
            </div>
            <div className="text-sm">
              <InlineEdit
                value={user.bio || ''}
                onSave={v => updateUser('bio', v)}
                type="textarea"
                placeholder="No bio yet"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {userStats.map((s, i) =>
          <Card key={i} padding="md" className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${s.bg} ${s.color}`}>
              <s.icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">{s.label}</p>
              <p className="text-lg font-bold text-foreground">{s.value}</p>
            </div>
          </Card>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border mb-6">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.icon}
            {tab.label}
            {tab.count !== undefined && (
              <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                activeTab === tab.id ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.15 }}
        >
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* User Details */}
              <Card padding="lg">
                <h4 className="text-sm font-semibold text-foreground mb-4">Account Details</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">User ID</p>
                    <p className="text-sm text-foreground font-mono">{user.id}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Timezone</p>
                    <p className="text-sm text-foreground">{user.timezone}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Created</p>
                    <p className="text-sm text-foreground">{formatDate(user.created_at)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Last Updated</p>
                    <p className="text-sm text-foreground">{formatRelativeDate(user.updated_at)}</p>
                  </div>
                </div>
              </Card>

              {/* Danger Zone */}
              <Card padding="lg" className="border-destructive/30">
                <h4 className="text-sm font-semibold text-destructive mb-2">Danger Zone</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Permanently delete this user and all associated data. This action cannot be undone.
                </p>
                <Button variant="destructive" size="sm" onClick={() => setShowDeleteModal(true)}>
                  <Trash2 className="w-4 h-4" /> Delete User
                </Button>
              </Card>
            </div>
          )}

          {activeTab === 'applications' && (
            <Card padding="none" className="overflow-hidden">
              {userApps.length === 0 ? (
                <div className="p-10">
                  <EmptyState
                    icon={FileText}
                    title="No applications"
                    description="This user hasn't submitted any applications yet."
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
                      <tr>
                        <th className="px-6 py-4 font-medium">Position</th>
                        <th className="px-6 py-4 font-medium">Company</th>
                        <th className="px-6 py-4 font-medium">Status</th>
                        <th className="px-6 py-4 font-medium">Applied</th>
                        <th className="px-6 py-4 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {userApps.map(app => (
                        <tr key={app.id} className="hover:bg-muted/50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="font-medium text-foreground">{app.position}</div>
                          </td>
                          <td className="px-6 py-4 text-muted-foreground">
                            <div className="flex items-center gap-2">
                              <Building2 className="w-3.5 h-3.5" />
                              {app.company?.name || 'Unknown'}
                            </div>
                          </td>
                          <td className="px-6 py-4">{getStatusBadge(app.status)}</td>
                          <td className="px-6 py-4 text-muted-foreground">{formatDate(app.applied_at)}</td>
                          <td className="px-6 py-4 text-right">
                            <Button variant="ghost" size="sm" onClick={() => router.push(`/applications/${app.id}`)}>
                              View
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}
        </motion.div>
      </AnimatePresence>

      <DeleteConfirmModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        loading={isDeleting}
        title="Delete User"
        description={`Are you sure you want to delete ${user.name}? This action cannot be undone.`}
      />
    </DashboardLayout>
  );
}
