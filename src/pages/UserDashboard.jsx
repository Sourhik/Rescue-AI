import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  Navigation,
  MapPin,
  Sparkles,
  User,
  LogOut,
  Clock,
  ChevronRight,
  Building2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useEmergency } from '../context/EmergencyContext';
import { StatusBadge } from '../components/StatusBadge';
import { filterEmergenciesForUser } from '../utils/userEmergencyScope';

export const UserDashboard = () => {
  const { authUser, role, logout } = useAuth();
  const { emergencies, currentUser } = useEmergency();
  const navigate = useNavigate();

  const myIncidents = filterEmergenciesForUser(emergencies, authUser, role, { strictOwn: true });

  const activeIncidents = myIncidents.filter(
    (e) => !['RESOLVED', 'CLOSED', 'CANCELLED', 'REJECTED'].includes(String(e.status || '').toUpperCase())
  );

  return (
    <div className="min-h-screen bg-[#FFF8F8] py-6 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-5 animate-fade-in">
        {/* User Summary Header */}
        <div className="ios-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#E96F75] to-[#D94F59] text-white font-black text-xl flex items-center justify-center">
              {(authUser?.fullName || currentUser?.name || 'U')[0]}
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FCEBEC] text-[#D94F59]">
                Authenticated Citizen Dashboard
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-[#292929] mt-1">
                {authUser?.fullName || currentUser?.name}
              </h1>
              <p className="text-xs text-[#929292]">
                {authUser?.email} • {authUser?.phoneNumber || currentUser?.phone}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="px-4 py-2 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1] text-xs font-bold text-[#292929] hover:text-[#D94F59] flex items-center gap-1.5 self-start sm:self-auto"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link to="/sos" className="ios-card p-4 text-center hover:-translate-y-0.5 transition-all">
            <ShieldAlert className="w-6 h-6 text-[#D94F59] mx-auto mb-1.5" />
            <div className="text-xs font-black text-[#292929]">Quick SOS</div>
          </Link>
          <Link to="/department-selection" className="ios-card p-4 text-center hover:-translate-y-0.5 transition-all">
            <Building2 className="w-6 h-6 text-blue-600 mx-auto mb-1.5" />
            <div className="text-xs font-black text-[#292929]">13 Departments</div>
          </Link>
          <Link to="/nearby-services" className="ios-card p-4 text-center hover:-translate-y-0.5 transition-all">
            <MapPin className="w-6 h-6 text-emerald-600 mx-auto mb-1.5" />
            <div className="text-xs font-black text-[#292929]">Nearby Help Map</div>
          </Link>
          <Link to="/profile" className="ios-card p-4 text-center hover:-translate-y-0.5 transition-all">
            <User className="w-6 h-6 text-[#E96F75] mx-auto mb-1.5" />
            <div className="text-xs font-black text-[#292929]">Medical Profile</div>
          </Link>
        </div>

        {/* Active Incidents */}
        <div className="ios-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-[#292929] flex items-center gap-2">
              <Navigation className="w-4 h-4 text-[#D94F59]" />
              <span>Your Active Incidents ({activeIncidents.length})</span>
            </h2>
            <Link to="/history" className="text-xs font-bold text-[#D94F59] hover:underline">
              Full History →
            </Link>
          </div>

          {activeIncidents.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1] text-center text-xs text-[#929292]">
              No active emergency incidents right now.
            </div>
          ) : (
            <div className="space-y-3">
              {activeIncidents.slice(0, 5).map((em) => (
                <Link
                  key={em.emergencyId}
                  to={`/tracking?id=${em.emergencyId}`}
                  className="p-4 rounded-2xl bg-[#FFF8F8] hover:bg-[#FCEBEC]/40 border border-[#F4DFE1] flex items-center justify-between gap-3 transition-all"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-black text-[#D94F59]">
                        {em.emergencyId}
                      </span>
                      <StatusBadge status={em.status} size="sm" />
                    </div>
                    <div className="text-sm font-bold text-[#292929] mt-1">{em.emergencyType}</div>
                    <div className="text-[11px] text-[#929292] flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(em.emergencyTime).toLocaleString()}</span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#929292]" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
