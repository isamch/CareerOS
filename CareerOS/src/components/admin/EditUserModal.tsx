"use client";
import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import type { ProfilePatch } from '@/lib/data';
import type { User } from '@/lib/types';

interface EditUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User;
  loading?: boolean;
  onSave: (patch: ProfilePatch) => void | Promise<void>;
}

const TIMEZONES = [
  { value: 'UTC', label: 'UTC' },
  { value: 'Africa/Casablanca', label: 'Casablanca (WET)' },
  { value: 'Europe/London', label: 'London (GMT)' },
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
];

interface EditUserFormProps {
  user: User;
  loading: boolean;
  onClose: () => void;
  onSave: (patch: ProfilePatch) => void | Promise<void>;
}

function EditUserForm({ user, loading, onClose, onSave }: EditUserFormProps) {
  const [name, setName] = useState(user.name);
  const [company, setCompany] = useState(user.company ?? '');
  const [careerField, setCareerField] = useState(user.career_field ?? '');
  const [timezone, setTimezone] = useState(user.timezone);
  const [bio, setBio] = useState(user.bio ?? '');

  const timezoneOptions = TIMEZONES.some((option) => option.value === timezone)
    ? TIMEZONES
    : [{ value: timezone, label: timezone }, ...TIMEZONES];

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) return;
    void onSave({
      name: name.trim(),
      company: company.trim() || null,
      career_field: careerField.trim() || null,
      timezone,
      bio: bio.trim() || null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Input
          label="Full name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="User name"
          required
        />
        <Input label="Email address" value={user.email} disabled />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Input
          label="Company"
          value={company}
          onChange={(event) => setCompany(event.target.value)}
          placeholder="e.g. Acme Inc."
        />
        <Input
          label="Career field"
          value={careerField}
          onChange={(event) => setCareerField(event.target.value)}
          placeholder="e.g. Frontend Developer"
        />
      </div>

      <Select
        label="Timezone"
        value={timezone}
        onChange={(event) => setTimezone(event.target.value)}
        options={timezoneOptions}
      />

      <Textarea
        label="Bio"
        value={bio}
        onChange={(event) => setBio(event.target.value)}
        rows={4}
        placeholder="Write a short bio..."
      />

      <div className="flex justify-end gap-3 border-t border-border pt-4">
        <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" loading={loading} disabled={!name.trim()}>
          Save changes
        </Button>
      </div>
    </form>
  );
}

export function EditUserModal({ isOpen, onClose, user, loading = false, onSave }: EditUserModalProps) {
  const handleClose = () => {
    if (!loading) onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Edit profile"
      description={`Update ${user.name}'s profile information.`}
      size="lg"
    >
      <EditUserForm key={user.id} user={user} loading={loading} onClose={handleClose} onSave={onSave} />
    </Modal>
  );
}
