import React, { useState } from 'react';
import { Truck, Users, MapPin, X, Check, ShieldAlert, Radio } from 'lucide-react';
import { getDepartmentById } from '../data/departments';

export const TeamDispatchModal = ({
  isOpen,
  onClose,
  emergency,
  deptId = 'fire',
  onConfirmDispatch
}) => {
  if (!isOpen || !emergency) return null;

  const department = getDepartmentById(deptId);
  const teams = department.teams || [];
  const [selectedTeamId, setSelectedTeamId] = useState(teams[0]?.id || '');
  const [dispatchNote, setDispatchNote] = useState('');

  const selectedTeam = teams.find((t) => t.id === selectedTeamId) || teams[0];

  const handleDispatch = () => {
    if (!selectedTeam) return;
    onConfirmDispatch(emergency.emergencyId, deptId, selectedTeam, dispatchNote);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="bg-slate-950 text-white p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-600/30 text-red-400 flex items-center justify-center border border-red-500/40">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                TACTICAL DISPATCH CONSOLE
              </div>
              <h2 className="text-lg font-black text-white">Assign & Mobilize Response Unit</h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Incident Target Overview */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 text-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Incident ID</span>
            <span className="font-mono font-black text-slate-900">{emergency.emergencyId}</span>
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Type</span>
            <span className="font-bold text-slate-900">{emergency.emergencyType}</span>
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Location</span>
            <span className="font-bold text-slate-800">{emergency.address?.area || 'Sector'}</span>
          </div>
        </div>

        {/* Squad Selection List */}
        <div className="p-6 space-y-4 max-h-80 overflow-y-auto">
          <label className="block text-xs font-black uppercase tracking-wider text-slate-700">
            Select Response Squad ({department.name})
          </label>

          <div className="space-y-2.5">
            {teams.map((team) => {
              const isSelected = selectedTeamId === team.id;
              const isAvailable = team.status === 'Available';

              return (
                <div
                  key={team.id}
                  onClick={() => setSelectedTeamId(team.id)}
                  className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between ${
                    isSelected
                      ? 'border-red-600 bg-red-50/60 shadow-xs ring-2 ring-red-100'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-xs shrink-0"
                      style={{ backgroundColor: department.color }}
                    >
                      <Truck className="w-5 h-5" />
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-slate-900">{team.name}</span>
                        <span className="text-[10px] font-mono text-slate-400">({team.id})</span>
                      </div>
                      <div className="text-xs text-slate-500 font-medium">
                        {team.vehicle} • {team.members} crew members
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-red-500" />
                        <span>Approx. {team.distanceKm || 1.8} km away</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <span
                      className={`text-[10px] font-black px-2.5 py-1 rounded-full ${
                        isAvailable
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      ● {team.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dispatch Tactical Note */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Tactical Radio Instructions / Note for Unit
            </label>
            <input
              type="text"
              value={dispatchNote}
              onChange={(e) => setDispatchNote(e.target.value)}
              placeholder="e.g. Approach from Sector 4 North Gate with siren active..."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:border-red-500"
            />
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleDispatch}
            className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-red-600/30 flex items-center gap-1.5 transition-all active:scale-95 animate-pulse"
          >
            <Truck className="w-4 h-4" />
            <span>CONFIRM SQUAD DISPATCH</span>
          </button>
        </div>
      </div>
    </div>
  );
};
