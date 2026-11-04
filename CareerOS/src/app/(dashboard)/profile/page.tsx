"use client";
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Globe,
  Camera,
  Bell,
  Shield,
  Palette,
  CheckCircle2,
  ChevronDown } from
'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { FloatingMenu } from '@/components/ui/FloatingMenu';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/contexts/AuthContext';
import { updateProfile } from '@/lib/data';
import { useTheme } from '@/contexts/ThemeContext';
import { getInitials } from '@/lib/utils';
// Custom Toggle Switch Component
const Toggle = ({
  label,
  description,
  defaultChecked = false




}: {label: string;description: string;defaultChecked?: boolean;}) => {
  const [checked, setChecked] = useState(defaultChecked);
  return (
    <div className="flex items-center justify-between py-3">
      <div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
      </div>
      <button
        type="button"
        onClick={() => setChecked(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${checked ? 'bg-primary' : 'bg-muted-foreground/30'}`}>
        
        <span
          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${checked ? 'translate-x-4' : 'translate-x-0'}`} />
        
      </button>
    </div>);

};
export default function ProfilePage() {
  const { user } = useAuth();
  const toast = useToast();
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<
    'general' | 'notifications' | 'security' | 'appearance'>(
    'general');
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const { isDark } = useTheme();
  const selectStyle = { backgroundColor: isDark ? '#1e293b' : '#f8fafc', color: isDark ? '#f8fafc' : '#0f172a' };
  const [timezoneDropdownOpen, setTimezoneDropdownOpen] = useState(false);
  const [timezoneValue, setTimezoneValue] = useState(user?.timezone || 'Africa/Casablanca');
  const timezoneRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('[data-dropdown]')) {
        setTimezoneDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, []);
  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    setIsSaving(true);
    try {
      await updateProfile({
        name: (formData.get('name') as string) || user?.name || '',
        career_field: (formData.get('career_field') as string) || null,
        company: (formData.get('company') as string) || null,
        bio: (formData.get('bio') as string) || null,
        timezone: timezoneValue
      });
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
      toast.success('Profile settings saved.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save the settings');
    } finally {
      setIsSaving(false);
    }
  };
  const handlePreferencesNotice = () => {
    toast.info('Notification and security preferences are not stored yet.');
  };
  if (!user) return null;
  const tabs = [
  {
    id: 'general',
    label: 'General',
    icon: User
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: Bell
  },
  {
    id: 'security',
    label: 'Security',
    icon: Shield
  },
  {
    id: 'appearance',
    label: 'Appearance',
    icon: Palette
  }] as
  const;
  return (
    <DashboardLayout
      title="Profile Settings"
      subtitle="Manage your account preferences">
      
      <div className="flex flex-col md:flex-row gap-6">
        {/* Sidebar Navigation */}
        <div className="w-full md:w-56 shrink-0 space-y-3">
          <div className="flex flex-col items-center text-center p-3.5 bg-card border border-border rounded-xl shadow-sm">
            <div className="relative mb-3 group cursor-pointer">
              <div className="w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center text-lg font-bold border-2 border-background shadow-sm">
                {getInitials(user.name)}
              </div>
              <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="w-4 h-4 text-white" />
              </div>
            </div>
            <h3 className="font-bold text-foreground text-sm">{user.name}</h3>
            <p className="text-[10px] text-muted-foreground mb-2">{user.email}</p>
            <Badge variant="primary" size="sm" className="h-3.5 text-[9px] px-1.5 uppercase font-bold tracking-tight">
              {user.role}
            </Badge>
          </div>

          <nav className="flex md:flex-col gap-1 overflow-x-auto pb-1.5 md:pb-0">
            {tabs.map((tab) =>
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded text-[11px] font-bold transition-colors whitespace-nowrap ${activeTab === tab.id ? 'bg-primary/20 text-primary border border-primary/20' : 'text-muted-foreground hover:bg-primary/10 hover:text-foreground border border-transparent'}`}>
              
                <tab.icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            )}
          </nav>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{
                opacity: 0,
                y: 10
              }}
              animate={{
                opacity: 1,
                y: 0
              }}
              exit={{
                opacity: 0,
                y: -10
              }}
              transition={{
                duration: 0.2
              }}>
              
              <Card padding="none" className="relative overflow-hidden">
                {/* Success Toast Overlay */}
                <AnimatePresence>
                  {showSuccess &&
                  <motion.div
                    initial={{ opacity: 0, y: -50 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="absolute top-0 left-0 right-0 bg-success text-white px-4 py-2.5 text-sm font-medium flex items-center justify-center gap-2 z-10">
                    <CheckCircle2 className="w-4 h-4" /> Settings saved successfully
                  </motion.div>
                  }
                </AnimatePresence>

                {activeTab === 'general' &&
                  <form onSubmit={handleSave} className="p-6 space-y-6">
                    <div className="pb-4 border-b border-border">
                      <h3 className="text-base font-bold text-foreground">Personal Information</h3>
                      <p className="text-xs text-muted-foreground mt-1">Update your basic profile details.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <Input label="Full Name" name="name" defaultValue={user.name} />
                      <Input label="Email Address" defaultValue={user.email} disabled />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <Input
                        label="Company"
                        name="company"
                        defaultValue={user.company}
                        placeholder="e.g. Acme Inc."
                      />
                      <Input
                        label="Career Field"
                        name="career_field"
                        defaultValue={user.career_field}
                        placeholder="e.g. Frontend Developer"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div data-dropdown onClick={(e) => e.stopPropagation()} className="space-y-1.5">
                        <label className="block text-sm font-medium leading-5 text-foreground">Timezone</label>
                        <button
                          type="button"
                          data-dropdown
                          ref={timezoneRef}
                          onClick={() => setTimezoneDropdownOpen(!timezoneDropdownOpen)}
                          className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 transition-all"
                          style={selectStyle}
                        >
                          <span className="text-sm text-foreground font-medium">
                            {timezoneValue}
                          </span>
                          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${timezoneDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>
                        <FloatingMenu
                          open={timezoneDropdownOpen}
                          onClose={() => setTimezoneDropdownOpen(false)}
                          triggerRef={timezoneRef}
                        >
                          {[
                            { value: 'America/New_York', label: 'Eastern Time (ET)' },
                            { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
                            { value: 'Europe/London', label: 'London (GMT)' },
                            { value: 'Africa/Casablanca', label: 'Casablanca (WET)' },
                          ].map(({ value, label }) => (
                            <button
                              key={value}
                              type="button"
                              onClick={() => { setTimezoneValue(value); setTimezoneDropdownOpen(false); }}
                              className={`w-full flex items-center px-3 py-2 text-sm transition-colors ${
                                timezoneValue === value ? 'bg-primary/10 text-primary font-medium' : 'text-foreground hover:bg-primary/10'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </FloatingMenu>
                      </div>
                    </div>

                    <Textarea
                      label="Bio"
                      name="bio"
                      defaultValue={user.bio}
                      rows={4}
                      placeholder="Write a short bio..."
                    />

                    <div className="pt-4 border-t border-border">
                      <Button type="submit" loading={isSaving}>
                        Save Changes
                      </Button>
                    </div>
                  </form>
                }

                {activeTab === 'notifications' &&
                  <div className="p-6 space-y-6">
                    <div className="pb-4 border-b border-border">
                      <h3 className="text-base font-bold text-foreground">Notification Preferences</h3>
                      <p className="text-xs text-muted-foreground mt-1">Control how and when you receive alerts.</p>
                    </div>

                    <div className="divide-y divide-border">
                      <Toggle label="Interview Reminders" description="Get an email 24 hours before an interview." defaultChecked={true} />
                      <Toggle label="Application Updates" description="Notify me when an application status changes." defaultChecked={true} />
                      <Toggle label="Weekly Digest" description="Receive a weekly summary of your job search progress." defaultChecked={false} />
                      <Toggle label="Goal Alerts" description="Get notified when you reach a goal milestone." defaultChecked={true} />
                    </div>

                    <div className="pt-4 border-t border-border">
                      <Button onClick={handlePreferencesNotice} loading={isSaving}>
                        Save Preferences
                      </Button>
                    </div>
                  </div>
                }

                {activeTab === 'security' &&
                  <div className="p-6 space-y-6">
                    <div className="pb-4 border-b border-border">
                      <h3 className="text-base font-bold text-foreground">Change Password</h3>
                      <p className="text-xs text-muted-foreground mt-1">Ensure your account is using a strong password to stay secure.</p>
                    </div>

                    <div className="space-y-5 max-w-md">
                      <Input label="Current Password" type="password" />
                      <Input label="New Password" type="password" />
                      <Input label="Confirm New Password" type="password" />
                      <Button onClick={handlePreferencesNotice} loading={isSaving}>
                        Update Password
                      </Button>
                    </div>

                    <div className="pt-6 border-t border-border space-y-4">
                      <h3 className="text-base font-bold text-foreground">Active Sessions</h3>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-4 bg-muted/40 rounded-xl border border-border">
                          <div className="flex items-center gap-3">
                            <Globe className="w-5 h-5 text-primary" />
                            <div>
                              <p className="text-sm font-medium text-foreground">Chrome on macOS</p>
                              <p className="text-xs text-muted-foreground">Casablanca, Morocco</p>
                            </div>
                          </div>
                          <Badge variant="success">Current Session</Badge>
                        </div>
                        <div className="flex items-center justify-between p-4 bg-background rounded-xl border border-border">
                          <div className="flex items-center gap-3">
                            <Globe className="w-5 h-5 text-muted-foreground" />
                            <div>
                              <p className="text-sm font-medium text-foreground">Safari on iPhone</p>
                              <p className="text-xs text-muted-foreground">Last active 2 hours ago</p>
                            </div>
                          </div>
                          <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/15">
                            Revoke
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                }

                {activeTab === 'appearance' &&
                  <div className="p-6 space-y-6">
                    <div className="pb-4 border-b border-border">
                      <h3 className="text-base font-bold text-foreground">Appearance</h3>
                      <p className="text-xs text-muted-foreground mt-1">Customize how CareerOS looks on your device.</p>
                    </div>

                    <div className="space-y-3">
                      <label className="text-sm font-medium text-foreground block">Theme Preference</label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div
                          onClick={() => theme !== 'light' && toggleTheme()}
                          className={`cursor-pointer rounded-xl border-2 p-4 flex flex-col items-center gap-3 transition-all ${theme === 'light' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}>
                          <div className="w-full h-20 bg-[#f8fafc] rounded-md border border-[#e2e8f0] flex flex-col gap-2 p-2">
                            <div className="w-full h-3 bg-[#e2e8f0] rounded-sm" />
                            <div className="w-2/3 h-3 bg-[#6c63ff] rounded-sm opacity-20" />
                          </div>
                          <span className="text-sm font-medium text-foreground">Light</span>
                        </div>
                        <div
                          onClick={() => theme !== 'dark' && toggleTheme()}
                          className={`cursor-pointer rounded-xl border-2 p-4 flex flex-col items-center gap-3 transition-all ${theme === 'dark' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}>
                          <div className="w-full h-20 bg-[#0f172a] rounded-md border border-[#334155] flex flex-col gap-2 p-2">
                            <div className="w-full h-3 bg-[#334155] rounded-sm" />
                            <div className="w-2/3 h-3 bg-[#818cf8] rounded-sm opacity-20" />
                          </div>
                          <span className="text-sm font-medium text-foreground">Dark</span>
                        </div>
                      </div>
                    </div>
                  </div>
                }
              </Card>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </DashboardLayout>);

}