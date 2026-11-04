"use client";
import React, { useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';

import {
  Users,
  Activity,
  Briefcase,
  Building2,
  MoreVertical,
  Shield,
  Eye,
  UserCog,
  Trash2,
  Download } from
'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { FloatingMenu } from '@/components/ui/FloatingMenu';
import { DeleteConfirmModal } from '@/components/ui/DeleteConfirmModal';
import { RoleChangeModal } from '@/components/admin/RoleChangeModal';
import { useAuth } from '@/contexts/AuthContext';
import {
  deleteUser as removeUser,
  listApplications,
  listCompanies,
  listUsers,
  setUserRole
} from '@/lib/data';
import { useAsyncData } from '@/lib/hooks/useAsyncData';
import { TableSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { formatDate, getInitials } from '@/lib/utils';
import { Role, type User } from '@/lib/types';

function exportUsersCSV(users: User[]) {
  const headers = ['Name', 'Email', 'Role', 'Company', 'Career Field', 'Timezone', 'Joined'];
  const rows = users.map(u => [
    u.name,
    u.email,
    u.role,
    u.company || '',
    u.career_field || '',
    u.timezone,
    formatDate(u.created_at)
  ]);
  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'users-export.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminDashboard() {
  const router = useRouter();
  const { isAdmin, user: currentUser } = useAuth();
  const toast = useToast();
  const { data: usersData, setData: setUsers, loading: usersLoading } = useAsyncData(() => listUsers(), []);
  const { data: applicationsData } = useAsyncData(() => listApplications(), []);
  const { data: companiesData } = useAsyncData(() => listCompanies(), []);
  const users = usersData ?? [];
  const applications = applicationsData ?? [];
  const companies = companiesData ?? [];
  const [actionUserId, setActionUserId] = useState<string | null>(null);
  const [roleUser, setRoleUser] = useState<User | null>(null);
  const [roleLoading, setRoleLoading] = useState(false);
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const actionBtnRef = useRef<HTMLButtonElement>(null);

  const openActionMenu = useCallback((userId: string, btn: HTMLButtonElement) => {
    actionBtnRef.current = btn;
    setActionUserId(userId);
  }, []);

  const changeRole = useCallback(
    async (role: Role) => {
      if (!roleUser || roleLoading) return;
      const target = roleUser;
      setRoleLoading(true);
      try {
        await setUserRole(target.id, role);
        setUsers((prev) => (prev ?? []).map((u) => (u.id === target.id ? { ...u, role } : u)));
        if (target.id === currentUser?.id) {
          toast.success('Your role was updated. Redirecting...');
          window.location.assign('/dashboard');
          return;
        }
        setRoleUser(null);
        toast.success(`${target.name} is now ${role.toLowerCase()}.`);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Could not update the role');
      } finally {
        setRoleLoading(false);
      }
    },
    [roleUser, roleLoading, setUsers, currentUser?.id, toast]
  );

  const deleteUser = useCallback(async () => {
    if (!deleteUserId || isDeleting) return;
    const userId = deleteUserId;
    setIsDeleting(true);
    setActionUserId(null);
    try {
      await removeUser(userId);
      setUsers((prev) => (prev ?? []).filter((u) => u.id !== userId));
      setDeleteUserId(null);
      toast.success('User deleted.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete the user');
    } finally {
      setIsDeleting(false);
    }
  }, [deleteUserId, setUsers, isDeleting, toast]);

  if (!isAdmin) {
    return null;
  }

  const stats = [
  {
    label: 'Total Users',
    value: users.length,
    icon: Users,
    color: 'text-primary',
    bg: 'bg-primary/10'
  },
  {
    label: 'Your Applications',
    value: applications.length,
    icon: Briefcase,
    color: 'text-success',
    bg: 'bg-success/10'
  },
  {
    label: 'Your Companies',
    value: companies.length,
    icon: Building2,
    color: 'text-warning',
    bg: 'bg-warning/10'
  },
  {
    label: 'Admins',
    value: users.filter((u) => u.role === Role.ADMIN).length,
    icon: Activity,
    color: 'text-accent',
    bg: 'bg-accent/10'
  }];

  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle="System overview and user management">
      
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, i) =>
        <Card key={i} padding="md" className="flex items-center gap-4">
            <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                {stat.label}
              </p>
              <h3 className="text-2xl font-bold text-foreground">
                {stat.value}
              </h3>
            </div>
          </Card>
        )}
      </div>

      {/* Users Table */}
      <Card padding="none" className="overflow-hidden">
        <div className="p-6 border-b border-border flex justify-between items-center bg-muted/20">
          <div>
            <h3 className="text-lg font-semibold text-foreground">
              User Management
            </h3>
            <p className="text-sm text-muted-foreground">
              Manage platform users and their roles
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => exportUsersCSV(users)}>
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
        </div>

        {usersLoading ? (
          <div className="p-6"><TableSkeleton rows={5} columns={5} /></div>
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
              <tr>
                <th className="px-6 py-4 font-medium">User</th>
                <th className="px-6 py-4 font-medium">Role</th>
                <th className="px-6 py-4 font-medium">Company</th>
                <th className="px-6 py-4 font-medium">Career Field</th>
                <th className="px-6 py-4 font-medium">Joined</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((user) =>
              <tr
                key={user.id}
                className="hover:bg-muted/50 transition-colors">
                
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                        {getInitials(user.name)}
                      </div>
                      <div>
                        <div className="font-medium text-foreground">
                          {user.name}
                        </div>
                        <div className="text-muted-foreground text-xs">
                          {user.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {user.role === 'ADMIN' ?
                    <Badge variant="primary" className="gap-1">
                          <Shield className="w-3 h-3" /> Admin
                        </Badge> :

                    <Badge variant="outline">User</Badge>
                    }
                      <button
                        type="button"
                        onClick={() => setRoleUser(user)}
                        className="text-xs font-medium text-primary hover:underline"
                      >
                        Change
                      </button>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">
                    {user.company || 'Not specified'}
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">
                    {user.career_field || 'Not specified'}
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">
                    {formatDate(user.created_at)}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="px-2"
                      onClick={(e) => openActionMenu(user.id, e.currentTarget)}
                    >
                      <MoreVertical className="w-4 h-4 text-muted-foreground" />
                    </Button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        )}
      </Card>

      <FloatingMenu
        open={!!actionUserId}
        onClose={() => setActionUserId(null)}
        triggerRef={actionBtnRef}
        width={180}
        align="right"
      >
        <div className="py-1">
          <button
            onClick={() => { router.push(`/admin/users/${actionUserId}`); setActionUserId(null); }}
            className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-foreground hover:bg-primary/10 transition-colors"
          >
            <Eye className="w-4 h-4 text-muted-foreground" />
            View User
          </button>
          <button
            onClick={() => {
              const target = users.find((u) => u.id === actionUserId);
              if (target) setRoleUser(target);
              setActionUserId(null);
            }}
            className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-foreground hover:bg-primary/10 transition-colors"
          >
            <UserCog className="w-4 h-4 text-muted-foreground" />
            Change Role
          </button>
          <div className="h-px bg-border my-1" />
          <button
            onClick={() => { setDeleteUserId(actionUserId); setActionUserId(null); }}
            className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Delete User
          </button>
        </div>
      </FloatingMenu>

      <RoleChangeModal
        isOpen={!!roleUser}
        onClose={() => setRoleUser(null)}
        userId={roleUser?.id ?? ''}
        userName={roleUser?.name ?? ''}
        currentRole={roleUser?.role ?? Role.USER}
        isSelf={roleUser?.id === currentUser?.id}
        loading={roleLoading}
        onConfirm={changeRole}
      />

      <DeleteConfirmModal
        isOpen={!!deleteUserId}
        onClose={() => setDeleteUserId(null)}
        onConfirm={deleteUser}
        loading={isDeleting}
        title="Delete User"
        description={`Are you sure you want to delete ${users.find(u => u.id === deleteUserId)?.name || 'this user'}? This action cannot be undone.`}
      />
    </DashboardLayout>);

}