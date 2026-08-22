import React from 'react';
import { AttendanceStatus, LeaveStatus } from '../types.ts';

interface StatusBadgeProps {
  status: AttendanceStatus | LeaveStatus | 'Paid' | 'Processed' | 'Pending' | 'Active' | 'Inactive' | string;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';

  let colorClasses = 'bg-surface-raised/80 text-muted border-divider-strong';

  switch (status) {
    case 'Present':
    case 'Approved':
    case 'Paid':
    case 'Active':
    case 'Resolved':
      colorClasses = 'bg-emerald-950/60 text-emerald-400 border-emerald-800/60';
      break;
    case 'Absent':
    case 'Rejected':
    case 'Inactive':
    case 'Cancelled':
      colorClasses = 'bg-rose-950/60 text-rose-400 border-rose-800/60';
      break;
    case 'Half Day':
    case 'Pending':
      colorClasses = 'bg-amber-950/60 text-amber-400 border-amber-800/60';
      break;
    case 'Leave':
    case 'Processed':
      colorClasses = 'bg-indigo-950/60 text-indigo-400 border-indigo-800/60';
      break;
    case 'Paid Leave':
      colorClasses = 'bg-purple-950/60 text-purple-400 border-purple-800/60';
      break;
    case 'Sick Leave':
      colorClasses = 'bg-blue-950/60 text-blue-400 border-blue-800/60';
      break;
    case 'Unpaid Leave':
      colorClasses = 'bg-background text-subtle border-divider-strong';
      break;
  }

  return (
    <span
      className={`inline-flex items-center justify-center font-medium rounded border whitespace-nowrap leading-none ${sizeClasses} ${colorClasses}`}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 opacity-80 bg-current" />
      {status}
    </span>
  );
};
