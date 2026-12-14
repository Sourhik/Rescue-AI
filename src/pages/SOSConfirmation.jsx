import React, { useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  AlertOctagon,
  Check,
  MapPin,
  Clock,
  Phone,
  User,
  Shield,
  ArrowRight,
  Radio,
  FileText
} from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { useAuth } from '../context/AuthContext';
import { getDepartmentById } from '../data/departments';
import { StatusBadge } from '../components/StatusBadge';
import { filterEmergenciesForUser } from '../utils/userEmergencyScope';
import confetti from 'canvas-confetti';

export const SOSConfirmation = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const emergencyId = searchParams.get('id');
  const { emergencies } = useEmergency();
  const { authUser, role } = useAuth();

  const myEmergencies = filterEmergenciesForUser(emergencies, authUser, role);
  const emergency =
    (emergencyId && myEmergencies.find((e) => e.emergencyId === emergencyId)) ||
    myEmergencies[0];

  useEffect(() => {
    // Subtle alert haptic / effect
    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#DC2626', '#EF4444', '#F59E0B']
      });
    } catch (e) {}
  }, []);

  if (!emergency) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-4">
        <div className="text-center">
          <p>No active SOS data found.</p>
          <Link to="/" className="text-red-400 font-bold underline mt-2 block">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  const primaryDept = getDepartmentById(emergency.primaryDepartment);
  const additionalDepts = (emergency.additionalDepartments || []).map((id) => getDepartmentById(id));
  const timeFormatted = new Date(emergency.emergencyTime).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <div className="sos-confirmation-page bg-slate-950 min-h-screen py-10 px-4 sm:px-6 lg:px-8 text-white flex items-center justify-center">
      <div className="max-w-2xl w-full bg-slate-900 rounded-3xl border-4 border-red-600 shadow-2xl shadow-red-600/30 overflow-hidden animate-scale-up">
        
        {/* Urgent High-Impact Red Header */}
        <div className="bg-gradient-to-r from-red-600 via-rose-600 to-red-700 p-8 text-center relative overflow-hidden">
          <div className="relative z-10 flex flex-col items-center">
            <div className="w-20 h-20 rounded-3xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white mb-4 shadow-xl border-2 border-white/30 animate-pulse">
              <AlertOctagon className="w-12 h-12" />
            </div>

            <div className="text-xs font-black uppercase tracking-widest text-red-100 flex items-center gap-2">
              <Radio className="w-4 h-4 animate-ping" />
              <span>EMERGENCY BEACON ACTIVE</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight mt-1">
              🚨 SOS SENT!
            </h1>

            <p className="text-xs sm:text-sm text-red-100 font-semibold mt-1">
              Alert logged and dispatched to the ResQue AI Demo Department Portal.
            </p>
            <p className="text-[11px] text-red-200 mt-1 bg-black/25 px-3 py-1 rounded-full">
              Demonstration & Simulated Dispatch Mode — Does not contact official 100/101/108/112 services.
            </p>
          </div>
        </div>

        {/* Dispatch Targets Summary */}
        <div className="p-6 sm:p-8 space-y-6">
          
          {/* Emergency ID Banner */}
          <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-950 border border-slate-800">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Official Incident Emergency ID
              </span>
              <div className="text-xl font-black font-mono text-white mt-0.5">
                {emergency.emergencyId}
              </div>
            </div>

            <StatusBadge status={emergency.status} size="md" />
          </div>

          {/* Department Targets */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Dispatched Agencies
            </div>

            {/* Primary */}
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-800/80 border-2 border-red-500/50">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
                  style={{ backgroundColor: primaryDept.color }}
                >
                  ●
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase text-red-400">
                    Primary Responding Agency
                  </span>
                  <div className="text-base font-extrabold text-white">{primaryDept.name}</div>
                </div>
              </div>
              <span className="text-xs font-bold text-red-400 bg-red-950/80 px-2.5 py-1 rounded-full border border-red-800">
                Alert Acknowledged
              </span>
            </div>

            {/* Additional Linked */}
            {additionalDepts.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-slate-800/50 border border-slate-700">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  Additional Coordinated Units:
                </span>
                <div className="flex flex-wrap gap-2">
                  {additionalDepts.map((d) => (
                    <span
                      key={d.id}
                      className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-xl border bg-slate-900 text-white"
                      style={{ borderColor: `${d.color}60` }}
                    >
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
                      {d.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Citizen & Location Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-950 p-4 rounded-2xl border border-slate-800">
            <div>
              <span className="text-slate-400 font-bold block mb-0.5">Caller / Citizen:</span>
              <span className="font-extrabold text-white text-sm">{emergency.user?.name}</span>
              <span className="text-slate-400 block">{emergency.user?.phone}</span>
            </div>

            <div>
              <span className="text-slate-400 font-bold block mb-0.5">Emergency Type:</span>
              <span className="font-extrabold text-amber-400 text-sm">{emergency.emergencyType}</span>
              <span className="text-slate-400 block">Time: {timeFormatted}</span>
            </div>

            <div className="sm:col-span-2 pt-2 border-t border-slate-800 flex items-start gap-2">
              <MapPin className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <div>
                <span className="text-slate-300 font-semibold block">
                  {emergency.address?.area || emergency.location?.address}
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  {emergency.location?.latitude != null && emergency.location?.longitude != null
                    ? `GPS: Lat ${Number(emergency.location.latitude).toFixed(5)}, Long ${Number(emergency.location.longitude).toFixed(5)}`
                    : 'GPS coordinates pending'}
                </span>
              </div>
            </div>
          </div>

          {/* Action Button: View SOS Status */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => navigate(`/sos-status?id=${emergency.emergencyId}`)}
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-700 hover:to-rose-800 text-white font-black text-base uppercase tracking-wider shadow-xl shadow-red-600/40 flex items-center justify-center gap-3 active:scale-98 transition-all"
            >
              <span>VIEW YOUR SOS STATUS</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
