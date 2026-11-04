"use client";
import { useState } from 'react';
import { AlertTriangle, Check, Shield, UserRound } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { Role } from '@/lib/types';

interface RoleChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  userName: string;
  currentRole: Role;
  isSelf?: boolean;
  loading?: boolean;
  onConfirm: (role: Role) => void | Promise<void>;
}

const options: { role: Role; label: string; description: string; icon: typeof Shield }[] = [
  {
    role: Role.USER,
    label: 'User',
    description: 'Standard access. Can only see and manage their own data.',
    icon: UserRound,
  },
  {
    role: Role.ADMIN,
    label: 'Admin',
    description: 'Full access. Can manage users, roles and platform settings.',
    icon: Shield,
  },
];

interface RoleChangeFormProps {
  userName: string;
  currentRole: Role;
  isSelf: boolean;
  loading: boolean;
  onClose: () => void;
  onConfirm: (role: Role) => void | Promise<void>;
}

function RoleChangeForm({ userName, currentRole, isSelf, loading, onClose, onConfirm }: RoleChangeFormProps) {
  const [selected, setSelected] = useState<Role>(currentRole);
  const willDemoteSelf = isSelf && selected === Role.USER && currentRole === Role.ADMIN;

  return (
    <>
      <div className="space-y-3">
        {options.map((option) => {
          const Icon = option.icon;
          const active = selected === option.role;
          return (
            <button
              key={option.role}
              type="button"
              onClick={() => setSelected(option.role)}
              aria-pressed={active}
              className={cn(
                'flex w-full items-start gap-4 rounded-xl border p-4 text-left transition-all',
                active
                  ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                  : 'border-border bg-card hover:border-primary/40 hover:bg-muted/40'
              )}
            >
              <span
                className={cn(
                  'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
                  active ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'
                )}
              >
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">{option.label}</span>
                  {currentRole === option.role && (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      Current
                    </span>
                  )}
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">{option.description}</span>
              </span>
              <span
                className={cn(
                  'mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
                  active ? 'border-primary bg-primary text-white' : 'border-input text-transparent'
                )}
              >
                <Check className="h-3 w-3" />
              </span>
            </button>
          );
        })}

        {willDemoteSelf && (
          <div className="flex items-start gap-3 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm text-warning-foreground">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              You are about to remove your own admin access, {userName}. You will be redirected to the
              dashboard and will not be able to open the admin panel again unless another admin
              promotes you.
            </p>
          </div>
        )}
      </div>

      <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={() => onConfirm(selected)}
          loading={loading}
          disabled={selected === currentRole || loading}
        >
          Update role
        </Button>
      </div>
    </>
  );
}

export function RoleChangeModal({
  isOpen,
  onClose,
  userId,
  userName,
  currentRole,
  isSelf = false,
  loading = false,
  onConfirm,
}: RoleChangeModalProps) {
  const handleClose = () => {
    if (!loading) onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Change role"
      description={`Update the access level for ${userName}.`}
      size="md"
    >
      <RoleChangeForm
        key={userId}
        userName={userName}
        currentRole={currentRole}
        isSelf={isSelf}
        loading={loading}
        onClose={handleClose}
        onConfirm={onConfirm}
      />
    </Modal>
  );
}
