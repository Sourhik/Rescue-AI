import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  MapPin,
  Navigation,
  RefreshCw,
  Hospital,
  Shield,
  Flame,
  ExternalLink,
  Clock,
  Route,
  Phone,
  AlertTriangle,
  Loader2,
  Search,
  CheckCircle2,
  Radio,
  Building2,
} from 'lucide-react';
import { useGeolocation } from '../hooks/useGeolocation';
import { emergencyServicesApi } from '../services/api/emergencyServicesApi';
import { MapView } from '../components/map/MapView';

const SERVICE_FILTERS = [
  { id: 'all', label: 'All Offices', icon: MapPin },
  { id: 'hospital', label: 'Hospitals', icon: Hospital },
  { id: 'police', label: 'Police', icon: Shield },
  { id: 'fire_station', label: 'Fire', icon: Flame },
  { id: 'department_office', label: 'Dept Offices', icon: Building2 },
];

const TRAVEL_MODES = [
  { id: 'DRIVE', label: 'Drive' },
  { id: 'TWO_WHEELER', label: '2-Wheeler' },
  { id: 'WALK', label: 'Walk' },
];

const TYPE_META = {
  hospital: {
    label: 'Hospital',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  police: {
    label: 'Police Station',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  fire_station: {
    label: 'Fire Station',
    badgeClass: 'bg-[#FCEBEC] text-[#D94F59] border-[#F5C6C9]',
  },
  department_office: {
    label: 'Department Office',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
};

export const NearbyServices = () => {
  const [searchParams] = useSearchParams();
  const initialType = searchParams.get('type');
  const validInitial = ['all', 'hospital', 'police', 'fire_station', 'department_office'].includes(initialType)
    ? initialType
    : 'all';

  const {
    latitude,
    longitude,
    accuracy,
    address,
    source,
    permissionState,
    loading: gpsLoading,
    error: gpsError,
    isWatching,
    getCurrentLocation,
    estimateLocationFallback,
    setManualLocation,
    searchAddress,
    startWatching,
    stopWatching,
  } = useGeolocation(true);

  const [areaSearch, setAreaSearch] = useState('');
  const [areaResults, setAreaResults] = useState([]);
  const [areaSearching, setAreaSearching] = useState(false);

  const [serviceType, setServiceType] = useState(validInitial);
  const [searchQuery, setSearchQuery] = useState('');
  const [radius, setRadius] = useState(10000);
  const [travelMode, setTravelMode] = useState('DRIVE');

  const [services, setServices] = useState([]);
  const [counts, setCounts] = useState({ hospital: 0, police: 0, fire_station: 0, department_office: 0 });
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [providerNotice, setProviderNotice] = useState('');
  const [routeCalculated, setRouteCalculated] = useState(false);

  const [selectedService, setSelectedService] = useState(null);
  const [activeRoute, setActiveRoute] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState('');

  useEffect(() => {
    if (initialType && ['all', 'hospital', 'police', 'fire_station', 'department_office'].includes(initialType)) {
      setServiceType(initialType);
    }
  }, [initialType]);

  const fetchNearby = useCallback(async () => {
    if (latitude == null || longitude == null) return;

    setSearchLoading(true);
    setSearchError('');

    try {
      const res = await emergencyServicesApi.getNearbyServices({
        lat: latitude,
        lng: longitude,
        type: serviceType,
        radius,
        travelMode,
      });

      setServices(res.services || []);
      setCounts(res.counts || { hospital: 0, police: 0, fire_station: 0, department_office: 0 });
      setRouteCalculated(Boolean(res.routeCalculated));
      setProviderNotice(res.notice || '');
    } catch (err) {
      setServices([]);
      setSearchError(
        err.message ||
          'Unable to fetch nearby emergency services. Ensure backend server & Google Maps API key are configured.'
      );
    } finally {
      setSearchLoading(false);
    }
  }, [latitude, longitude, serviceType, radius, travelMode]);

  useEffect(() => {
    fetchNearby();
  }, [fetchNearby]);

  const handleSelectAndRoute = async (service) => {
    setSelectedService(service);
    setRouteError('');

    if (latitude == null || longitude == null || !service?.latitude || !service?.longitude) return;

    setRouteLoading(true);
    try {
      const res = await emergencyServicesApi.getRoute({
        originLat: latitude,
        originLng: longitude,
        destLat: service.latitude,
        destLng: service.longitude,
        travelMode,
      });
      setActiveRoute(res.data || null);
    } catch (err) {
      setActiveRoute(null);
      setRouteError(err.message || 'Could not compute road route.');
    } finally {
      setRouteLoading(false);
    }
  };

  const handleAreaSearch = async (e) => {
    e.preventDefault();
    if (!areaSearch.trim()) return;
    setAreaSearching(true);
    const matches = await searchAddress(areaSearch);
    setAreaResults(matches || []);
    setAreaSearching(false);
  };

  const handlePickAreaResult = (item) => {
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
    setAreaResults([]);
    setAreaSearch('');
    setSelectedService(null);
    setActiveRoute(null);
  };

  const hasLocation = latitude != null && longitude != null;
  const filteredServices = services.filter((s) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (s.name || '').toLowerCase().includes(q) ||
      (s.address || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="nearby-services-page min-h-screen bg-[#FFF8F8] py-6 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-5 animate-fade-in">
        {/* Header Card */}
        <div className="ios-card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FCEBEC] text-[#D94F59]">
              <MapPin className="w-3 h-3" /> Google Maps Emergency Locator
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-[#292929] mt-1">
              Nearby Emergency Services
            </h1>
            <p className="text-xs text-[#929292] mt-0.5">
              Hospitals, police stations, and fire stations sorted by real road distance & travel time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={getCurrentLocation}
              disabled={gpsLoading}
              className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#E96F75] to-[#D94F59] text-white text-xs font-black flex items-center gap-1.5 shadow-[0_6px_18px_rgba(217,79,89,0.25)] active:scale-95 transition-transform disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${gpsLoading ? 'animate-spin' : ''}`} />
              <span>{gpsLoading ? 'Refreshing...' : 'Refresh Location'}</span>
            </button>

            <button
              type="button"
              onClick={isWatching ? stopWatching : startWatching}
              className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold flex items-center gap-1.5 border transition-all ${
                isWatching
                  ? 'bg-[#D94F59] text-white border-[#D94F59]'
                  : 'bg-white text-[#292929] border-[#F4DFE1] hover:bg-[#FFF8F8]'
              }`}
            >
              <Radio className={`w-3.5 h-3.5 ${isWatching ? 'animate-pulse' : 'text-[#E96F75]'}`} />
              <span>{isWatching ? 'Live GPS ON' : 'Live GPS'}</span>
            </button>
          </div>
        </div>

        {/* Current Location Strip + Exact Address Override */}
        <div className="ios-card p-4 sm:p-5 space-y-3">
          {hasLocation ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#FCEBEC] text-[#D94F59] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-black uppercase tracking-wider text-[#D94F59]">
                      {source === 'google-geolocation-api'
                        ? 'Network Location Estimate'
                        : source === 'manual'
                        ? 'Pinned Map Location'
                        : source === 'search'
                        ? 'Selected Address Location'
                        : 'Live GPS Position'}{' '}
                      {accuracy ? `• ±${accuracy}m` : ''}
                    </span>
                    {accuracy > 100 && source === 'device-gps' && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        Approximate Wi-Fi/IP Fix — drag pin or search area if inaccurate
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-bold text-[#292929] mt-0.5">
                    {address?.formatted || 'Converting coordinates...'}
                  </div>
                  <div className="text-[11px] font-mono text-[#929292]">
                    {latitude.toFixed(5)}, {longitude.toFixed(5)} • Permission: {permissionState}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#FCEBEC] text-[#D94F59] flex items-center justify-center shrink-0">
                  {gpsLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <AlertTriangle className="w-5 h-5" />}
                </div>
                <div>
                  <div className="text-sm font-black text-[#292929]">
                    {gpsLoading ? 'Detecting your GPS location...' : 'GPS Location Required'}
                  </div>
                  <p className="text-xs text-[#929292] mt-0.5">
                    {gpsError || 'Allow browser location permission, search your area below, or tap the map to pin.'}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={getCurrentLocation}
                  className="px-3.5 py-2 rounded-2xl bg-[#FCEBEC] text-[#D94F59] text-xs font-extrabold"
                >
                  Retry GPS
                </button>
                <button
                  type="button"
                  onClick={estimateLocationFallback}
                  className="px-3.5 py-2 rounded-2xl bg-[#292929] text-white text-xs font-extrabold"
                >
                  Network Estimate
                </button>
              </div>
            </div>
          )}

          {/* Search / Correct Current Area Form */}
          <form onSubmit={handleAreaSearch} className="pt-2 border-t border-[#F4DFE1] flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[#929292] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={areaSearch}
                onChange={(e) => setAreaSearch(e.target.value)}
                placeholder="Wrong GPS on desktop/Wi-Fi? Type your area, street, or city (e.g. Uttarpara, Hooghly)..."
                className="w-full pl-9 pr-3 py-2 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] placeholder:text-[#929292] focus:outline-none focus:border-[#E96F75]"
              />
            </div>
            <button
              type="submit"
              disabled={areaSearching}
              className="px-4 py-2 rounded-2xl bg-[#FCEBEC] hover:bg-[#F7DADF] text-[#D94F59] text-xs font-extrabold shrink-0"
            >
              {areaSearching ? 'Searching...' : 'Set My Area'}
            </button>
          </form>

          {areaResults.length > 0 && (
            <div className="bg-[#FFF8F8] border border-[#F4DFE1] rounded-2xl divide-y divide-[#F4DFE1] overflow-hidden">
              {areaResults.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handlePickAreaResult(item)}
                  className="w-full text-left px-3.5 py-2.5 text-xs hover:bg-[#FCEBEC]/60 transition-colors flex items-center justify-between gap-2"
                >
                  <span className="font-semibold text-[#292929] truncate">{item.formatted}</span>
                  <span className="text-[10px] font-black text-[#D94F59] shrink-0">Use Spot</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Search & Filter Controls */}
        <div className="ios-card p-4 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Search input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#929292] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search hospital, police station, street..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] placeholder:text-[#929292] focus:outline-none focus:border-[#E96F75]"
              />
            </div>

            {/* Radius + Travel Mode */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
                className="px-3 py-2 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-bold text-[#292929]"
              >
                <option value={3000}>3 km radius</option>
                <option value={5000}>5 km radius</option>
                <option value={10000}>10 km radius</option>
                <option value={20000}>20 km radius</option>
              </select>

              <div className="flex items-center gap-1 bg-[#FFF8F8] p-1 rounded-2xl border border-[#F4DFE1]">
                {TRAVEL_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setTravelMode(m.id)}
                    className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
                      travelMode === m.id
                        ? 'bg-[#FCEBEC] text-[#D94F59]'
                        : 'text-[#929292] hover:text-[#292929]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Service Type Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {SERVICE_FILTERS.map((f) => {
              const Icon = f.icon;
              const active = serviceType === f.id;
              const countText = f.id === 'all' ? services.length : counts[f.id] ?? 0;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setServiceType(f.id)}
                  className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                    active
                      ? 'bg-gradient-to-r from-[#E96F75] to-[#D94F59] text-white shadow-sm'
                      : 'bg-[#FFF8F8] text-[#292929] border border-[#F4DFE1] hover:bg-[#FCEBEC]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{f.label}</span>
                  {hasLocation && (
                    <span
                      className={`px-1.5 rounded-full text-[10px] ${
                        active ? 'bg-white/25 text-white' : 'bg-white text-[#929292]'
                      }`}
                    >
                      {countText}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Map & Nearby Facilities Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Interactive Map */}
          <div className="lg:col-span-7 space-y-3">
            <div className="ios-card p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <span className="text-xs font-black uppercase tracking-wider text-[#292929]">
                  Interactive Emergency Map
                </span>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-[#929292]">
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Hospital
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-700" /> Police
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#D94F59]" /> Fire
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-600" /> Dept Office
                  </span>
                </div>
              </div>

              <MapView
                height="440px"
                zoom={14}
                userLocation={
                  hasLocation
                    ? { lat: latitude, lng: longitude, isSOS: false, address: address?.formatted }
                    : null
                }
                accuracy={accuracy}
                isDraggable={true}
                onLocationChange={({ lat, lng }) => setManualLocation(lat, lng)}
                nearbyServices={filteredServices}
                selectedService={selectedService}
                onSelectService={handleSelectAndRoute}
                routePath={activeRoute?.path || []}
                alternativeRoutes={activeRoute?.alternativeRoutes || []}
                showRoute={Boolean(activeRoute?.alternativeRoutes?.length || activeRoute?.path?.length)}
                interactivePick={true}
                onLocationSelect={({ lat, lng }) => setManualLocation(lat, lng)}
                onUseMyLocation={getCurrentLocation}
              />

              {selectedService && (
                <div className="p-4 rounded-2xl bg-[#FCEBEC]/70 border border-[#E96F75]/40 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-wider text-[#D94F59] flex items-center gap-1">
                        <Route className="w-3.5 h-3.5" />
                        <span>Routes to Selected Office ({travelMode})</span>
                      </div>
                      <div className="text-sm font-black text-[#292929] mt-0.5">
                        {selectedService.name}
                      </div>
                      {routeLoading ? (
                        <div className="text-xs text-[#D94F59] font-semibold flex items-center gap-1.5 mt-1">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Calculating shortest, middle & longest routes...</span>
                        </div>
                      ) : routeError ? (
                        <div className="text-xs text-[#D94F59] font-semibold mt-1">{routeError}</div>
                      ) : activeRoute ? (
                        <div className="text-xs font-bold text-[#292929] mt-1 flex items-center gap-3">
                          <span>Shortest: {activeRoute.distanceText}</span>
                          <span>•</span>
                          <span>ETA {activeRoute.durationText}</span>
                        </div>
                      ) : null}
                    </div>

                    <a
                      href={
                        activeRoute?.navigationUrl ||
                        selectedService.navigationUrl ||
                        `https://www.google.com/maps/dir/?api=1&destination=${selectedService.latitude},${selectedService.longitude}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#E96F75] to-[#D94F59] text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm shrink-0"
                    >
                      <Navigation className="w-4 h-4" />
                      <span>Navigate</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  {activeRoute?.alternativeRoutes?.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E96F75]/25 text-[11px] font-bold">
                      {activeRoute.alternativeRoutes.map((alt) => (
                        <span
                          key={alt.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[#292929]"
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-black/20"
                            style={{ backgroundColor: alt.color }}
                          />
                          <span>{alt.label}:</span>
                          <span>{alt.distanceText}</span>
                          {alt.durationText && <span className="text-[#6b7280]">({alt.durationText})</span>}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Results Cards */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-black uppercase tracking-wider text-[#929292]">
                Nearby Results ({filteredServices.length})
              </h2>
              {routeCalculated && (
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Sorted by Road Distance
                </span>
              )}
            </div>

            {searchLoading && (
              <div className="ios-card p-8 text-center space-y-2">
                <Loader2 className="w-7 h-7 animate-spin text-[#E96F75] mx-auto" />
                <div className="text-sm font-bold text-[#292929]">Searching nearby services...</div>
                <p className="text-xs text-[#929292]">
                  Finding real nearby hospitals, police stations, and fire stations...
                </p>
              </div>
            )}

            {!searchLoading && providerNotice && !searchError && (
              <div className="rounded-2xl bg-[#FCEBEC]/60 border border-[#F4DFE1] px-3.5 py-2.5 text-[11px] font-semibold text-[#292929]">
                {providerNotice}
              </div>
            )}

            {!searchLoading && searchError && (
              <div className="ios-card p-5 bg-[#FCEBEC]/60 border border-[#E96F75]/40 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-black text-[#D94F59]">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Services Lookup Notice</span>
                </div>
                <p className="text-xs text-[#292929] leading-relaxed">{searchError}</p>
              </div>
            )}

            {!searchLoading && !searchError && hasLocation && filteredServices.length === 0 && (
              <div className="ios-card p-8 text-center space-y-2.5">
                <MapPin className="w-7 h-7 text-[#929292] mx-auto" />
                <div className="text-sm font-bold text-[#292929]">No Matching Services Found</div>
                <p className="text-xs text-[#929292]">
                  Try clearing your search filter or expanding the search radius.
                </p>
                {radius < 20000 && (
                  <button
                    type="button"
                    onClick={() => setRadius(20000)}
                    className="px-4 py-2 rounded-xl bg-[#FCEBEC] hover:bg-[#F7DADF] text-[#D94F59] text-xs font-extrabold"
                  >
                    Expand Search to 20 km
                  </button>
                )}
              </div>
            )}

            {!searchLoading && filteredServices.length > 0 && (
              <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                {filteredServices.map((service) => {
                  const meta = TYPE_META[service.serviceType] || TYPE_META.hospital;
                  const isSelected = selectedService?.placeId === service.placeId;
                  return (
                    <div
                      key={`${service.placeId}-${service.serviceType}`}
                      className={`ios-card p-4 transition-all ${
                        isSelected ? 'border-2 border-[#D94F59]' : 'hover:-translate-y-0.5'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span
                            className={`inline-block text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                          <h3 className="text-sm font-black text-[#292929] mt-1">{service.name}</h3>
                        </div>
                        {service.openNow !== null && (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              service.openNow
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-[#929292]'
                            }`}
                          >
                            {service.openNow ? 'Open' : 'Closed'}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[#929292] mt-1">{service.address}</p>

                      <div className="flex flex-wrap items-center gap-3 mt-2.5 text-xs font-bold text-[#292929]">
                        <span className="flex items-center gap-1 text-[#D94F59]">
                          <Route className="w-3.5 h-3.5" />
                          {service.distanceText}
                        </span>
                        {service.durationText && (
                          <span className="flex items-center gap-1 text-emerald-700">
                            <Clock className="w-3.5 h-3.5" />
                            {service.durationText}
                          </span>
                        )}
                        {service.phoneNumber && (
                          <a
                            href={`tel:${service.phoneNumber}`}
                            className="flex items-center gap-1 text-[#292929] hover:text-[#D94F59]"
                          >
                            <Phone className="w-3.5 h-3.5 text-[#E96F75]" />
                            {service.phoneNumber}
                          </a>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-[#F4DFE1]">
                        <button
                          type="button"
                          onClick={() => handleSelectAndRoute(service)}
                          className="py-2 px-3 rounded-2xl bg-[#FCEBEC] hover:bg-[#F7DADF] text-[#D94F59] text-xs font-extrabold flex items-center justify-center gap-1.5"
                        >
                          <Route className="w-3.5 h-3.5" />
                          <span>Show Route</span>
                        </button>
                        <a
                          href={service.navigationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2 px-3 rounded-2xl bg-gradient-to-r from-[#E96F75] to-[#D94F59] text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>Navigate</span>
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
