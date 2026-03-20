import React from 'react';
import { Badge } from '../ui/Badge';
import { ApplicationStatus } from '@/lib/types';
interface StatusBadgeProps {
  status: ApplicationStatus;
  className?: string;
}
export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = {
    [ApplicationStatus.APPLIED]: {
      variant: 'default' as const,
      label: 'Applied'
    },
    [ApplicationStatus.INTERVIEW]: {
      variant: 'primary' as const,
      label: 'Interviewing'
    },
    [ApplicationStatus.OFFER]: {
      variant: 'warning' as const,
      label: 'Offer Received'
    },
    [ApplicationStatus.ACCEPTED]: {
      variant: 'success' as const,
      label: 'Accepted'
    },
    [ApplicationStatus.REJECTED]: {
      variant: 'destructive' as const,
      label: 'Rejected'
    }
  };
  const { variant, label } = config[status];
  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>);

}