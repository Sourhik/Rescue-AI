import React, { useState } from 'react';
import {
  Menu,
  Volume2,
  VolumeX,
  RotateCcw,
  Shield,
  Layers,
  LogOut,
  Bell,
  Search,
  Radio
} from 'lucide-react';
import { getDepartmentById } from '../data/departments';
import { useEmergency } from '../context/EmergencyContext';
import { DepartmentSwitcherModal } from './DepartmentSwitcherModal';
import { NotificationCenter } from './NotificationCenter';
import { useNavigate } from 'react-router-dom';

export const DepartmentNavbar = ({ onToggleSidebar, deptId = 'fire' }) => {
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const { audioMuted, toggleAudio, resetDemoData, setActiveDepartment, backendStatus } = useEmergency();
  const navigate = useNavigate();
  const department = getDepartmentById(deptId);

  const handleSelectDept = (newId) => {
    setActiveDepartment(newId);
    setSwitcherOpen(false);
  };

  const handleLogout = () => {
    navigate('/department-login');
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-xs px-4 sm:px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Mobile hamburger toggle */}
          <button
            type="button"
            onClick={onToggleSidebar}
            className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 lg:hidden"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Department badge button with switcher */}
          <button
            type="button"
            onClick={() => setSwitcherOpen(true)}
            className="flex items-center gap-2.5 px-3 py-2 rounded-2xl border-2 hover:shadow-md transition-all text-left group"
            style={{
              borderColor: `${department.color}50`,
              backgroundColor: department.lightColor || `${department.color}10`
            }}
          >
            <div
              className="w-7 h-7 rounded-xl flex items-center justify-center text-white font-bold text-xs shadow-xs"
              style={{ backgroundColor: department.color }}
            >
              ●
            </div>

            <div>
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <span>Active Portal</span>
                <span className="text-blue-600 group-hover:underline">(Switch Dept ▾)</span>
              </div>
              <div className="text-sm font-black text-slate-900 leading-tight">
                {department.name}
              </div>
            </div>
          </button>
        </div>

        {/* Right header controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Operational Status Pill */}
          <div className={`hidden md:flex items-center gap-2 border px-3 py-1.5 rounded-xl text-xs font-bold ${
            backendStatus === 'connected'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}>
            <span className={`w-2 h-2 rounded-full ${backendStatus === 'connected' ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'}`}></span>
            <span>BACKEND API: {backendStatus === 'connected' ? '🟢 ONLINE (Port 5000)' : '🟠 DEMO MODE'}</span>
          </div>

          {/* Real-time Notifications */}
          <NotificationCenter />

          {/* Siren Audio Toggle */}
          <button
            type="button"
            onClick={toggleAudio}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all border border-slate-200"
            title={audioMuted ? 'Unmute Audio Siren' : 'Mute Audio Siren'}
          >
            {audioMuted ? <VolumeX className="w-4 h-4 text-red-500" /> : <Volume2 className="w-4 h-4 text-emerald-600" />}
          </button>

          {/* Switch 13 Departments Quick Button */}
          <button
            type="button"
            onClick={() => setSwitcherOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition-all"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>13 Departments Grid</span>
          </button>

          {/* Demo Reset */}
          <button
            type="button"
            onClick={resetDemoData}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-all border border-slate-200"
            title="Reset Mock Data"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Logout / Switch User */}
          <button
            type="button"
            onClick={handleLogout}
            className="p-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition-all"
            title="Switch Department / Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 13 Departments Switcher Modal */}
      <DepartmentSwitcherModal
        isOpen={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
        currentDeptId={deptId}
        onSelectDept={handleSelectDept}
      />
    </>
  );
};
