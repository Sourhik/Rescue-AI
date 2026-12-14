import React, { useState } from 'react';
import { Users, Truck, UserCheck, Shield, Radio, Check, Phone } from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { getDepartmentById } from '../data/departments';

export const DepartmentTeams = () => {
  const { activeDepartment, addToast } = useEmergency();
  const department = getDepartmentById(activeDepartment);

  const [teamsState, setTeamsState] = useState(() => department.teams || []);

  const toggleStatus = (teamId) => {
    setTeamsState((prev) =>
      prev.map((t) => {
        if (t.id === teamId) {
          const newStatus = t.status === 'Available' ? 'Dispatched' : 'Available';
          addToast({
            title: 'Unit Status Updated',
            message: `${t.name} is now marked ${newStatus}.`,
            type: 'info'
          });
          return { ...t, status: newStatus };
        }
        return t;
      })
    );
  };

  return (
    <div className="department-teams space-y-6 animate-fade-in">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-xs"
            style={{ backgroundColor: department.color }}
          >
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Field Force Management
            </span>
            <h1 className="text-2xl font-black text-slate-900">
              {department.name} Responder Squads
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
            ● Active Station Base: {department.station?.name || 'Sector HQ'}
          </span>
        </div>
      </div>

      {/* Teams Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {teamsState.map((team) => {
          const isAvailable = team.status === 'Available';

          return (
            <div
              key={team.id}
              className={`p-6 rounded-3xl border-2 transition-all bg-white shadow-sm flex flex-col justify-between ${
                isAvailable ? 'border-slate-200 hover:border-blue-400' : 'border-amber-400 bg-amber-50/20'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="font-mono text-xs font-black text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg">
                    {team.id}
                  </span>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-black flex items-center gap-1.5 ${
                      isAvailable
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800 animate-pulse'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${isAvailable ? 'bg-emerald-500' : 'bg-amber-500'}`}
                    />
                    {team.status}
                  </span>
                </div>

                <h3 className="text-lg font-black text-slate-900">{team.name}</h3>

                <div className="mt-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between py-1 border-b border-slate-100 text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-slate-400" /> Assigned Rig / Vehicle:
                    </span>
                    <span className="font-bold text-slate-900">{team.vehicle}</span>
                  </div>

                  <div className="flex items-center justify-between py-1 border-b border-slate-100 text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-slate-400" /> Lead Officer:
                    </span>
                    <span className="font-bold text-slate-900">{team.officer || 'Command Rescuer'}</span>
                  </div>

                  <div className="flex items-center justify-between py-1 text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-slate-400" /> Crew Size on Duty:
                    </span>
                    <span className="font-bold text-slate-900">{team.members || 4} Responders</span>
                  </div>
                </div>
              </div>

              {/* Status Toggle Action */}
              <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => toggleStatus(team.id)}
                  className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-all ${
                    isAvailable
                      ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-xs'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                  }`}
                >
                  {isAvailable ? 'Simulate Deploying (Set Dispatched)' : 'Return to Base (Set Available)'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
