import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertOctagon, Radio, Shield, CheckCircle2 } from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { getDepartmentById } from '../data/departments';
import { AlertCard } from '../components/AlertCard';

export const DepartmentSOSAlerts = () => {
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

  const department = getDepartmentById(activeDepartment);

  // Filter only high priority SOS alerts for this department
  const sosEmergencies = emergencies.filter(
    (e) =>
      ['SOS', 'CRITICAL'].includes(String(e.priority || '').toUpperCase()) &&
      e.status !== 'RESOLVED' &&
      e.status !== 'CLOSED' &&
      (e.primaryDepartment?.toLowerCase() === activeDepartment.toLowerCase() ||
        (Array.isArray(e.additionalDepartments) &&
          e.additionalDepartments.map((d) => d.toLowerCase()).includes(activeDepartment.toLowerCase())))
  );

  return (
    <div className="department-sos-page space-y-6 animate-fade-in">
      
      {/* Header */}
      <div className="bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white p-6 rounded-3xl shadow-lg shadow-red-600/20 flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center animate-pulse">
            <AlertOctagon className="w-7 h-7" />
          </div>
          <div>
            <div className="text-[10px] font-black uppercase tracking-widest text-red-100 flex items-center gap-1.5">
              <span>CRITICAL QUEUE</span>
              <span className="w-2 h-2 rounded-full bg-white animate-ping"></span>
            </div>
            <h1 className="text-2xl font-black text-white">
              🔴 SOS Priority Emergency Alerts ({sosEmergencies.length})
            </h1>
          </div>
        </div>

        <div className="hidden sm:block text-right">
          <span className="text-xs font-bold text-red-100 bg-black/20 px-3 py-1.5 rounded-xl border border-white/20">
            High Priority Auto-Sort Active
          </span>
        </div>
      </div>

      {/* List of SOS Alerts */}
      {sosEmergencies.length > 0 ? (
        <div className="space-y-4">
          {sosEmergencies.map((em) => (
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
          <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto mb-3" />
          <h2 className="text-lg font-extrabold text-slate-800">
            No Critical SOS Alerts Pending
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Great! There are no high-priority distress broadcasts currently awaiting response for {department.name}.
          </p>
        </div>
      )}
    </div>
  );
};
