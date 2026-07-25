"use client";
import React from 'react';

import {
  Users,
  Activity,
  Briefcase,
  Building2,
  MoreVertical,
  Shield } from
'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { mockUsers, mockApplications, mockCompanies } from '@/lib/mockData';
import { formatDate, getInitials } from '@/lib/utils';
export default function AdminDashboard() {
  const { isAdmin } = useAuth();
  if (!isAdmin) {
    return null /* Navigate removed */;
  }
  const stats = [
  {
    label: 'Total Users',
    value: mockUsers.length,
    icon: Users,
    color: 'text-primary',
    bg: 'bg-primary/10'
  },
  {
    label: 'Total Applications',
    value: mockApplications.length,
    icon: Briefcase,
    color: 'text-success',
    bg: 'bg-success/10'
  },
  {
    label: 'Companies Tracked',
    value: mockCompanies.length,
    icon: Building2,
    color: 'text-warning',
    bg: 'bg-warning/10'
  },
  {
    label: 'System Health',
    value: '99.9%',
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
          <Button variant="outline" size="sm">
            Export CSV
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
              <tr>
                <th className="px-6 py-4 font-medium">User</th>
                <th className="px-6 py-4 font-medium">Role</th>
                <th className="px-6 py-4 font-medium">Career Field</th>
                <th className="px-6 py-4 font-medium">Joined</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {mockUsers.map((user) =>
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
                    {user.role === 'ADMIN' ?
                  <Badge variant="primary" className="gap-1">
                        <Shield className="w-3 h-3" /> Admin
                      </Badge> :

                  <Badge variant="outline">User</Badge>
                  }
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">
                    {user.career_field || 'Not specified'}
                  </td>
                  <td className="px-6 py-4 text-muted-foreground">
                    {formatDate(user.created_at)}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Button variant="ghost" size="sm" className="px-2">
                      <MoreVertical className="w-4 h-4 text-muted-foreground" />
                    </Button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </DashboardLayout>);

}