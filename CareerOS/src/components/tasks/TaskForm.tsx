import React, { useState } from 'react';
import { Task, TaskStatus, TaskType } from '@/lib/types';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { Textarea } from '../ui/Textarea';
interface TaskFormProps {
  initialData?: Task;
  onSubmit: (data: Partial<Task>) => void;
  onCancel: () => void;
}
export function TaskForm({ initialData, onSubmit, onCancel }: TaskFormProps) {
  const [formData, setFormData] = useState<Partial<Task>>({
    title: initialData?.title || '',
    description: initialData?.description || '',
    type: initialData?.type || TaskType.OTHER,
    status: initialData?.status || TaskStatus.TODO,
    due_date: initialData?.due_date ? initialData.due_date.split('T')[0] : ''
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
    if (!formData.title) newErrors.title = 'Task title is required';
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    // Format date properly if exists
    const submitData = {
      ...formData
    };
    if (submitData.due_date) {
      submitData.due_date = new Date(submitData.due_date).toISOString();
    } else {
      submitData.due_date = undefined;
    }
    onSubmit(submitData);
  };
  const typeOptions = [
  {
    value: TaskType.LEARNING,
    label: 'Learning'
  },
  {
    value: TaskType.APPLYING,
    label: 'Applying'
  },
  {
    value: TaskType.PREPARATION,
    label: 'Preparation'
  },
  {
    value: TaskType.NETWORKING,
    label: 'Networking'
  },
  {
    value: TaskType.OTHER,
    label: 'Other'
  }];

  const statusOptions = [
  {
    value: TaskStatus.TODO,
    label: 'To Do'
  },
  {
    value: TaskStatus.IN_PROGRESS,
    label: 'In Progress'
  },
  {
    value: TaskStatus.DONE,
    label: 'Done'
  }];

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Task Title"
        name="title"
        value={formData.title}
        onChange={handleChange}
        error={errors.title}
        placeholder="e.g. Update LinkedIn Profile"
        autoFocus />
      

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Select
          label="Task Type"
          name="type"
          value={formData.type}
          onChange={handleChange}
          options={typeOptions} />
        

        <Select
          label="Status"
          name="status"
          value={formData.status}
          onChange={handleChange}
          options={statusOptions} />
        
      </div>

      <Input
        label="Due Date"
        name="due_date"
        type="date"
        value={formData.due_date}
        onChange={handleChange} />
      

      <Textarea
        label="Description (Optional)"
        name="description"
        value={formData.description}
        onChange={handleChange}
        placeholder="Add any extra details or links here..."
        rows={3} />
      

      <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-border">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary">
          {initialData ? 'Save Changes' : 'Add Task'}
        </Button>
      </div>
    </form>);

}