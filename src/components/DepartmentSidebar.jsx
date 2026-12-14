import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  AlertOctagon,
  Activity,
  CheckCircle2,
  Users,
  MapPin,
  Settings,
  Shield,
  PhoneCall,
  ExternalLink,
  Radio
} from 'lucide-react';
import { getDepartmentById } from '../data/departments';
import { IconRenderer } from './IconRenderer';
import { useEmergency } from '../context/EmergencyContext';

export const DepartmentSidebar = ({ deptId = 'fire', isOpen = true, onClose }) => {
  const location = useLocation();
  const department = getDepartmentById(deptId);
  const { emergencies } = useEmergency();

  // Calculate alert counts for this department
  const deptEmergencies = emergencies.filter(
    (e) =>
      (e.primaryDepartment?.toLowerCase() === deptId.toLowerCase() ||
        (Array.isArray(e.additionalDepartments) &&
          e.additionalDepartments.map((d) => d.toLowerCase()).includes(deptId.toLowerCase())))
  );

  const sosCount = deptEmergencies.filter(
    (e) => ['SOS', 'CRITICAL'].includes(String(e.priority || '').toUpperCase()) && e.status !== 'RESOLVED' && e.status !== 'CLOSED'
  ).length;

  const activeCount = deptEmergencies.filter(
    (e) => e.status !== 'RESOLVED' && e.status !== 'CLOSED'
  ).length;

  const resolvedCount = deptEmergencies.filter(
    (e) => e.status === 'RESOLVED'
  ).length;

  const navItems = [
    {
      path: '/department/dashboard',
      label: 'Command Dashboard',
      icon: LayoutDashboard,
      badge: null
    },
    {
      path: '/department/sos-alerts',
      label: 'SOS Alerts',
      icon: AlertOctagon,
      badge: sosCount > 0 ? sosCount : null,
      badgeColor: 'bg-red-600 text-white animate-pulse'
    },
    {
      path: '/department/active-cases',
      label: 'Active Cases',
      icon: Activity,
      badge: activeCount > 0 ? activeCount : null,
      badgeColor: 'bg-amber-500 text-slate-950'
    },
    {
      path: '/department/resolved-cases',
      label: 'Resolved Cases',
      icon: CheckCircle2,
      badge: resolvedCount > 0 ? resolvedCount : null,
      badgeColor: 'bg-emerald-800 text-emerald-100'
    },
    {
      path: '/department/teams',
      label: 'Rescue Teams',
      icon: Users,
      badge: `${department.teams?.length || 4} Squads`
    },
    {
      path: '/department/map',
      label: 'Operations Map',
      icon: MapPin,
      badge: 'Live GPS'
    },
    {
      path: '/department/settings',
      label: 'Unit Settings',
      icon: Settings,
      badge: null
    }
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed lg:static top-0 bottom-0 left-0 z-50 w-72 bg-slate-950 text-white flex flex-col border-r border-slate-800 transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        style={{
          '--dept-color': department.color
        }}
      >
        {/* Department Branding Header with specific Department Color */}
        <div
          className="p-5 border-b border-white/10 relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${department.color} 0%, #0F172A 100%)`
          }}
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-inner">
              <IconRenderer name={department.icon} size={26} color="#ffffff" />
            </div>

            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-black uppercase tracking-widest text-white/80 block">
                COMMAND PORTAL
              </span>
              <h2 className="text-lg font-black tracking-tight text-white truncate">
                {department.name}
              </h2>
            </div>
          </div>

          {/* Department Hotline and Operational State */}
          <div className="mt-3 pt-3 border-t border-white/15 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 text-white/90 font-bold">
              <PhoneCall className="w-3.5 h-3.5 text-white" />
              <span>Hotline: {department.hotline}</span>
            </div>

            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase bg-emerald-500/30 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-400/40">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span> ONLINE
            </span>
          </div>
        </div>

        {/* Sidebar Nav Items */}
        <div className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 px-3 py-1">
            Dispatch Center
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={`flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-bold transition-all ${
                  isActive
                    ? 'text-white shadow-lg'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
                style={{
                  backgroundColor: isActive ? department.color : undefined
                }}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>

                {item.badge !== null && item.badge !== undefined && (
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                      item.badgeColor || (isActive ? 'bg-white/30 text-white' : 'bg-slate-800 text-slate-300')
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Sidebar Footer Info */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-900/50">
          <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 mb-3">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 mb-1">
              <span>Incident Link Hub</span>
              <Radio className="w-3.5 h-3.5 text-red-500 animate-pulse" />
            </div>
            <p className="text-[10px] text-slate-500 leading-snug">
              Connected to 13-Department Mutual Aid Grid
            </p>
          </div>

          <Link
            to="/"
            className="w-full py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition-all"
          >
            <span>Citizen User App</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </aside>
    </>
  );
};
