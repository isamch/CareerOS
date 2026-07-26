import React, { useState, useRef, useEffect } from 'react';
import { Task, TaskStatus, TaskType } from '@/lib/types';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Textarea } from '../ui/Textarea';
import { Calendar, ChevronDown } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
interface TaskFormProps {
  initialData?: Task;
  onSubmit: (data: Partial<Task>) => void;
  onCancel: () => void;
}
export function TaskForm({ initialData, onSubmit, onCancel }: TaskFormProps) {
  const { isDark } = useTheme();
  const selectStyle = { backgroundColor: isDark ? '#1e293b' : '#f8fafc', color: isDark ? '#f8fafc' : '#0f172a' };
  const dropdownStyle = { backgroundColor: isDark ? '#1e293b' : '#ffffff', boxShadow: isDark ? '0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.4)' : '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)' };
  const [isDateDropdownOpen, setIsDateDropdownOpen] = useState(false);
  const [calendarDate, setCalendarDate] = useState(new Date());
  const dateDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dateDropdownRef.current && !dateDropdownRef.current.contains(e.target as Node)) {
        setIsDateDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
        <div className="space-y-1.5" onClick={(e) => e.stopPropagation()}>
          <label className="text-sm font-medium text-foreground">Task Type</label>
          <input type="hidden" name="type" value={formData.type} />
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsDateDropdownOpen(false)}
              className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 transition-all"
              style={selectStyle}
            >
              <span className={`text-xs font-bold uppercase tracking-tight px-1.5 py-0.5 rounded border ${
                formData.type === 'LEARNING' ? 'bg-primary/10 text-primary border-primary/20' :
                formData.type === 'APPLYING' ? 'bg-success/10 text-success border-success/20' :
                formData.type === 'PREPARATION' ? 'bg-warning/10 text-warning-foreground border-warning/20' :
                formData.type === 'NETWORKING' ? 'bg-accent/10 text-accent border-accent/20' :
                'bg-muted text-muted-foreground border-border'
              }`}>
                {formData.type}
              </span>
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>
        </div>

        <div className="space-y-1.5" onClick={(e) => e.stopPropagation()}>
          <label className="text-sm font-medium text-foreground">Status</label>
          <input type="hidden" name="status" value={formData.status} />
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsDateDropdownOpen(false)}
              className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 transition-all"
              style={selectStyle}
            >
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                formData.status === 'TODO' ? 'bg-muted text-muted-foreground' :
                formData.status === 'IN_PROGRESS' ? 'bg-primary/20 text-primary' :
                'bg-success/20 text-success'
              }`}>
                {formData.status === 'TODO' ? 'To Do' : formData.status === 'IN_PROGRESS' ? 'In Progress' : 'Done'}
              </span>
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium text-foreground">Due Date</label>
        <div className="relative" ref={dateDropdownRef}>
          <button
            type="button"
            onClick={() => setIsDateDropdownOpen(!isDateDropdownOpen)}
            className="w-full h-10 px-3 rounded-lg border border-input text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 transition-all"
            style={selectStyle}
          >
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
              <span className={!formData.due_date ? 'text-muted-foreground' : ''}>
                {formData.due_date ? new Date(formData.due_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Select due date'}
              </span>
            </div>
            <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isDateDropdownOpen ? 'rotate-180' : ''}`} />
          </button>
          {isDateDropdownOpen && (
            <div
              className="absolute z-[100] w-[280px] mt-1 rounded-lg border border-border shadow-xl p-3"
              style={dropdownStyle}
            >
              <div className="flex items-center justify-between mb-3">
                <button type="button" onClick={() => setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1))} className="p-1 rounded hover:bg-primary/10 transition-colors">
                  <ChevronDown className="w-4 h-4 text-muted-foreground rotate-90" />
                </button>
                <span className="text-sm font-semibold text-foreground">
                  {calendarDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </span>
                <button type="button" onClick={() => setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1))} className="p-1 rounded hover:bg-primary/10 transition-colors">
                  <ChevronDown className="w-4 h-4 text-muted-foreground -rotate-90" />
                </button>
              </div>
              <div className="grid grid-cols-7 gap-0.5 mb-1">
                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
                  <div key={d} className="text-[10px] font-semibold text-muted-foreground text-center py-1">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-0.5">
                {(() => {
                  const year = calendarDate.getFullYear();
                  const month = calendarDate.getMonth();
                  const firstDay = new Date(year, month, 1).getDay();
                  const daysInMonth = new Date(year, month + 1, 0).getDate();
                  const daysInPrevMonth = new Date(year, month, 0).getDate();
                  const today = new Date();
                  const cells: React.ReactNode[] = [];
                  for (let i = 0; i < firstDay; i++) {
                    const day = daysInPrevMonth - firstDay + i + 1;
                    cells.push(
                      <button key={`prev-${i}`} type="button" className="w-8 h-8 text-xs rounded-md text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => setCalendarDate(new Date(year, month - 1, day))}>
                        {day}
                      </button>
                    );
                  }
                  for (let day = 1; day <= daysInMonth; day++) {
                    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const isSelected = formData.due_date === dateStr;
                    const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
                    cells.push(
                      <button
                        key={`current-${day}`}
                        type="button"
                        onClick={() => { setFormData({...formData, due_date: dateStr}); setIsDateDropdownOpen(false); }}
                        className={`w-8 h-8 text-xs rounded-md transition-colors flex items-center justify-center font-medium ${
                          isSelected ? 'bg-primary text-white' :
                          isToday ? 'bg-primary/10 text-primary ring-1 ring-primary/30' :
                          'text-foreground hover:bg-primary/10'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  }
                  const remaining = 42 - cells.length;
                  for (let i = 1; i <= remaining; i++) {
                    cells.push(
                      <button key={`next-${i}`} type="button" className="w-8 h-8 text-xs rounded-md text-muted-foreground/40 hover:bg-muted/50 transition-colors flex items-center justify-center" onClick={() => setCalendarDate(new Date(year, month + 1, i))}>
                        {i}
                      </button>
                    );
                  }
                  return cells;
                })()}
              </div>
              <div className="mt-2 pt-2 border-t border-border flex justify-between">
                <button type="button" onClick={() => { setFormData({...formData, due_date: ''}); setIsDateDropdownOpen(false); }} className="text-xs text-muted-foreground hover:text-foreground">Clear</button>
                <button
                  type="button"
                  onClick={() => {
                    const today = new Date();
                    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                    setFormData({...formData, due_date: dateStr});
                    setCalendarDate(today);
                    setIsDateDropdownOpen(false);
                  }}
                  className="text-xs text-primary font-medium hover:underline"
                >
                  Today
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      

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