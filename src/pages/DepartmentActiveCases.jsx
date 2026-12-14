import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Search, Filter, Shield, Truck, Check, CheckCircle2 } from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { getDepartmentById } from '../data/departments';
import { AlertCard } from '../components/AlertCard';

export const DepartmentActiveCases = () => {
  const navigate = useNavigate();
  const {
    emergencies,
    activeDepartment,
    acceptEmergency,
    rejectEmergency,
    updateStatus,
    dispatchTeam,
    confirmArrival,
    resolveEmergency
  } = useEmergency();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');

  const department = getDepartmentById(activeDepartment);

  // Active emergencies matching department
  const activeEmergencies = emergencies.filter((e) => {
    const isDept =
      e.primaryDepartment?.toLowerCase() === activeDepartment.toLowerCase() ||
      (Array.isArray(e.additionalDepartments) &&
        e.additionalDepartments.map((d) => d.toLowerCase()).includes(activeDepartment.toLowerCase()));

    const isNotClosed = e.status !== 'RESOLVED' && e.status !== 'CLOSED';
    const matchesSearch =
      e.emergencyId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.emergencyType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (e.user?.name || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = filterStatus === 'ALL' ? true : e.status === filterStatus;

    return isDept && isNotClosed && matchesSearch && matchesStatus;
  });

  return (
    <div className="department-active-cases space-y-6 animate-fade-in">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Operations Center
            </span>
            <h1 className="text-2xl font-black text-slate-900">
              Active Incident Command ({activeEmergencies.length})
            </h1>
          </div>
        </div>

        <span className="text-xs font-bold text-amber-700 bg-amber-50 px-3.5 py-1.5 rounded-xl border border-amber-200 self-start sm:self-auto">
          ● Incident Dispatch Active
        </span>
      </div>

      {/* Search & Status Filters */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by Emergency ID, caller name, incident type..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          {['ALL', 'SOS_RECEIVED', 'ACCEPTED', 'DISPATCHED', 'ARRIVED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                filterStatus === st
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Alert Cards Feed */}
      {activeEmergencies.length > 0 ? (
        <div className="space-y-4">
          {activeEmergencies.map((em) => (
            <AlertCard
              key={em.emergencyId}
              emergency={em}
              currentDeptId={activeDepartment}
              onAccept={acceptEmergency}
              onReject={rejectEmergency}
              onUpdateStatus={updateStatus}
              onDispatch={dispatchTeam}
              onArrive={(id, deptId) => confirmArrival(id, 'staff', deptId)}
              onResolve={resolveEmergency}
              onViewLocation={() => navigate('/department/map')}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-16 text-center border border-slate-200 shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">No active cases found</h3>
          <p className="text-xs text-slate-400 mt-1">Try resetting the status filter.</p>
        </div>
      )}
    </div>
  );
};
