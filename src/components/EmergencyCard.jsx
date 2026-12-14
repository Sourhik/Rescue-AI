import React from 'react';
import { Clock, MapPin, Shield, ChevronRight, AlertOctagon } from 'lucide-react';
import { getDepartmentById } from '../data/departments';
import { StatusBadge } from './StatusBadge';
import { IconRenderer } from './IconRenderer';

export const EmergencyCard = ({ emergency, onClick }) => {
  if (!emergency) return null;

  const primaryDept = getDepartmentById(emergency.primaryDepartment);
  const isSOS = ['SOS', 'CRITICAL'].includes(String(emergency.priority || '').toUpperCase());
  const timeFormatted = new Date(emergency.emergencyTime).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <div
      onClick={() => onClick && onClick(emergency)}
      className="emergency-card bg-white rounded-2xl p-4 border border-slate-200 hover:border-slate-300 hover:shadow-md cursor-pointer transition-all duration-200 flex flex-col justify-between group"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md flex items-center gap-1 ${
                isSOS ? 'bg-red-100 text-red-700 border border-red-200' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {isSOS && <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-ping"></span>}
              {isSOS ? 'SOS' : 'NORMAL'}
            </span>
            <span className="font-mono text-xs font-bold text-slate-500">
              {emergency.emergencyId}
            </span>
          </div>

          <StatusBadge status={emergency.status} size="sm" />
        </div>

        <div className="flex items-start gap-3 my-2">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
            style={{
              backgroundColor: primaryDept.lightColor || `${primaryDept.color}20`,
              color: primaryDept.color
            }}
          >
            <IconRenderer name={primaryDept.icon} size={20} color={primaryDept.color} />
          </div>

          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
              {emergency.emergencyType}
            </h4>
            <div className="text-xs font-semibold text-slate-500 flex items-center gap-1 mt-0.5">
              <span>{primaryDept.name}</span>
              {emergency.additionalDepartments?.length > 0 && (
                <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded">
                  +{emergency.additionalDepartments.length} depts
                </span>
              )}
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-600 line-clamp-2 my-2 font-normal bg-slate-50 p-2 rounded-lg border border-slate-100">
          {emergency.description}
        </p>
      </div>

      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400 mt-2">
        <span className="flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" /> {timeFormatted}
        </span>
        <span className="flex items-center gap-1 text-blue-600 font-bold group-hover:translate-x-0.5 transition-transform">
          View SOS Status <ChevronRight className="w-4 h-4" />
        </span>
      </div>
    </div>
  );
};
