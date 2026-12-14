import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  History,
  Search,
  Filter,
  AlertOctagon,
  Calendar,
  ChevronRight,
  Shield,
  FileSpreadsheet
} from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { useAuth } from '../context/AuthContext';
import { DEPARTMENTS, getDepartmentById } from '../data/departments';
import { StatusBadge } from '../components/StatusBadge';
import { IconRenderer } from '../components/IconRenderer';
import { filterEmergenciesForUser } from '../utils/userEmergencyScope';

export const EmergencyHistory = () => {
  const navigate = useNavigate();
  const { emergencies } = useEmergency();
  const { authUser, role } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');

  const scopedEmergencies = filterEmergenciesForUser(emergencies, authUser, role, { strictOwn: true });

  const filteredEmergencies = scopedEmergencies.filter((em) => {
    const matchesSearch =
      em.emergencyId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      em.emergencyType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (em.user?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (em.address?.area || '').toLowerCase().includes(searchTerm.toLowerCase());

    const isResolved = em.status === 'RESOLVED' || em.status === 'CLOSED';
    const matchesStatus =
      statusFilter === 'ALL'
        ? true
        : statusFilter === 'ACTIVE'
        ? !isResolved
        : isResolved;

    const matchesDept =
      deptFilter === 'ALL'
        ? true
        : em.primaryDepartment?.toLowerCase() === deptFilter.toLowerCase();

    return matchesSearch && matchesStatus && matchesDept;
  });

  return (
    <div className="emergency-history-page bg-[#FFF8F8] min-h-screen py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center shadow-xs">
              <History className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Incident Records & Audit
              </span>
              <h1 className="text-2xl font-black text-slate-900">
                Emergency History Log
              </h1>
            </div>
          </div>

          <div className="text-xs font-bold text-slate-500 bg-slate-100 px-4 py-2 rounded-xl border border-slate-200 self-start sm:self-auto">
            Total Logged Incidents: <span className="font-extrabold text-slate-900">{scopedEmergencies.length}</span>
          </div>
        </div>

        {/* Filters and Search Bar */}
        <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by Emergency ID, caller, locality, type..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                statusFilter === 'ALL'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('ACTIVE')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
                statusFilter === 'ACTIVE'
                  ? 'bg-red-600 text-white'
                  : 'bg-red-50 text-red-700 hover:bg-red-100'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-ping"></span>
              Active
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('RESOLVED')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                statusFilter === 'RESOLVED'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              }`}
            >
              Resolved
            </button>
          </div>

          {/* Department Filter */}
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="w-full md:w-48 px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white"
          >
            <option value="ALL">All 13 Departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        {/* Emergencies List */}
        <div className="space-y-3">
          {filteredEmergencies.length > 0 ? (
            filteredEmergencies.map((em) => {
              const dept = getDepartmentById(em.primaryDepartment);
              const isSOS = ['SOS', 'CRITICAL'].includes(String(em.priority || '').toUpperCase());
              const dateStr = new Date(em.emergencyTime).toLocaleDateString([], {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
              });
              const timeStr = new Date(em.emergencyTime).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit'
              });

              return (
                <div
                  key={em.emergencyId}
                  onClick={() => navigate(`/tracking?id=${em.emergencyId}`)}
                  className="bg-white p-5 rounded-3xl border border-slate-200 hover:border-blue-400 hover:shadow-md cursor-pointer transition-all duration-200 flex flex-col md:flex-row md:items-center justify-between gap-4 group"
                >
                  <div className="flex items-start gap-4">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-xs"
                      style={{ backgroundColor: isSOS ? '#DC2626' : dept.color }}
                    >
                      <IconRenderer name={dept.icon} size={22} color="#ffffff" />
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-mono text-xs font-black text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          {em.emergencyId}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                            isSOS
                              ? 'bg-red-100 text-red-700 border border-red-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {isSOS ? '🔴 SOS' : 'STANDARD'}
                        </span>
                        <span
                          className="text-xs font-bold"
                          style={{ color: dept.color }}
                        >
                          {dept.name}
                        </span>
                      </div>

                      <h3 className="text-base font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors">
                        {em.emergencyType}
                      </h3>

                      <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                        {em.description}
                      </p>
                    </div>
                  </div>

                  {/* Right Meta & Status */}
                  <div className="flex items-center justify-between md:justify-end gap-4 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                    <div className="text-left md:text-right">
                      <div className="text-xs font-bold text-slate-700">{dateStr}</div>
                      <div className="text-[11px] text-slate-400">{timeStr}</div>
                    </div>

                    <StatusBadge status={em.status} size="md" />

                    <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
                  </div>
                </div>
              );
            })
          ) : (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200">
              <History className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h4 className="text-base font-bold text-slate-700">No matching emergency records</h4>
              <p className="text-xs text-slate-400 mt-1">Try adjusting your filter or search terms.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
