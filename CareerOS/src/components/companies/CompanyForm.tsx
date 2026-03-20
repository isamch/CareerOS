import React, { useState } from 'react';
import { Company } from '@/lib/types';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Textarea } from '../ui/Textarea';
interface CompanyFormProps {
  initialData?: Company;
  onSubmit: (data: Partial<Company>) => void;
  onCancel: () => void;
}
export function CompanyForm({
  initialData,
  onSubmit,
  onCancel
}: CompanyFormProps) {
  const [formData, setFormData] = useState<Partial<Company>>({
    name: initialData?.name || '',
    location: initialData?.location || '',
    website: initialData?.website || '',
    hr_email: initialData?.hr_email || '',
    linkedin: initialData?.linkedin || '',
    notes: initialData?.notes || ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const handleChange = (
  e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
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
    if (!formData.name) newErrors.name = 'Company name is required';
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    onSubmit(formData);
  };
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Company Name"
        name="name"
        value={formData.name}
        onChange={handleChange}
        error={errors.name}
        placeholder="e.g. Google"
        autoFocus />
      

      <Input
        label="Location"
        name="location"
        value={formData.location}
        onChange={handleChange}
        placeholder="e.g. Mountain View, CA or Remote" />
      

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Website"
          name="website"
          value={formData.website}
          onChange={handleChange}
          placeholder="https://..." />
        

        <Input
          label="HR / Contact Email"
          name="hr_email"
          type="email"
          value={formData.hr_email}
          onChange={handleChange}
          placeholder="careers@company.com" />
        
      </div>

      <Input
        label="LinkedIn Profile"
        name="linkedin"
        value={formData.linkedin}
        onChange={handleChange}
        placeholder="https://linkedin.com/company/..." />
      

      <Textarea
        label="Notes"
        name="notes"
        value={formData.notes}
        onChange={handleChange}
        placeholder="Any details about the company culture, products, etc."
        rows={3} />
      

      <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-border">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary">
          {initialData ? 'Save Changes' : 'Add Company'}
        </Button>
      </div>
    </form>);

}