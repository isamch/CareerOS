import React, { useState } from 'react';
import { Application, ApplicationStatus, Company } from '@/lib/types';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { Textarea } from '../ui/Textarea';
interface ApplicationFormProps {
  initialData?: Application;
  companies: Company[];
  onSubmit: (data: Partial<Application>) => void;
  onCancel: () => void;
}
export function ApplicationForm({
  initialData,
  companies,
  onSubmit,
  onCancel
}: ApplicationFormProps) {
  const [formData, setFormData] = useState<Partial<Application>>({
    position: initialData?.position || '',
    company_id: initialData?.company_id || '',
    status: initialData?.status || ApplicationStatus.APPLIED,
    salary_range: initialData?.salary_range || '',
    source: initialData?.source || '',
    notes: initialData?.notes || ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const handleChange = (
  e: React.ChangeEvent<
    HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>

  {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: ''
      }));
    }
  };
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Validation
    const newErrors: Record<string, string> = {};
    if (!formData.position) newErrors.position = 'Position is required';
    if (!formData.company_id) newErrors.company_id = 'Company is required';
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    onSubmit(formData);
  };
  const companyOptions = companies.map((c) => ({
    value: c.id,
    label: c.name
  }));
  const statusOptions = [
  {
    value: ApplicationStatus.APPLIED,
    label: 'Applied'
  },
  {
    value: ApplicationStatus.INTERVIEW,
    label: 'Interviewing'
  },
  {
    value: ApplicationStatus.OFFER,
    label: 'Offer Received'
  },
  {
    value: ApplicationStatus.ACCEPTED,
    label: 'Accepted'
  },
  {
    value: ApplicationStatus.REJECTED,
    label: 'Rejected'
  }];

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Position Title"
        name="position"
        value={formData.position}
        onChange={handleChange}
        error={errors.position}
        placeholder="e.g. Senior Frontend Engineer"
        autoFocus />
      

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Select
          label="Company"
          name="company_id"
          value={formData.company_id}
          onChange={handleChange}
          options={companyOptions}
          error={errors.company_id}
          placeholder="Select a company..." />
        

        <Select
          label="Status"
          name="status"
          value={formData.status}
          onChange={handleChange}
          options={statusOptions} />
        
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Salary Range"
          name="salary_range"
          value={formData.salary_range}
          onChange={handleChange}
          placeholder="e.g. $120k - $150k" />
        

        <Input
          label="Source"
          name="source"
          value={formData.source}
          onChange={handleChange}
          placeholder="e.g. LinkedIn, Referral" />
        
      </div>

      <Textarea
        label="Notes"
        name="notes"
        value={formData.notes}
        onChange={handleChange}
        placeholder="Any details about the application, interview process, etc."
        rows={4} />
      

      <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-border">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary">
          {initialData ? 'Save Changes' : 'Add Application'}
        </Button>
      </div>
    </form>);

}