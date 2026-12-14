import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Navigation,
  ShieldAlert,
  AlertTriangle,
  Send,
  Building2,
  Check,
  User,
  Phone,
  FileText,
  HelpCircle,
  Sparkles
} from 'lucide-react';
import { DEPARTMENTS, getDepartmentById } from '../data/departments';
import { MediaUpload } from './MediaUpload';
import { MapView } from './MapView';
import { SOSConfirmationModal } from './SOSConfirmationModal';
import { IconRenderer } from './IconRenderer';

export const EmergencyForm = ({ initialDeptId = 'fire', onSubmit, onCancel }) => {
  const [primaryDeptId, setPrimaryDeptId] = useState(initialDeptId);
  const [isSOS, setIsSOS] = useState(true);
  const [userName, setUserName] = useState('Sourhik Chatterjee');
  const [userPhone, setUserPhone] = useState('+91 98301 23456');
  const [country, setCountry] = useState('India');
  const [stateName, setStateName] = useState('West Bengal');
  const [city, setCity] = useState('Kolkata');
  const [area, setArea] = useState('Uttarpara, GT Road');
  const [landmark, setLandmark] = useState('Near Riverfront Market');
  
  // Coordinates
  const [latitude, setLatitude] = useState(22.5804);
  const [longitude, setLongitude] = useState(88.3582);
  const [locationAddress, setLocationAddress] = useState('142 Grand Trunk Road, Uttarpara, Kolkata');
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [locationSuccess, setLocationSuccess] = useState(true);

  // Selected Emergency Category
  const [emergencyType, setEmergencyType] = useState('');
  const [description, setDescription] = useState('');
  const [media, setMedia] = useState([]);
  const [additionalDepartments, setAdditionalDepartments] = useState([]);

  // SOS confirmation modal
  const [showSOSModal, setShowSOSModal] = useState(false);

  const primaryDept = getDepartmentById(primaryDeptId);

  // Reset emergency type if primary dept changes
  useEffect(() => {
    if (primaryDept.emergencyTypes && primaryDept.emergencyTypes.length > 0) {
      setEmergencyType(primaryDept.emergencyTypes[0]);
    }
  }, [primaryDeptId]);

  // Handle GPS location detection
  const handleDetectLocation = () => {
    setIsDetectingLocation(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          setLatitude(lat);
          setLongitude(lng);
          setLocationAddress(`GPS Site: Lat ${lat.toFixed(4)}, Lng ${lng.toFixed(4)}`);
          setIsDetectingLocation(false);
          setLocationSuccess(true);
        },
        (error) => {
          console.warn('Geolocation failed, fallback to city coords:', error);
          setIsDetectingLocation(false);
          // Keep simulated coordinates
          setLocationSuccess(true);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    } else {
      setIsDetectingLocation(false);
    }
  };

  const handleToggleAdditionalDept = (deptId) => {
    if (deptId === primaryDeptId) return;
    setAdditionalDepartments((prev) =>
      prev.includes(deptId) ? prev.filter((d) => d !== deptId) : [...prev, deptId]
    );
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (isSOS) {
      setShowSOSModal(true);
    } else {
      finalizeSubmission();
    }
  };

  const finalizeSubmission = () => {
    const payload = {
      primaryDepartment: primaryDeptId,
      isSOS,
      priority: isSOS ? 'SOS' : 'Normal',
      userName,
      userPhone,
      country,
      state: stateName,
      city,
      area,
      landmark,
      latitude,
      longitude,
      locationAddress: locationAddress || `${area}, ${city}`,
      emergencyType: emergencyType || primaryDept.emergencyTypes[0] || 'General Emergency',
      description: description || (isSOS ? 'URGENT SOS Broadcast triggered.' : 'Emergency assistance required.'),
      media,
      additionalDepartments
    };

    setShowSOSModal(false);
    onSubmit(payload);
  };

  return (
    <div className="emergency-form-wrapper max-w-4xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-fade-in">
      {/* Form Header Banner */}
      <div
        className="p-6 md:p-8 text-white relative overflow-hidden transition-all duration-300"
        style={{
          background: isSOS
            ? 'linear-gradient(135deg, #DC2626 0%, #B91C1C 50%, #991B1B 100%)'
            : `linear-gradient(135deg, ${primaryDept.color} 0%, #0F172A 100%)`
        }}
      >
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-inner"
            >
              <IconRenderer name={primaryDept.icon} size={30} color="#ffffff" />
            </div>
            <div>
              <div className="text-xs font-black uppercase tracking-widest text-red-100 flex items-center gap-1.5">
                <span>RESCUE AI DISPATCH</span>
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
              </div>
              <h2 className="text-2xl md:text-3xl font-black tracking-tight text-white">
                {primaryDept.name} Assistance
              </h2>
            </div>
          </div>

          {/* Mode Switcher: Normal vs SOS */}
          <div className="bg-black/30 backdrop-blur-md p-1.5 rounded-2xl flex items-center gap-1 self-start md:self-auto border border-white/20">
            <button
              type="button"
              onClick={() => setIsSOS(false)}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all ${
                !isSOS
                  ? 'bg-amber-500 text-slate-950 shadow-md scale-102'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              🟠 Normal Report
            </button>
            <button
              type="button"
              onClick={() => setIsSOS(true)}
              className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                isSOS
                  ? 'bg-red-600 text-white shadow-lg shadow-red-900/40 ring-2 ring-white scale-105 animate-pulse'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              🔴 Critical SOS
            </button>
          </div>
        </div>
      </div>

      <form onSubmit={handleFormSubmit} className="p-6 md:p-8 space-y-8">
        {/* Section 1: Citizen Contact Information */}
        <div>
          <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 mb-3 flex items-center gap-2">
            <User className="w-4 h-4 text-blue-600" />
            1. Caller & Contact Information
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="e.g. Sourhik Chatterjee"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-red-500 focus:ring-2 focus:ring-red-100 text-sm font-semibold text-slate-900 outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Phone Number <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                required
                value={userPhone}
                onChange={(e) => setUserPhone(e.target.value)}
                placeholder="+91 98301 23456"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-red-500 focus:ring-2 focus:ring-red-100 text-sm font-semibold text-slate-900 outline-none transition-all"
              />
            </div>
          </div>
        </div>

        {/* Section 2: GPS Location & Interactive Map */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-red-600" />
              2. Incident Location & GPS Coordinates
            </h3>

            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={isDetectingLocation}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl border border-blue-200 transition-all active:scale-95"
            >
              <Navigation className={`w-3.5 h-3.5 ${isDetectingLocation ? 'animate-spin' : ''}`} />
              {isDetectingLocation ? 'Detecting GPS...' : '📍 Auto-Detect My Location'}
            </button>
          </div>

          {/* Location status badge */}
          {locationSuccess && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 mb-4 flex items-center justify-between text-xs text-emerald-900">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                <span className="font-bold">📍 Current Location Detected</span>
              </div>
              <div className="font-mono text-[11px] font-bold bg-white px-2.5 py-1 rounded-lg border border-emerald-200">
                Lat: {Number(latitude).toFixed(4)} | Long: {Number(longitude).toFixed(4)}
              </div>
            </div>
          )}

          {/* Map picker preview */}
          <div className="mb-4">
            <MapView
              center={[latitude, longitude]}
              zoom={14}
              height="240px"
              userLocation={{ lat: latitude, lng: longitude, isSOS: isSOS, address: locationAddress }}
              interactivePick={true}
              onLocationSelect={({ lat, lng }) => {
                setLatitude(lat);
                setLongitude(lng);
                setLocationAddress(`Selected Location: Lat ${lat.toFixed(4)}, Lng ${lng.toFixed(4)}`);
              }}
            />
          </div>

          {/* Address Fields */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Country</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">State</label>
              <input
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Area / Locality</label>
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. Sector 5, Block C"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Emergency Type Specific to Department */}
        <div>
          <h3 className="text-sm font-black uppercase tracking-wider text-slate-800 mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            3. Specific Emergency Category ({primaryDept.name})
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {(primaryDept.emergencyTypes || []).map((type) => {
              const isSelected = emergencyType === type;
              return (
                <button
                  type="button"
                  key={type}
                  onClick={() => setEmergencyType(type)}
                  className={`p-3 rounded-xl border text-xs font-bold text-left transition-all flex items-center justify-between ${
                    isSelected
                      ? 'border-red-600 bg-red-50/80 text-red-900 ring-2 ring-red-200'
                      : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <span className="leading-snug">{type}</span>
                  {isSelected && <Check className="w-4 h-4 text-red-600 shrink-0 ml-1" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 4: Emergency Description */}
        <div>
          <label className="block text-sm font-black uppercase tracking-wider text-slate-800 mb-2 flex items-center gap-2">
            <FileText className="w-4 h-4 text-purple-600" />
            4. Describe the Emergency Situation
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Fire has started on the second floor. People may still be inside. Heavy smoke spreading."
            className="w-full px-4 py-3 rounded-2xl border border-slate-300 focus:border-red-500 focus:ring-2 focus:ring-red-100 text-sm font-medium text-slate-900 outline-none transition-all placeholder:text-slate-400"
          />
        </div>

        {/* Section 5: Media Upload */}
        <MediaUpload media={media} onMediaChange={setMedia} />

        {/* Section 6: Additional Coordinated Departments */}
        <div className="bg-slate-50 p-5 rounded-3xl border border-slate-200">
          <div className="mb-3">
            <div className="text-xs font-black uppercase tracking-wider text-red-600">
              Multi-Department Assistance
            </div>
            <h3 className="text-base font-black text-slate-900">
              Request Additional Coordinated Help
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Primary: <strong className="text-slate-900">{primaryDept.name}</strong> (Included automatically). Select other units needed at the scene:
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {DEPARTMENTS.filter((d) => d.id !== primaryDeptId).map((dept) => {
              const isChecked = additionalDepartments.includes(dept.id);
              return (
                <div
                  key={dept.id}
                  onClick={() => handleToggleAdditionalDept(dept.id)}
                  className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-center gap-2.5 select-none ${
                    isChecked
                      ? 'border-blue-600 bg-blue-50/90 text-blue-900 shadow-sm'
                      : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <div
                    className="w-6 h-6 rounded-lg flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: dept.color }}
                  >
                    <IconRenderer name={dept.icon} size={13} color="#ffffff" />
                  </div>

                  <span className="text-xs font-bold truncate flex-1">{dept.shortName}</span>
                  
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => {}}
                    className="w-4 h-4 rounded text-blue-600 border-slate-300 focus:ring-blue-500"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pt-4 border-t border-slate-200">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="w-full sm:w-auto px-6 py-4 rounded-2xl border-2 border-slate-300 hover:border-slate-400 bg-white text-slate-700 font-bold text-sm transition-all"
            >
              Cancel
            </button>
          )}

          <button
            type="submit"
            className={`w-full flex-1 py-4 px-8 rounded-2xl font-black text-base uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl transition-all active:scale-98 cursor-pointer ${
              isSOS
                ? 'bg-gradient-to-r from-red-600 via-red-500 to-rose-700 hover:from-red-700 hover:to-rose-800 text-white shadow-red-600/40 animate-pulse'
                : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 shadow-amber-500/30'
            }`}
          >
            {isSOS ? (
              <>
                <ShieldAlert className="w-5 h-5" />
                🔴 SEND CRITICAL SOS NOW
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                🟠 Submit Emergency Report
              </>
            )}
          </button>
        </div>
      </form>

      {/* SOS Confirmation Dialog */}
      <SOSConfirmationModal
        isOpen={showSOSModal}
        onClose={() => setShowSOSModal(false)}
        onConfirm={finalizeSubmission}
        primaryDeptId={primaryDeptId}
        additionalDeptIds={additionalDepartments}
        locationData={{ address: locationAddress }}
        userName={userName}
      />
    </div>
  );
};
