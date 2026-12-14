import React from 'react';
import { X, Check, Layers, Shield } from 'lucide-react';
import { DEPARTMENTS } from '../data/departments';
import { IconRenderer } from './IconRenderer';
import { useEmergency } from '../context/EmergencyContext';

export const DepartmentSwitcherModal = ({ isOpen, onClose, currentDeptId = 'fire', onSelectDept }) => {
  const { emergencies } = useEmergency();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden transform transition-all animate-scale-up max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="bg-slate-950 text-white px-6 py-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white">Switch Emergency Department Portal</h2>
              <p className="text-xs text-slate-400">
                Select any of the 13 dedicated department command dashboards
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 13 Departments Grid */}
        <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {DEPARTMENTS.map((dept) => {
            const isSelected = dept.id.toLowerCase() === currentDeptId.toLowerCase();
            
            // Count active for this dept
            const activeCount = emergencies.filter(
              (e) =>
                e.status !== 'RESOLVED' &&
                e.status !== 'CLOSED' &&
                (e.primaryDepartment?.toLowerCase() === dept.id.toLowerCase() ||
                  (Array.isArray(e.additionalDepartments) &&
                    e.additionalDepartments.map((d) => d.toLowerCase()).includes(dept.id.toLowerCase())))
            ).length;

            return (
              <button
                key={dept.id}
                type="button"
                onClick={() => onSelectDept(dept.id)}
                className={`p-4 rounded-2xl border-2 text-left transition-all flex items-start gap-3 relative group hover:shadow-md ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/50 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
                  style={{
                    backgroundColor: dept.lightColor || `${dept.color}15`,
                    color: dept.color
                  }}
                >
                  <IconRenderer name={dept.icon} size={22} color={dept.color} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                      {dept.name}
                    </span>
                    {isSelected && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                  </div>

                  <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                    {dept.tagline}
                  </p>

                  <div className="flex items-center gap-2 mt-2">
                    {activeCount > 0 ? (
                      <span className="text-[10px] font-extrabold bg-red-100 text-red-700 px-2 py-0.5 rounded-md border border-red-200 animate-pulse">
                        ● {activeCount} Alert{activeCount > 1 ? 's' : ''}
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md">
                        ● Ready
                      </span>
                    )}
                    <span className="text-[10px] font-mono text-slate-400">
                      {dept.hotline}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
