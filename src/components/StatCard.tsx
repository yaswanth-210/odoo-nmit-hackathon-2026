import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  id?: string;
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  iconColor?: string;
  badge?: {
    text: string;
    type?: 'neutral' | 'success' | 'warning' | 'error' | 'purple';
  };
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  id,
  title,
  value,
  subtitle,
  icon: Icon,
  iconColor = 'text-indigo-400',
  badge,
  onClick,
}) => {
  let badgeColor = 'bg-surface-raised text-subtle border-divider-strong';
  if (badge?.type === 'success') badgeColor = 'bg-emerald-950/60 text-emerald-400 border-emerald-800/60';
  if (badge?.type === 'warning') badgeColor = 'bg-amber-950/60 text-amber-400 border-amber-800/60';
  if (badge?.type === 'error') badgeColor = 'bg-rose-950/60 text-rose-400 border-rose-800/60';
  if (badge?.type === 'purple') badgeColor = 'bg-purple-950/60 text-purple-400 border-purple-800/60';

  return (
    <div
      id={id}
      onClick={onClick}
      className={`p-4 bg-[#111726] border border-slate-300/80 dark:border-divider/80 rounded-md flex flex-col justify-between transition-all ${
        onClick ? 'cursor-pointer hover:border-divider-strong hover:bg-[#151c2f]' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-[12px] font-medium text-subtle tracking-wide">{title}</span>
        <div className={`p-1.5 rounded bg-slate-100/50 dark:bg-surface-raised/50 border border-divider-strong/50 ${iconColor}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="flex items-baseline justify-between gap-2 mt-1">
        <div className="text-xl font-semibold text-primary tracking-tight font-mono">{value}</div>
        {badge && (
          <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${badgeColor}`}>
            {badge.text}
          </span>
        )}
      </div>
      {subtitle && <p className="text-[11px] text-slate-500 mt-1.5 truncate">{subtitle}</p>}
    </div>
  );
};
