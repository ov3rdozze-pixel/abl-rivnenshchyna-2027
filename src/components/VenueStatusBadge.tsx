import React from 'react';
import { VenueBadge } from '../types';

interface VenueStatusBadgeProps {
  badge?: VenueBadge;
  compact?: boolean;
}

export const VenueStatusBadge: React.FC<VenueStatusBadgeProps> = ({ badge, compact = false }) => {
  if (!badge) return null;

  const styles: Record<Exclude<VenueBadge, ''>, string> = {
    'Вдома': 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35',
    'На виїзді': 'bg-sky-500/15 text-sky-400 border-sky-500/35',
    'Нейтрал.': 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  };

  return (
    <span
      className={`inline-flex items-center justify-center rounded border font-bold uppercase tracking-wider whitespace-nowrap leading-none ${
        compact
          ? 'text-[8px] px-1 py-0.5'
          : 'text-[9px] sm:text-[10px] px-1.5 py-0.5'
      } ${styles[badge]}`}
    >
      {badge}
    </span>
  );
};
