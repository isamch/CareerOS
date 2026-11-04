"use client";
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';

import { motion, AnimatePresence } from 'framer-motion';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { RoleChangeModal } from '@/components/admin/RoleChangeModal';
import { EditUserModal } from '@/components/admin/EditUserModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { DetailSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

import { Role, type User } from '@/lib/types';
import {
  adminUserOverview,
  deleteUser,
  getProfile,
  setUserRole,
  updateUserProfile,
} from '@/lib/data';
import type { ProfilePatch } from '@/lib/data';
import { useAuth } from '@/contexts/AuthContext';
import type { AdminUserOverview } from '@/lib/data/admin';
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
  Edit2,
  UserCog
} from 'lucide-react';

type TabType = 'overview' | 'applications';

export default function AdminUserDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();

  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [overview, setOverview] = useState<AdminUserOverview>({
    applications: 0,
    companies: 0,
    tasks: 0,
    events: 0,
    goals: 0,
    cvs: 0
  });
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [roleLoading, setRoleLoading] = useState(false);
  const { user: currentUser } = useAuth();

  useEffect(() => {
    let cancelled = false;
    Promise.all([getProfile(params.id), adminUserOverview(params.id)])
      .then(([profile, stats]) => {
        if (cancelled) return;
        setUser(profile);
        setOverview(stats);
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

  const handleSaveProfile = async (patch: ProfilePatch) => {
    if (!user) return;
    setProfileLoading(true);
    try {
      const updated = await updateUserProfile(user.id, patch);
      setUser(updated);
      setEditModalOpen(false);
      toast.success('User updated.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update the user');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleRoleChange = async (role: Role) => {
    if (!user) return;
    const target = user;
    setRoleLoading(true);
    try {
      await setUserRole(target.id, role);
      if (target.id === currentUser?.id) {
        toast.success('Your role was updated. Redirecting...');
        window.location.assign('/dashboard');
        return;
      }
      setUser({ ...target, role });
      setRoleModalOpen(false);
      toast.success(`Role updated to ${role.toLowerCase()}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update the role');
    } finally {
      setRoleLoading(false);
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
    { id: 'applications', label: 'Applications', icon: <FileText className="w-4 h-4" />, count: overview.applications }
  ];

  const userStats = [
    { label: 'Applications', value: overview.applications, icon: FileText, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Companies', value: overview.companies, icon: Building2, color: 'text-warning', bg: 'bg-warning/10' },
    { label: 'Joined', value: formatDate(user.created_at), icon: Calendar, color: 'text-success', bg: 'bg-success/10' },
    { label: 'Role', value: user.role === 'ADMIN' ? 'Admin' : 'User', icon: Shield, color: 'text-accent', bg: 'bg-accent/10' }
  ];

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
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xl shrink-0">
            {getInitials(user.name)}
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-bold text-foreground">{user.name}</h1>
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
                <Building2 className="w-3.5 h-3.5" />
                {user.company || 'No company'}
              </span>
              <span className="flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5" />
                {user.career_field || 'No career field'}
              </span>
              <span className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                {user.timezone}
              </span>
            </div>
            <p className={user.bio ? 'text-sm text-muted-foreground' : 'text-sm italic text-muted-foreground'}>
              {user.bio || 'No bio yet'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 sm:shrink-0">
            <Button variant="outline" size="sm" onClick={() => setEditModalOpen(true)}>
              <Edit2 className="w-4 h-4" /> Edit profile
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setRoleModalOpen(true)}>
              <UserCog className="w-4 h-4" /> Change role
            </Button>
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
                    <p className="text-xs text-muted-foreground mb-1">Company</p>
                    <p className="text-sm text-foreground">{user.company || 'Not specified'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Career field</p>
                    <p className="text-sm text-foreground">{user.career_field || 'Not specified'}</p>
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
              <div className="px-6 py-4 border-b border-border">
                <h3 className="text-sm font-semibold text-foreground">Activity summary</h3>
                <p className="text-xs text-muted-foreground mt-1">Counts only — this user&apos;s content stays private.</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 p-6">
                {[
                  { label: 'Applications', value: overview.applications },
                  { label: 'Companies', value: overview.companies },
                  { label: 'Tasks', value: overview.tasks },
                  { label: 'Events', value: overview.events },
                  { label: 'Goals', value: overview.goals },
                  { label: 'CVs', value: overview.cvs }
                ].map((item) => (
                  <div key={item.label} className="rounded-lg border border-border/70 bg-muted/20 p-4">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">{item.label}</p>
                    <p className="text-2xl font-semibold text-foreground mt-1">{item.value}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </motion.div>
      </AnimatePresence>

      <EditUserModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        user={user}
        loading={profileLoading}
        onSave={handleSaveProfile}
      />

      <RoleChangeModal
        isOpen={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        userId={user.id}
        userName={user.name}
        currentRole={user.role}
        isSelf={user.id === currentUser?.id}
        loading={roleLoading}
        onConfirm={handleRoleChange}
      />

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
