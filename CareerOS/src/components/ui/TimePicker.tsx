"use client";
import React, { useRef, useState, useEffect } from 'react';
import { Clock, ChevronDown } from 'lucide-react';
import { FloatingMenu } from './FloatingMenu';

interface TimePickerProps {
  value: string; // "HH:MM" format
  onChange: (time: string) => void;
  placeholder?: string;
  className?: string;
}

const HOURS = Array.from({ length: 12 }, (_, i) => String(i === 0 ? 12 : i).padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

function to12h(time: string): { hour: string; minute: string; period: 'AM' | 'PM' } {
  if (!time) return { hour: '10', minute: '00', period: 'AM' };
  const [h, m] = time.split(':').map(Number);
  return {
    hour: String(h === 0 ? 12 : h > 12 ? h - 12 : h).padStart(2, '0'),
    minute: String(m).padStart(2, '0'),
    period: h >= 12 ? 'PM' : 'AM',
  };
}

function to24h(hour: string, minute: string, period: 'AM' | 'PM'): string {
  let h = parseInt(hour, 10);
  if (period === 'AM' && h === 12) h = 0;
  else if (period === 'PM' && h !== 12) h += 12;
  return `${String(h).padStart(2, '0')}:${minute}`;
}

export function TimePicker({ value, onChange, placeholder = 'Select time', className = '' }: TimePickerProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const { hour, minute, period } = to12h(value);

  const [selHour, setSelHour] = useState(hour);
  const [selMin, setSelMin] = useState(minute);
  const [selPeriod, setSelPeriod] = useState<'AM' | 'PM'>(period);

  useEffect(() => {
    const t = to12h(value);
    setSelHour(t.hour);
    setSelMin(t.minute);
    setSelPeriod(t.period);
  }, [value]);

  const applyTime = (h: string, m: string, p: 'AM' | 'PM') => {
    onChange(to24h(h, m, p));
  };

  const colBtn = (active: boolean) =>
    `w-10 h-9 rounded-lg text-sm font-medium transition-all flex items-center justify-center ${
      active
        ? 'bg-primary text-white shadow-sm'
        : 'text-foreground hover:bg-primary/10'
    }`;

  return (
    <div className={className} data-dropdown onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        data-dropdown
        ref={triggerRef}
        onClick={() => setOpen(!open)}
        className="w-full h-9 px-2 rounded-lg border border-border bg-muted text-sm text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary hover:border-primary/40 transition-all"
      >
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
          <span className={value ? 'text-foreground font-medium' : 'text-muted-foreground'}>
            {value ? `${hour}:${minute} ${period}` : placeholder}
          </span>
        </div>
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <FloatingMenu open={open} onClose={() => setOpen(false)} triggerRef={triggerRef}>
        <div className="p-3">
          <div className="grid grid-cols-3 gap-3">
            {/* Hours */}
            <div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5 text-center">Hour</p>
              <div className="max-h-48 overflow-y-auto rounded-lg border border-border bg-muted/30 p-1 space-y-0.5 scrollbar-thin">
                {HOURS.map(h => (
                  <button key={h} type="button"
                    onClick={() => { setSelHour(h); applyTime(h, selMin, selPeriod); }}
                    className={colBtn(selHour === h)}>
                    {h}
                  </button>
                ))}
              </div>
            </div>

            {/* Minutes */}
            <div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5 text-center">Min</p>
              <div className="max-h-48 overflow-y-auto rounded-lg border border-border bg-muted/30 p-1 space-y-0.5 scrollbar-thin">
                {MINUTES.map(m => (
                  <button key={m} type="button"
                    onClick={() => { setSelMin(m); applyTime(selHour, m, selPeriod); }}
                    className={colBtn(selMin === m)}>
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* AM/PM */}
            <div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5 text-center">Period</p>
              <div className="rounded-lg border border-border bg-muted/30 p-1 space-y-0.5">
                {(['AM', 'PM'] as const).map(p => (
                  <button key={p} type="button"
                    onClick={() => { setSelPeriod(p); applyTime(selHour, selMin, p); }}
                    className={colBtn(selPeriod === p)}>
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-border flex justify-between">
            <button type="button" onClick={() => { const now = new Date(); const m = String(now.getMinutes()).padStart(2, '0'); const p: 'AM' | 'PM' = now.getHours() >= 12 ? 'PM' : 'AM'; const h12 = String(now.getHours() === 0 ? 12 : now.getHours() > 12 ? now.getHours() - 12 : now.getHours()).padStart(2, '0'); setSelHour(h12); setSelMin(m); setSelPeriod(p); applyTime(h12, m, p); }} className="text-xs text-primary font-medium hover:underline">Now</button>
            <button type="button" onClick={() => setOpen(false)} className="text-xs text-muted-foreground hover:text-foreground">Done</button>
          </div>
        </div>
      </FloatingMenu>
    </div>
  );
}
