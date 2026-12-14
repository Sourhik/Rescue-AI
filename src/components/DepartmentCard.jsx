import React from 'react';
import { IconRenderer } from './IconRenderer';
import { Check, PhoneCall } from 'lucide-react';

const ACCENT_BY_DEPT = {
  police: 'bg-blue-50 text-blue-700',
  fire: 'bg-orange-50 text-orange-700',
  ambulance: 'bg-red-50 text-red-700',
  medical: 'bg-rose-50 text-rose-700',
  disaster: 'bg-amber-50 text-amber-700',
  electricity: 'bg-yellow-50 text-yellow-700',
  gas: 'bg-cyan-50 text-cyan-700',
  traffic: 'bg-orange-50 text-orange-700',
  women: 'bg-fuchsia-50 text-fuchsia-700',
  child: 'bg-purple-50 text-purple-700',
  senior: 'bg-indigo-50 text-indigo-700',
  animal: 'bg-green-50 text-green-700',
  volunteer: 'bg-teal-50 text-teal-700',
  other: 'bg-slate-100 text-slate-700',
};

export const DepartmentCard = ({ department, activeCount = 0, onSelect, isSelected = false }) => {
  const { id, name, icon, tagline, hotline } = department;
  const accentClass = ACCENT_BY_DEPT[id?.toLowerCase()] || 'bg-red-50 text-red-700';

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={() => onSelect(department)}
      className={`department-card group relative flex min-h-36 flex-col items-start justify-between rounded-[28px] border bg-white p-4 text-left shadow-[0_10px_20px_rgba(239,68,68,0.08)] transition-all duration-200 ease-out sm:min-h-40 sm:p-5 ${
        isSelected
          ? 'selected border-red-500 bg-gradient-to-br from-red-50 to-white ring-2 ring-red-500/20 shadow-[0_18px_32px_rgba(239,68,68,0.18)]'
          : 'border-[#f3d5d5] hover:-translate-y-1 hover:border-red-200 hover:shadow-[0_14px_25px_rgba(239,68,68,0.12)]'
      } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600`}
    >
      <div className="flex w-full items-start justify-between gap-2">
        <span className={`flex size-11 items-center justify-center rounded-2xl ${accentClass}`}>
          <IconRenderer name={icon} size={21} />
        </span>

        <span
          className={`flex size-6 items-center justify-center rounded-full transition-all duration-200 ${
            isSelected
              ? 'bg-red-600 text-white shadow-sm'
              : 'border border-red-100 bg-white text-transparent group-hover:border-red-200'
          }`}
          aria-hidden="true"
        >
          <Check size={14} strokeWidth={3} />
        </span>
      </div>

      <div className="mt-3 w-full">
        <span className="block text-sm font-bold leading-5 text-slate-900 sm:text-base">
          {name}
        </span>
        <span className="mt-0.5 block text-[11px] leading-4 text-[#6b7280] line-clamp-1">
          {tagline}
        </span>
      </div>

      <div className="mt-3 flex w-full items-center justify-between text-[11px] font-semibold">
        <span className="inline-flex items-center gap-1 text-[#6b7280]">
          <PhoneCall className="w-3 h-3 text-[#E96F75]" />
          {hotline}
        </span>
        {activeCount > 0 && (
          <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700 border border-red-200">
            {activeCount} active
          </span>
        )}
      </div>
    </button>
  );
};
