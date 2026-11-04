import { describe, expect, it } from 'vitest';

import { ApplicationStatus } from './types';
import {
  formatDate,
  getInitials,
  getStatusColor,
  setDefaultTimeZone,
  toExternalUrl,
} from './utils';

describe('formatDate', () => {
  it('formats a date in the configured timezone', () => {
    setDefaultTimeZone('UTC');
    expect(formatDate('2026-01-15T23:30:00Z')).toBe('Jan 15, 2026');
  });

  it('accepts an explicit timezone override', () => {
    expect(formatDate('2026-01-15T23:30:00Z', 'Asia/Tokyo')).toBe('Jan 16, 2026');
  });
});

describe('toExternalUrl', () => {
  it('keeps http(s) urls', () => {
    expect(toExternalUrl('https://example.com/jobs')).toBe('https://example.com/jobs');
  });

  it('adds https to bare domains', () => {
    expect(toExternalUrl('example.com/jobs')).toBe('https://example.com/jobs');
  });

  it('rejects empty or unsafe values', () => {
    expect(toExternalUrl('')).toBeNull();
    expect(toExternalUrl('javascript:alert(1)')).toBeNull();
  });
});

describe('getInitials', () => {
  it('returns the first two initials', () => {
    expect(getInitials('Isam Chajia')).toBe('IC');
  });
});

describe('getStatusColor', () => {
  it('returns a distinct class for rejected applications', () => {
    expect(getStatusColor(ApplicationStatus.REJECTED)).toContain('destructive');
  });
});
