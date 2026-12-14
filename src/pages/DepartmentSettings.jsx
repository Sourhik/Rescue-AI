import React, { useState } from 'react';
import { Settings, Volume2, Radio, Bell, Shield, Save, Check, RefreshCw } from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { getDepartmentById } from '../data/departments';

export const DepartmentSettings = () => {
  const { activeDepartment, audioMuted, toggleAudio, addToast, resetDemoData } = useEmergency();
  const department = getDepartmentById(activeDepartment);

  const [autoDispatch, setAutoDispatch] = useState(false);
  const [broadcastAlert, setBroadcastAlert] = useState('');
  const [radioChannel, setRadioChannel] = useState('Tactical VHF Channel 4 (154.280 MHz)');

  const handleBroadcast = (e) => {
    e.preventDefault();
    if (!broadcastAlert.trim()) return;
    addToast({
      title: `📢 Sector Broadcast: ${department.name}`,
      message: broadcastAlert,
      type: 'warning',
      duration: 10000
    });
    setBroadcastAlert('');
  };

  return (
    <div className="department-settings space-y-6 animate-fade-in max-w-4xl">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center text-white"
            style={{ backgroundColor: department.color }}
          >
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Console Preferences
            </span>
            <h1 className="text-2xl font-black text-slate-900">
              {department.name} Command Settings
            </h1>
          </div>
        </div>
      </div>

      {/* Settings Sections */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
        
        {/* Audio Siren Alert */}
        <div className="flex items-center justify-between pb-6 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-blue-600" />
              Emergency Siren Sound Alerts
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Audible dual-tone alarm plays when incoming SOS or critical dispatch updates occur.
            </p>
          </div>

          <button
            type="button"
            onClick={toggleAudio}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              !audioMuted ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-200 text-slate-700'
            }`}
          >
            {!audioMuted ? '● Siren Active' : 'Muted'}
          </button>
        </div>

        {/* Tactical Radio Channel */}
        <div className="pb-6 border-b border-slate-100">
          <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
            <Radio className="w-4 h-4 text-purple-600" /> Primary Tactical Radio Frequency
          </label>
          <input
            type="text"
            value={radioChannel}
            onChange={(e) => setRadioChannel(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900"
          />
        </div>

        {/* Broadcast Area Emergency Advisory */}
        <div className="pb-6 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-2">
            <Bell className="w-4 h-4 text-amber-500" />
            Broadcast Immediate Public Hazard Warning
          </h3>
          <form onSubmit={handleBroadcast} className="flex gap-2">
            <input
              type="text"
              value={broadcastAlert}
              onChange={(e) => setBroadcastAlert(e.target.value)}
              placeholder="e.g. Flash flood warning issued for Sector 4 riverbanks. Evacuate low lands."
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900"
            />
            <button
              type="submit"
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs rounded-xl shadow-xs transition-all active:scale-95"
            >
              Broadcast Alert
            </button>
          </form>
        </div>

        {/* Reset Mock Data Action */}
        <div className="flex items-center justify-between pt-2">
          <div>
            <h4 className="text-xs font-bold text-slate-800">Reset Demo State</h4>
            <p className="text-[11px] text-slate-400">
              Restores initial 13 departments demo emergencies for a fresh presentation.
            </p>
          </div>

          <button
            type="button"
            onClick={resetDemoData}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-300 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reset Demo
          </button>
        </div>
      </div>
    </div>
  );
};
