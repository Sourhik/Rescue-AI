import React, { useState } from 'react';
import { CheckCircle2, Search, FileText, Download, Clock, Shield } from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { getDepartmentById } from '../data/departments';
import { StatusBadge } from '../components/StatusBadge';

export const DepartmentResolvedCases = () => {
  const { emergencies, activeDepartment } = useEmergency();
  const [searchTerm, setSearchTerm] = useState('');
  const department = getDepartmentById(activeDepartment);

  const q = searchTerm.trim().toLowerCase();
  const resolved = emergencies.filter((e) => {
    const matchesDept =
      e.primaryDepartment?.toLowerCase() === activeDepartment.toLowerCase() ||
      (Array.isArray(e.additionalDepartments) &&
        e.additionalDepartments.map((d) => d.toLowerCase()).includes(activeDepartment.toLowerCase()));
    if (e.status !== 'RESOLVED' || !matchesDept) return false;
    if (!q) return true;
    return [e.emergencyId, e.userName, e.emergencyType, e.description]
      .filter(Boolean)
      .some((val) => String(val).toLowerCase().includes(q));
  });

  return (
    <div className="department-resolved-cases space-y-6 animate-fade-in">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Closed & Archived Incidents
            </span>
            <h1 className="text-2xl font-black text-slate-900">
              Resolved Cases Log ({resolved.length})
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all border border-slate-200 self-start sm:self-auto"
        >
          <Download className="w-4 h-4" /> Export / Print Audit Report
        </button>
      </div>

      {/* Resolved Cases Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter resolved cases by ID, type, caller..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Emergency ID</th>
                <th className="py-3.5 px-4">Incident Type</th>
                <th className="py-3.5 px-4">Citizen / Area</th>
                <th className="py-3.5 px-4">Logged Time</th>
                <th className="py-3.5 px-4">Assigned Unit</th>
                <th className="py-3.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {resolved.length > 0 ? (
                resolved.map((em) => (
                  <tr key={em.emergencyId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {em.emergencyId}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {em.emergencyType}
                    </td>
                    <td className="py-3.5 px-4">
                      <div>{em.user?.name}</div>
                      <div className="text-[11px] text-slate-400">{em.address?.area}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {new Date(em.emergencyTime).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-800">
                      {em.assignedTeam?.name || `${department.name} Squad`}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={em.status} size="sm" />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No resolved cases currently stored in this cycle.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
