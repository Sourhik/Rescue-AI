import React from 'react';
import { Phone, Navigation, Shield, User, Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { getDepartmentById } from '../data/departments';
import { StatusBadge } from './StatusBadge';

export const TrackingPanel = ({ emergency, onUpdateStatus, onResolve }) => {
  if (!emergency) return null;

  const primaryDept = getDepartmentById(emergency.primaryDepartment);
  const isSOS = emergency.priority === 'SOS';
  const assignedTeam = emergency.assignedTeam;

  return (
    <div className="tracking-panel space-y-4">
      {/* Primary Emergency Card */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold shadow-sm"
              style={{ backgroundColor: primaryDept.color }}
            >
              ●
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                Primary Assigned Unit
              </span>
              <h4 className="text-base font-extrabold text-slate-900">{primaryDept.name}</h4>
            </div>
          </div>

          <StatusBadge status={emergency.status} size="md" />
        </div>

        {/* Live Estimated Arrival Banner */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-4 rounded-2xl mb-4 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Estimated Responder Arrival
            </div>
            <div className="text-2xl font-black text-amber-400 flex items-center gap-1.5 mt-0.5">
              <Clock className="w-5 h-5 animate-pulse" /> 3 - 5 Minutes
            </div>
          </div>

          <div className="text-right">
            <span className="text-[11px] font-bold text-emerald-400 bg-emerald-950/60 px-2.5 py-1 rounded-full border border-emerald-500/30 inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span> Live Siren Active
            </span>
          </div>
        </div>

        {/* Assigned Responder Unit Info */}
        <div className="space-y-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Assigned First-Responder Squad
          </div>

          {assignedTeam ? (
            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-500">Unit Name:</span>
                <span className="font-extrabold text-slate-900">{assignedTeam.name}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-500">Vehicle / Rig:</span>
                <span className="font-bold text-slate-800">{assignedTeam.vehicle}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-500">Squad Officer:</span>
                <span className="font-bold text-slate-800">{assignedTeam.officer || 'Command Lead'}</span>
              </div>

              <div className="pt-2 flex gap-2">
                <a
                  href={`tel:${assignedTeam.phone || primaryDept.hotline}`}
                  className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-95"
                >
                  <Phone className="w-3.5 h-3.5" /> Call Responder Unit
                </a>
              </div>
            </div>
          ) : (
            <div className="py-3 text-center text-xs text-slate-500">
              <div className="animate-spin w-5 h-5 border-2 border-red-600 border-t-transparent rounded-full mx-auto mb-1.5"></div>
              Dispatching nearest available squad...
            </div>
          )}
        </div>
      </div>

      {/* Multi-Department Linked Assistance Status */}
      {emergency.additionalDepartments && emergency.additionalDepartments.length > 0 && (
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3 flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-blue-600" /> Linked Coordinated Units
          </h4>

          <div className="space-y-2.5">
            {emergency.additionalDepartments.map((deptId) => {
              const dept = getDepartmentById(deptId);
              const statusInfo = emergency.coordinationStatus?.[deptId] || { status: 'DISPATCHED' };

              return (
                <div
                  key={deptId}
                  className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: dept.color }}
                    />
                    <div>
                      <div className="text-xs font-bold text-slate-800">{dept.name}</div>
                      <div className="text-[10px] text-slate-500">{dept.hotline}</div>
                    </div>
                  </div>

                  <StatusBadge status={statusInfo.status || 'DISPATCHED'} size="sm" />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Direct Hotline Backup Quick Dial */}
      <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-3xl p-4 border border-red-200 flex items-center justify-between">
        <div>
          <div className="text-[10px] font-extrabold uppercase text-red-600">
            Emergency Command Hotline
          </div>
          <div className="text-sm font-black text-slate-900">
            Dial {primaryDept.hotline} (Toll-Free)
          </div>
        </div>

        <a
          href={`tel:${primaryDept.hotline}`}
          className="w-10 h-10 rounded-xl bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shadow-md shadow-red-600/20 active:scale-95 transition-all"
        >
          <Phone className="w-5 h-5" />
        </a>
      </div>
    </div>
  );
};
