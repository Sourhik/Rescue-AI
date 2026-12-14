import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  Activity,
  Users,
  CheckCircle2,
  Clock,
  MapPin,
  ArrowRight,
} from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { getDepartmentById } from '../data/departments';
import { AlertCard } from '../components/AlertCard';
import { MapView } from '../components/MapView';
import { useGeolocation } from '../hooks/useGeolocation';
import { emergencyServicesApi } from '../services/api/emergencyServicesApi';

export const DepartmentDashboard = () => {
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
  const { latitude: geoLat, longitude: geoLng, address: geoAddr, getCurrentLocation } = useGeolocation(true);
  const [nearbyOffices, setNearbyOffices] = useState([]);

  // Filter emergencies for this department (either primary or coordinated additional)
  const deptEmergencies = emergencies.filter(
    (e) =>
      e.primaryDepartment?.toLowerCase() === activeDepartment.toLowerCase() ||
      (Array.isArray(e.additionalDepartments) &&
        e.additionalDepartments.map((d) => d.toLowerCase()).includes(activeDepartment.toLowerCase()))
  );

  const sosAlerts = deptEmergencies.filter(
    (e) => ['SOS', 'CRITICAL'].includes(String(e.priority || '').toUpperCase()) && e.status !== 'RESOLVED' && e.status !== 'CLOSED'
  );

  const activeCases = deptEmergencies.filter(
    (e) => e.status !== 'RESOLVED' && e.status !== 'CLOSED'
  );

  const sectorLat = geoLat != null ? Number(geoLat) : Number(activeCases[0]?.location?.latitude) || 22.5726;
  const sectorLng = geoLng != null ? Number(geoLng) : Number(activeCases[0]?.location?.longitude) || 88.3639;

  useEffect(() => {
    let cancelled = false;
    emergencyServicesApi
      .getNearbyServices({ lat: sectorLat, lng: sectorLng, type: 'all', radius: 10000 })
      .then((res) => {
        if (!cancelled && Array.isArray(res?.services)) {
          setNearbyOffices(res.services);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [sectorLat, sectorLng]);

  const resolvedCases = deptEmergencies.filter(
    (e) => e.status === 'RESOLVED'
  );

  const availableTeams = (department.teams || []).filter((t) => t.status === 'Available');

  const handleViewLocation = (em) => {
    navigate('/department/map');
  };

  return (
    <div className="department-dashboard space-y-6 animate-fade-in">
      
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span
              className="w-2.5 h-2.5 rounded-full animate-ping"
              style={{ backgroundColor: department.color }}
            />
            <span className="text-xs font-black uppercase tracking-wider text-slate-500">
              OPERATIONAL COMMAND CONSOLE
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
            {department.name} Emergency Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Monitoring active dispatches, live SOS telemetry, and inter-agency co-responses
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start md:self-auto">
          <div className="bg-slate-900 text-white px-4 py-2.5 rounded-2xl flex items-center gap-3 border border-slate-800 shadow-md">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                Average Response
              </span>
              <span className="text-sm font-black text-amber-400">⚡ 4.2 Minutes</span>
            </div>
            <Clock className="w-5 h-5 text-amber-400" />
          </div>
        </div>
      </div>

      {/* 4 Stat Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* 1. SOS Alerts */}
        <div
          onClick={() => navigate('/department/sos-alerts')}
          className="bg-white p-5 rounded-3xl border-2 border-red-500/80 shadow-md hover:shadow-xl cursor-pointer transition-all duration-200 group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-black uppercase tracking-wider text-red-600">
              🔴 SOS Critical
            </span>
            <div className="w-9 h-9 rounded-xl bg-red-100 text-red-600 flex items-center justify-center animate-pulse">
              <AlertOctagon className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 group-hover:text-red-600 transition-colors">
            {sosAlerts.length}
          </div>
          <p className="text-[11px] text-slate-400 font-semibold mt-1">
            Requires urgent squad dispatch
          </p>
        </div>

        {/* 2. Active Cases */}
        <div
          onClick={() => navigate('/department/active-cases')}
          className="bg-white p-5 rounded-3xl border border-slate-200 hover:border-amber-400 shadow-sm hover:shadow-md cursor-pointer transition-all duration-200 group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-black uppercase tracking-wider text-amber-600">
              Active Cases
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 group-hover:text-amber-600 transition-colors">
            {activeCases.length}
          </div>
          <p className="text-[11px] text-slate-400 font-semibold mt-1">
            In progress across sector
          </p>
        </div>

        {/* 3. Teams Available */}
        <div
          onClick={() => navigate('/department/teams')}
          className="bg-white p-5 rounded-3xl border border-slate-200 hover:border-blue-400 shadow-sm hover:shadow-md cursor-pointer transition-all duration-200 group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-black uppercase tracking-wider text-blue-600">
              Squads Ready
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 group-hover:text-blue-600 transition-colors">
            {availableTeams.length} / {department.teams?.length || 4}
          </div>
          <p className="text-[11px] text-slate-400 font-semibold mt-1">
            On standby at base
          </p>
        </div>

        {/* 4. Resolved Cases */}
        <div
          onClick={() => navigate('/department/resolved-cases')}
          className="bg-white p-5 rounded-3xl border border-slate-200 hover:border-emerald-400 shadow-sm hover:shadow-md cursor-pointer transition-all duration-200 group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-black uppercase tracking-wider text-emerald-600">
              Resolved Cases
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 group-hover:text-emerald-600 transition-colors">
            {resolvedCases.length + 15}
          </div>
          <p className="text-[11px] text-slate-400 font-semibold mt-1">
            Successfully closed
          </p>
        </div>
      </div>

      {/* Main Grid: Priority SOS Feed vs Operations Map Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Columns: Live Alerts Feed */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping"></span>
              Live Incoming Emergency Alerts ({activeCases.length})
            </h2>

            <button
              type="button"
              onClick={() => navigate('/department/active-cases')}
              className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
            >
              <span>View All Cases</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {activeCases.length > 0 ? (
            <div className="space-y-4">
              {activeCases.map((em) => (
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
                  onViewLocation={handleViewLocation}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 shadow-sm">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
              <h3 className="text-base font-extrabold text-slate-800">
                All Emergency Queues Clear
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                No active SOS or standard emergency alerts pending for {department.name}.
              </p>
            </div>
          )}
        </div>

        {/* Right 1 Column: Sector Map Preview & Available Squads */}
        <div className="space-y-6">
          
          {/* Operations Map Card */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-red-600" /> Sector Live Map
              </span>
              <button
                type="button"
                onClick={() => navigate('/department/map')}
                className="text-[11px] font-bold text-blue-600 hover:underline"
              >
                Fullscreen Map ↗
              </button>
            </div>

            <MapView
              center={[sectorLat, sectorLng]}
              zoom={13}
              height="240px"
              userLocation={geoLat != null && geoLng != null ? { lat: geoLat, lng: geoLng, address: geoAddr?.formatted } : null}
              emergencies={activeCases}
              nearbyServices={nearbyOffices}
              onUseMyLocation={getCurrentLocation}
            />
          </div>

          {/* Squad Status Rosters */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-blue-600" /> Unit Roster ({department.name})
              </span>
              <button
                type="button"
                onClick={() => navigate('/department/teams')}
                className="text-[11px] font-bold text-blue-600 hover:underline"
              >
                Manage Teams
              </button>
            </div>

            <div className="space-y-2.5">
              {(department.teams || []).map((team) => (
                <div
                  key={team.id}
                  className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-extrabold text-slate-900">{team.name}</div>
                    <div className="text-[11px] text-slate-500 font-medium">{team.vehicle}</div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
                      team.status === 'Available'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800 animate-pulse'
                    }`}
                  >
                    ● {team.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
