import React from 'react';
import { AlertOctagon, X, ShieldAlert, MapPin, Phone, Building2 } from 'lucide-react';
import { getDepartmentById } from '../data/departments';

export const SOSConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,
  primaryDeptId = 'fire',
  additionalDeptIds = [],
  locationData = null,
  userName = ''
}) => {
  if (!isOpen) return null;

  const primaryDept = getDepartmentById(primaryDeptId);
  const additionalDepts = (additionalDeptIds || []).map((id) => getDepartmentById(id));

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border-4 border-red-500 overflow-hidden transform transition-all animate-scale-up">
        
        {/* Red Warning Emergency Banner */}
        <div className="bg-gradient-to-r from-red-600 via-red-500 to-red-700 text-white px-6 py-5 flex items-center justify-between relative overflow-hidden">
          <div className="flex items-center gap-3.5 z-10">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center animate-pulse">
              <AlertOctagon className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-widest text-red-100">
                🚨 CRITICAL SOS CONFIRMATION
              </div>
              <h2 className="text-2xl font-black tracking-tight text-white">
                Send Emergency SOS?
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-black/20 hover:bg-black/40 text-white flex items-center justify-center transition-all z-10"
            title="Cancel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          <p className="text-slate-700 text-sm font-medium leading-relaxed mb-5">
            This will <strong className="text-red-600 font-bold">immediately alert</strong> the emergency command center, transmit your live GPS coordinates, and mobilize first-responder rescue squads.
          </p>

          {/* Department Dispatch Target Cards */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 mb-5 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-slate-600" /> Units to be alerted
            </div>

            {/* Primary Department */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-white border-2 border-red-300 shadow-sm">
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white shadow-sm"
                  style={{ backgroundColor: primaryDept.color }}
                >
                  ●
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-red-600">
                    Primary Responding Department
                  </div>
                  <div className="text-sm font-black text-slate-900">{primaryDept.name}</div>
                </div>
              </div>
              <span className="text-xs font-bold text-red-600 bg-red-50 px-2.5 py-1 rounded-full border border-red-200">
                Priority 1
              </span>
            </div>

            {/* Additional Linked Departments */}
            {additionalDepts.length > 0 && (
              <div>
                <div className="text-[11px] font-bold text-slate-500 mb-1.5">
                  Coordinated Assistance:
                </div>
                <div className="flex flex-wrap gap-2">
                  {additionalDepts.map((d) => (
                    <span
                      key={d.id}
                      className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-lg border shadow-xs"
                      style={{
                        backgroundColor: d.lightColor || '#F1F5F9',
                        color: d.color,
                        borderColor: `${d.color}40`
                      }}
                    >
                      <span>●</span> {d.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Location preview */}
            <div className="flex items-center gap-2 text-xs text-slate-600 pt-2 border-t border-slate-200/80">
              <MapPin className="w-4 h-4 text-red-500 shrink-0" />
              <span className="truncate font-medium">
                {locationData?.address || 'Current Live GPS Location (Detected)'}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3.5 px-4 rounded-xl border-2 border-slate-300 hover:border-slate-400 bg-white hover:bg-slate-100 text-slate-700 font-bold text-sm transition-all active:scale-98"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={onConfirm}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-black text-sm tracking-wide shadow-lg shadow-red-600/30 transition-all active:scale-98 flex items-center justify-center gap-2 animate-pulse"
            >
              <ShieldAlert className="w-5 h-5" />
              YES, SEND SOS
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
