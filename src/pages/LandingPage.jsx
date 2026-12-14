import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Hospital,
  Shield,
  Flame,
  RefreshCw,
  ChevronRight,
  AlertTriangle,
  Radio,
  Sparkles,
  Building2,
  Loader2,
  CheckCircle2,
  Search,
} from 'lucide-react';
import { DEPARTMENTS } from '../data/departments';
import { DepartmentCard } from '../components/DepartmentCard';
import { useEmergency } from '../context/EmergencyContext';
import { useAuth } from '../context/AuthContext';
import { useGeolocation } from '../hooks/useGeolocation';
import { HoldSOSButton } from '../components/HoldSOSButton';
import { AIAssistantModal } from '../components/AIAssistantModal';
import { filterEmergenciesForUser } from '../utils/userEmergencyScope';

export const LandingPage = () => {
  const navigate = useNavigate();
  const { currentUser, emergencies } = useEmergency();
  const { authUser, role } = useAuth();
  const {
    latitude,
    longitude,
    accuracy,
    address,
    source: gpsSource,
    loading: gpsLoading,
    error: gpsError,
    getCurrentLocation,
    estimateLocationFallback,
    setManualLocation,
    searchAddress,
  } = useGeolocation(true);

  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [showAreaBox, setShowAreaBox] = useState(false);
  const [areaQuery, setAreaQuery] = useState('');
  const [areaMatches, setAreaMatches] = useState([]);
  const [areaSearching, setAreaSearching] = useState(false);

  const handleAreaSearch = async (e) => {
    e.preventDefault();
    if (!areaQuery.trim()) return;
    setAreaSearching(true);
    const list = await searchAddress(areaQuery);
    setAreaMatches(list || []);
    setAreaSearching(false);
  };

  const handlePickArea = (item) => {
    setManualLocation(
      item.latitude,
      item.longitude,
      {
        area: item.area,
        city: item.city,
        state: item.state,
        country: item.country,
        formatted: item.formatted,
      },
      'search'
    );
    setAreaMatches([]);
    setAreaQuery('');
    setShowAreaBox(false);
  };

  const firstName = (currentUser?.name || 'Citizen').split(' ')[0];
  const initials = (currentUser?.name || 'SC')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const myEmergencies = filterEmergenciesForUser(emergencies, authUser, role, { strictOwn: true });
  const activeEmergency = myEmergencies.find(
    (e) => !['RESOLVED', 'CLOSED', 'CANCELLED', 'REJECTED'].includes(String(e.status || '').toUpperCase())
  );

  // Show the 4 most urgent departments on Home; full 13 live on /department-selection
  const quickDepartments = DEPARTMENTS.slice(0, 4);

  return (
    <div className="min-h-screen bg-[#fff7f7] py-5 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-5 animate-fade-in">
        {/* 1. Compact Header: Greeting + Medical ID */}
        <div className="flex items-center justify-between bg-white rounded-3xl px-5 py-3.5 border border-[#f3d5d5] shadow-[0_8px_20px_rgba(239,68,68,0.05)]">
          <div>
            <p className="text-xs font-semibold text-[#6b7280]">Welcome back,</p>
            <h2 className="text-lg font-black text-[#111827] tracking-tight">
              {currentUser?.name || firstName}
            </h2>
          </div>

          <Link
            to="/profile"
            className="flex items-center gap-2.5 group"
            aria-label="Open Medical Profile"
          >
            <div className="hidden sm:block text-right">
              <div className="text-xs font-bold text-[#111827] group-hover:text-red-600 transition-colors">
                Medical ID
              </div>
              <div className="text-[11px] font-semibold text-[#6b7280]">
                Blood: {currentUser?.bloodGroup || 'O+'}
              </div>
            </div>
            {currentUser?.avatarUrl ? (
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.name}
                className="w-10 h-10 rounded-full object-cover border-2 border-red-100 shadow-sm"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#E96F75] to-[#D94F59] text-white font-black text-sm flex items-center justify-center border-2 border-red-100 shadow-sm">
                {initials}
              </div>
            )}
          </Link>
        </div>

        {/* Active Incident Banner (shown only when an alert is in progress) */}
        {activeEmergency && (
          <Link
            to={`/sos-status?id=${activeEmergency.emergencyId}`}
            className="flex items-center justify-between p-4 rounded-3xl bg-red-50 border border-red-200 text-[#111827] hover:shadow-md transition-all"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-red-600 text-white flex items-center justify-center shrink-0">
                <Radio className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <div className="text-[11px] font-black uppercase tracking-wider text-red-700">
                  Active SOS • {activeEmergency.status.replace(/_/g, ' ')}
                </div>
                <div className="text-xs sm:text-sm font-bold text-[#111827]">
                  {activeEmergency.emergencyType} ({activeEmergency.emergencyId}) — Tap to View SOS Status
                </div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-red-600 shrink-0" />
          </Link>
        )}

        {/* 2. Main Emergency Hero Card */}
        <section className="bg-white rounded-[32px] border border-[#f3d5d5] shadow-[0_14px_30px_rgba(239,68,68,0.08)] px-5 py-7 sm:px-8 sm:py-9 text-center">
          <div className="max-w-lg mx-auto space-y-1.5 mb-5">
            <h1 className="text-2xl sm:text-4xl font-black text-[#111827] tracking-tight">
              Need Emergency Help?
            </h1>
            <p className="text-sm text-[#4b5563]">
              Press and hold <strong>SOS</strong> for 2 seconds for instant alert, or pick an option below.
            </p>
          </div>

          <HoldSOSButton selectedDepartment="police" medicalSupportRequired={true} />

          {/* Clean Inline GPS Location Bar + Direct Area Fallback + 1-Tap Nearby Shortcuts */}
          <div className="mt-6 max-w-2xl mx-auto rounded-2xl bg-[#fff7f7] border border-[#f3d5d5] p-3.5 text-left space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0 mt-0.5">
                  {gpsLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#6b7280] flex items-center gap-1.5">
                    <span>
                      {gpsSource === 'google-geolocation-api'
                        ? 'Approximate Network Area'
                        : gpsSource === 'manual' || gpsSource === 'search'
                          ? 'Selected Area'
                          : 'Your Location'}
                    </span>
                    {latitude != null && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                  </div>
                  {latitude != null && longitude != null ? (
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-[#111827] truncate">
                        {address?.formatted || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`}
                        {accuracy ? ` (±${accuracy}m)` : ''}
                      </div>
                      {gpsError && (
                        <p className="text-[11px] text-amber-700 font-medium">{gpsError}</p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-0.5">
                      <div className="text-xs font-semibold text-red-600 flex items-start gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{gpsLoading ? 'Finding your GPS location...' : gpsError || 'Tap Refresh GPS'}</span>
                      </div>
                      {!gpsLoading && gpsError && (
                        <p className="text-[11px] text-[#6b7280]">
                          Tip: Click the icon left of the URL bar to allow Location, or search your area / use Network below.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={getCurrentLocation}
                  disabled={gpsLoading}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-red-50 border border-[#f3d5d5] text-red-700 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${gpsLoading ? 'animate-spin' : ''}`} />
                  <span>{gpsLoading ? 'Locating...' : 'Refresh GPS'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAreaBox((v) => !v)}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-red-50 border border-[#f3d5d5] text-[#111827] text-xs font-bold"
                >
                  {latitude != null ? 'Change Area' : 'Search Area'}
                </button>
                {latitude == null && (
                  <button
                    type="button"
                    onClick={estimateLocationFallback}
                    disabled={gpsLoading}
                    className="px-3 py-2 rounded-xl bg-[#292929] hover:bg-black text-white text-xs font-bold"
                  >
                    Use Network
                  </button>
                )}
              </div>
            </div>

            {(showAreaBox || (latitude == null && !gpsLoading && gpsError)) && (
              <div className="pt-2 border-t border-[#f3d5d5]/70 space-y-2">
                <form onSubmit={handleAreaSearch} className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-[#929292] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={areaQuery}
                      onChange={(e) => setAreaQuery(e.target.value)}
                      placeholder="Type your street, area, or city (e.g. Uttarpara, Hooghly)..."
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#f3d5d5] bg-white text-xs font-semibold text-[#111827] placeholder:text-[#929292] focus:outline-none focus:border-[#E96F75]"
                    />
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="submit"
                      disabled={areaSearching}
                      className="px-3.5 py-2 rounded-xl bg-[#D94F59] hover:bg-[#c5414b] text-white text-xs font-extrabold shrink-0"
                    >
                      {areaSearching ? 'Searching...' : 'Set Area'}
                    </button>
                    <Link
                      to="/nearby-services"
                      className="px-3 py-2 rounded-xl bg-white border border-[#f3d5d5] hover:bg-red-50 text-xs font-bold text-[#111827] shrink-0"
                    >
                      Pin on Map
                    </Link>
                  </div>
                </form>

                {areaMatches.length > 0 && (
                  <div className="bg-white border border-[#f3d5d5] rounded-xl divide-y divide-[#f3d5d5] overflow-hidden">
                    {areaMatches.map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handlePickArea(item)}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-[#FCEBEC]/60 transition-colors flex items-center justify-between gap-2"
                      >
                        <span className="font-semibold text-[#111827] truncate">{item.formatted}</span>
                        <span className="text-[10px] font-black text-[#D94F59] shrink-0">Use Spot</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#f3d5d5]/70">
              <span className="text-[11px] font-bold text-[#6b7280]">Find nearest:</span>
              <Link
                to="/nearby-services?type=hospital"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#f3d5d5] hover:border-rose-300 text-xs font-bold text-[#111827]"
              >
                <Hospital className="w-3.5 h-3.5 text-rose-600" />
                <span>Hospitals</span>
              </Link>
              <Link
                to="/nearby-services?type=police"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#f3d5d5] hover:border-blue-300 text-xs font-bold text-[#111827]"
              >
                <Shield className="w-3.5 h-3.5 text-blue-600" />
                <span>Police</span>
              </Link>
              <Link
                to="/nearby-services?type=fire_station"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#f3d5d5] hover:border-orange-300 text-xs font-bold text-[#111827]"
              >
                <Flame className="w-3.5 h-3.5 text-orange-600" />
                <span>Fire Station</span>
              </Link>
              <Link
                to="/nearby-services?type=department_office"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#f3d5d5] hover:border-purple-300 text-xs font-bold text-[#111827]"
              >
                <Building2 className="w-3.5 h-3.5 text-purple-600" />
                <span>Dept Offices</span>
              </Link>
            </div>
          </div>

          {/* 3 Clear Primary Actions */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto text-left">
            <button
              type="button"
              onClick={() => navigate('/department-selection')}
              className="p-4 rounded-2xl border border-[#f3d5d5] bg-[#fff7f7] hover:bg-red-50/70 transition-all flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-black text-[#111827]">Report Emergency</div>
                <div className="text-[11px] text-[#6b7280]">Choose from 13 departments</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('/nearby-services')}
              className="p-4 rounded-2xl border border-[#f3d5d5] bg-[#fff7f7] hover:bg-blue-50/60 transition-all flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-black text-[#111827]">Live Map & Routes</div>
                <div className="text-[11px] text-[#6b7280]">Directions to nearby help</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setAiModalOpen(true)}
              className="p-4 rounded-2xl border border-[#f3d5d5] bg-[#fff7f7] hover:bg-purple-50/60 transition-all flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-black text-[#111827]">AI Help Assistant</div>
                <div className="text-[11px] text-[#6b7280]">Describe or speak your issue</div>
              </div>
            </button>
          </div>
        </section>

        {/* 3. Quick Department Grid (Top 4 + See All 13) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div>
              <h2 className="text-base sm:text-lg font-black text-[#111827]">Quick Emergency Report</h2>
              <p className="text-xs text-[#6b7280]">Tap a team to open a fast 2-step form</p>
            </div>
            <Link
              to="/department-selection"
              className="px-3.5 py-2 rounded-xl bg-white border border-[#f3d5d5] text-xs font-bold text-red-600 hover:bg-red-50 flex items-center gap-1 transition-colors"
            >
              <span>See All 13</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {quickDepartments.map((dept) => (
              <DepartmentCard
                key={dept.id}
                department={dept}
                onSelect={(d) => navigate(`/emergency-details?dept=${d.id}`)}
              />
            ))}
          </div>
        </section>
      </div>

      <AIAssistantModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        onApplyRecommendation={(rec) =>
          navigate(`/emergency-details?dept=${rec.primaryDepartment || 'fire'}`)
        }
      />
    </div>
  );
};
