import React, { useState, useEffect } from 'react';
import { MapPin, AlertOctagon } from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { getDepartmentById } from '../data/departments';
import { MapView } from '../components/MapView';
import { useGeolocation } from '../hooks/useGeolocation';
import { emergencyServicesApi } from '../services/api/emergencyServicesApi';

export const DepartmentMap = () => {
  const { emergencies, activeDepartment } = useEmergency();
  const [filterMode, setFilterMode] = useState('ALL'); // ALL, SOS, DEPT_ONLY
  const [nearbyOffices, setNearbyOffices] = useState([]);
  const department = getDepartmentById(activeDepartment);
  const { latitude: geoLat, longitude: geoLng, address: geoAddr, getCurrentLocation } = useGeolocation(true);

  const filteredEmergencies = emergencies.filter((e) => {
    if (e.status === 'RESOLVED' || e.status === 'CLOSED') return false;

    if (filterMode === 'SOS') {
      return ['SOS', 'CRITICAL'].includes(String(e.priority || '').toUpperCase());
    }
    if (filterMode === 'DEPT_ONLY') {
      return (
        e.primaryDepartment?.toLowerCase() === activeDepartment.toLowerCase() ||
        (Array.isArray(e.additionalDepartments) &&
          e.additionalDepartments.map((d) => d.toLowerCase()).includes(activeDepartment.toLowerCase()))
      );
    }
    return true;
  });

  const firstEm = filteredEmergencies[0] || emergencies[0];
  const mapLat = geoLat != null ? Number(geoLat) : Number(firstEm?.location?.latitude) || 22.5726;
  const mapLng = geoLng != null ? Number(geoLng) : Number(firstEm?.location?.longitude) || 88.3639;

  useEffect(() => {
    let cancelled = false;
    emergencyServicesApi
      .getNearbyServices({ lat: mapLat, lng: mapLng, type: 'all', radius: 10000 })
      .then((res) => {
        if (!cancelled && Array.isArray(res?.services)) {
          setNearbyOffices(res.services);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [mapLat, mapLng]);

  const stations = nearbyOffices.length === 0
    ? [{ name: `${department.name} Local Sector`, address: geoAddr?.formatted || 'Active Sector', lat: mapLat + 0.008, lng: mapLng - 0.008, deptId: department.id }]
    : [];

  return (
    <div className="department-map-page space-y-4 animate-fade-in h-[calc(100vh-120px)] flex flex-col">
      
      {/* Map Control Bar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
            style={{ backgroundColor: department.color }}
          >
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-black text-slate-900">
              Live Operations & Telemetry Map
            </h1>
            <p className="text-[11px] text-slate-500">
              Viewing active emergency coordinates & agency response zones
            </p>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterMode('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              filterMode === 'ALL'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Active Incidents ({emergencies.filter(e => e.status !== 'RESOLVED').length})
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('SOS')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
              filterMode === 'SOS'
                ? 'bg-red-600 text-white animate-pulse'
                : 'bg-red-50 text-red-700 hover:bg-red-100'
            }`}
          >
            <AlertOctagon className="w-3.5 h-3.5" />
            SOS Only
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('DEPT_ONLY')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              filterMode === 'DEPT_ONLY'
                ? 'bg-blue-600 text-white'
                : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
            }`}
          >
            {department.shortName} Only
          </button>
        </div>
      </div>

      {/* Main Fullscreen Map */}
      <div className="flex-1 min-h-0 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden p-2">
        <MapView
          center={[mapLat, mapLng]}
          zoom={13}
          height="100%"
          userLocation={geoLat != null && geoLng != null ? { lat: geoLat, lng: geoLng, address: geoAddr?.formatted } : null}
          emergencies={filteredEmergencies}
          nearbyServices={nearbyOffices}
          stations={stations}
          onUseMyLocation={getCurrentLocation}
        />
      </div>
    </div>
  );
};
