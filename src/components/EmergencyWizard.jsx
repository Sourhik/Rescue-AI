import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  ArrowRight,
  ArrowLeft,
  Check,
  MapPin,
  Navigation,
  Sparkles,
  Loader2,
  HeartPulse,
  Users,
  Camera,
} from 'lucide-react';
import { DEPARTMENTS, getDepartmentById } from '../data/departments';
import { MapView } from './map/MapView';
import { MediaUpload } from './MediaUpload';
import { useGeolocation } from '../hooks/useGeolocation';
import { useEmergency } from '../context/EmergencyContext';
import { AIAssistantModal } from './AIAssistantModal';
import { AIImageAnalyzer } from './AIImageAnalyzer';
import { IconRenderer } from './IconRenderer';

const STEPS = [
  { step: 1, label: 'What Happened & Where' },
  { step: 2, label: 'Extra Help & Send' },
];

export const EmergencyWizard = ({ initialDeptId = 'fire', onSubmit, onCancel, isSubmitting = false }) => {
  const { currentUser } = useEmergency();
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedDeptId, setSelectedDeptId] = useState(initialDeptId);
  const [emergencyType, setEmergencyType] = useState('');

  // Auto-filled citizen details
  const [userName, setUserName] = useState(currentUser?.name || '');
  const [userPhone, setUserPhone] = useState(currentUser?.phone || '');
  const [country, setCountry] = useState(currentUser?.country || 'India');
  const [stateName, setStateName] = useState(currentUser?.state || '');
  const [city, setCity] = useState(currentUser?.city || '');
  const [area, setArea] = useState(currentUser?.area || '');
  const [description, setDescription] = useState('');

  // Support toggles
  const [needOtherDepartment, setNeedOtherDepartment] = useState(false);
  const [medicalSupportRequired, setMedicalSupportRequired] = useState(
    ['medical', 'ambulance'].includes(initialDeptId.toLowerCase())
  );
  const [locationNotice, setLocationNotice] = useState('');
  const [showMediaTools, setShowMediaTools] = useState(false);

  const [priority, setPriority] = useState('SOS');
  const [media, setMedia] = useState([]);
  const [additionalDepartments, setAdditionalDepartments] = useState([]);
  const [aiModalOpen, setAiModalOpen] = useState(false);

  const {
    latitude,
    longitude,
    accuracy,
    address,
    source: gpsSource,
    loading: isLocating,
    error: locationError,
    getCurrentLocation,
    estimateLocationFallback,
    setManualLocation,
  } = useGeolocation(true);

  const primaryDept = getDepartmentById(selectedDeptId);

  useEffect(() => {
    if (primaryDept.emergencyTypes && primaryDept.emergencyTypes.length > 0) {
      setEmergencyType(primaryDept.emergencyTypes[0]);
    }
  }, [selectedDeptId, primaryDept]);

  useEffect(() => {
    if (address) {
      if (address.area) setArea(address.area);
      if (address.city) setCity(address.city);
      if (address.state) setStateName(address.state);
      if (address.country) setCountry(address.country);
    }
  }, [address]);

  const handleToggleAdditionalDept = (deptId) => {
    if (deptId === selectedDeptId) return;
    setAdditionalDepartments((prev) =>
      prev.includes(deptId) ? prev.filter((d) => d !== deptId) : [...prev, deptId]
    );
  };

  const handleApplyAIRec = (rec) => {
    if (rec.primaryDepartment) setSelectedDeptId(rec.primaryDepartment);
    if (rec.emergencyType) setEmergencyType(rec.emergencyType);
    if (rec.description) setDescription(rec.description);
    setPriority(rec.priority || 'SOS');
    if (rec.additionalDepartments?.length > 0) {
      setNeedOtherDepartment(true);
      setAdditionalDepartments(rec.additionalDepartments);
    }
  };

  const handleNext = () => {
    if (latitude == null || longitude == null) {
      setLocationNotice(
        'Please wait for GPS, click "Estimate via Network", or tap the map to pin your location.'
      );
      return;
    }
    setLocationNotice('');
    setCurrentStep(2);
  };

  const handleFinalSubmit = () => {
    if (latitude == null || longitude == null) {
      setLocationNotice(
        'Please detect your GPS location, estimate via network, or tap the map in Step 1 before sending.'
      );
      setCurrentStep(1);
      return;
    }
    setLocationNotice('');
    const finalAddr = address?.formatted || [area, city, stateName, country].filter(Boolean).join(', ');
    const mediaFiles = media.map((m) => m.file).filter(Boolean);

    const payload = {
      primaryDepartment: selectedDeptId,
      priority,
      isSOS: priority === 'SOS',
      emergencyType: emergencyType || primaryDept.emergencyTypes?.[0] || 'General Emergency',
      description: description || 'Emergency assistance requested via Rescue AI.',
      medicalSupportRequired,
      userName,
      userPhone,
      country,
      state: stateName,
      city,
      area,
      latitude,
      longitude,
      locationAccuracy: accuracy || 15,
      locationAddress: finalAddr,
      media,
      mediaFiles,
      additionalDepartments: needOtherDepartment || additionalDepartments.length > 0 ? additionalDepartments : [],
    };

    onSubmit(payload);
  };

  return (
    <div className="max-w-3xl mx-auto ios-card overflow-hidden animate-fade-in">
      {/* Top Coral Header & 2-Step Indicator */}
      <div className="bg-gradient-to-r from-[#E96F75] to-[#D94F59] text-white p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
              <IconRenderer name={primaryDept.icon} size={22} color="#ffffff" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-white/85">
                {primaryDept.name} • Hotline {primaryDept.hotline}
              </div>
              <h2 className="text-xl font-black text-white leading-tight">
                Report an Emergency
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAiModalOpen(true)}
            className="px-3.5 py-2 rounded-2xl bg-white/20 hover:bg-white/30 text-white border border-white/30 text-xs font-extrabold flex items-center gap-1.5 transition-all self-start sm:self-auto"
          >
            <Sparkles className="w-4 h-4" />
            <span>Fill with AI Voice</span>
          </button>
        </div>

        {/* Simple 2-Step Bar */}
        <div className="grid grid-cols-2 gap-2">
          {STEPS.map((s) => {
            const isCompleted = s.step < currentStep;
            const isCurrent = s.step === currentStep;
            return (
              <button
                key={s.step}
                type="button"
                onClick={() => (s.step === 1 || currentStep === 2) && setCurrentStep(s.step)}
                className={`px-3 py-2 rounded-2xl text-left flex items-center gap-2 transition-all ${
                  isCurrent
                    ? 'bg-white text-[#D94F59] font-black shadow-sm'
                    : isCompleted
                    ? 'bg-white/25 text-white font-bold'
                    : 'bg-white/10 text-white/75 font-semibold'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                    isCurrent
                      ? 'bg-[#D94F59] text-white'
                      : isCompleted
                      ? 'bg-white text-[#D94F59]'
                      : 'bg-white/20 text-white'
                  }`}
                >
                  {isCompleted ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : s.step}
                </span>
                <span className="text-xs truncate">{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <div className="p-5 sm:p-7 bg-white space-y-5">
        {currentStep === 1 && (
          <div className="space-y-5 animate-fade-in">
            {/* Department & Emergency Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#292929] mb-1">
                  Department Needed
                </label>
                <select
                  value={selectedDeptId}
                  onChange={(e) => setSelectedDeptId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-bold text-[#292929] focus:outline-none focus:border-[#E96F75]"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.hotline})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#292929] mb-1">
                  What Type of Emergency?
                </label>
                <select
                  value={emergencyType}
                  onChange={(e) => setEmergencyType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-bold text-[#292929] focus:outline-none focus:border-[#E96F75]"
                >
                  {(primaryDept.emergencyTypes || ['General Emergency']).map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* GPS Status & Map Pin */}
            <div className="space-y-2.5">
              <div className="bg-[#FFF8F8] border border-[#F4DFE1] rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#FCEBEC] text-[#D94F59] flex items-center justify-center shrink-0">
                    <Navigation className={`w-5 h-5 ${isLocating ? 'animate-spin' : ''}`} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#292929] truncate">
                      {isLocating
                        ? 'Finding your GPS location...'
                        : latitude != null && longitude != null
                        ? address?.formatted || 'Location Pinned'
                        : 'Location Needed'}
                    </div>
                    <div className="text-[11px] font-mono text-[#6b7280]">
                      {latitude != null && longitude != null ? (
                        <>
                          {Number(latitude).toFixed(5)}, {Number(longitude).toFixed(5)}
                          {accuracy ? ` (±${accuracy}m)` : ''} •{' '}
                          {gpsSource === 'google-geolocation-api'
                            ? 'Network'
                            : gpsSource === 'manual'
                            ? 'Pinned on Map'
                            : 'GPS'}
                        </>
                      ) : (
                        <span className="text-[#D94F59] font-sans font-semibold">
                          {locationError || 'Allow GPS or tap anywhere on the map below.'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => getCurrentLocation()}
                    disabled={isLocating}
                    className="px-3 py-2 bg-[#FCEBEC] hover:bg-[#F7DADF] text-[#D94F59] rounded-xl text-xs font-extrabold flex items-center gap-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{latitude != null ? 'Refresh GPS' : 'Detect GPS'}</span>
                  </button>
                  {latitude == null && (
                    <button
                      type="button"
                      onClick={() => estimateLocationFallback()}
                      disabled={isLocating}
                      className="px-3 py-2 bg-[#292929] text-white rounded-xl text-xs font-bold"
                    >
                      Use Network
                    </button>
                  )}
                </div>
              </div>

              {locationNotice && (
                <div className="bg-[#FCEBEC] border border-[#D94F59] text-[#D94F59] p-3 rounded-2xl text-xs font-bold">
                  {locationNotice}
                </div>
              )}

              <MapView
                center={[latitude ?? 20.5937, longitude ?? 78.9629]}
                zoom={latitude != null ? 15 : 5}
                height="220px"
                userLocation={
                  latitude != null && longitude != null
                    ? { lat: latitude, lng: longitude, address: address?.formatted }
                    : null
                }
                accuracy={accuracy}
                isDraggable={true}
                interactivePick={true}
                onLocationSelect={({ lat, lng }) => setManualLocation(lat, lng)}
                onLocationChange={({ lat, lng }) => setManualLocation(lat, lng)}
                onUseMyLocation={getCurrentLocation}
              />
            </div>

            {/* Caller + Location Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#292929] mb-1">
                  Your Name <span className="text-[#D94F59]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] focus:outline-none focus:border-[#E96F75]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#292929] mb-1">
                  Phone Number <span className="text-[#D94F59]">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={userPhone}
                  onChange={(e) => setUserPhone(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] focus:outline-none focus:border-[#E96F75]"
                />
              </div>

              <div className="sm:col-span-2 grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-[#292929] mb-1">Country</label>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="Country"
                    className="w-full px-3 py-2 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] focus:outline-none focus:border-[#E96F75]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#292929] mb-1">State</label>
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="State"
                    className="w-full px-3 py-2 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] focus:outline-none focus:border-[#E96F75]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#292929] mb-1">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    className="w-full px-3 py-2 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] focus:outline-none focus:border-[#E96F75]"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#292929] mb-1">
                  Briefly describe what happened
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Example: Kitchen fire on 2nd floor, 1 person needs medical help..."
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] focus:outline-none focus:border-[#E96F75] resize-none"
                />
              </div>
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <div className="space-y-4 animate-fade-in">
            {/* Highlighted Medical Support Checkbox (Red when selected) */}
            <label
              className={`flex items-center justify-between p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                medicalSupportRequired
                  ? 'bg-red-600 text-white border-red-700 shadow-md shadow-red-600/20'
                  : 'bg-[#FFF8F8] border-[#F4DFE1] text-[#292929] hover:border-[#E96F75]'
              }`}
            >
              <div className="flex items-center gap-3">
                <HeartPulse className={`w-5 h-5 shrink-0 ${medicalSupportRequired ? 'text-white' : 'text-[#D94F59]'}`} />
                <div>
                  <div className="text-xs font-black">Need Medical / Ambulance Support?</div>
                  <div className={`text-[11px] ${medicalSupportRequired ? 'text-red-100' : 'text-[#6b7280]'}`}>
                    {medicalSupportRequired
                      ? 'Medical support highlighted and prioritized'
                      : 'Tap if anyone is injured or needs medical care'}
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={medicalSupportRequired}
                onChange={(e) => setMedicalSupportRequired(e.target.checked)}
                className="w-4 h-4 accent-white"
              />
            </label>

            {/* Need help from another department? */}
            <div className="space-y-3">
              <label className="flex items-center justify-between p-4 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] cursor-pointer">
                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5 text-[#D94F59]" />
                  <div>
                    <div className="text-xs font-black text-[#292929]">
                      Need help from another department too?
                    </div>
                    <div className="text-[11px] text-[#6b7280]">
                      Alert multiple rescue teams together under 1 Incident ID
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={needOtherDepartment || additionalDepartments.length > 0}
                  onChange={(e) => {
                    setNeedOtherDepartment(e.target.checked);
                    if (!e.target.checked) setAdditionalDepartments([]);
                  }}
                  className="w-4 h-4 accent-[#D94F59]"
                />
              </label>

              {(needOtherDepartment || additionalDepartments.length > 0) && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {DEPARTMENTS.filter((d) => d.id !== selectedDeptId).map((dept) => {
                    const isChecked = additionalDepartments.includes(dept.id);
                    return (
                      <button
                        key={dept.id}
                        type="button"
                        onClick={() => handleToggleAdditionalDept(dept.id)}
                        className={`p-2.5 rounded-2xl border-2 text-left transition-all flex items-center gap-2 ${
                          isChecked
                            ? 'border-[#D94F59] bg-[#FCEBEC] text-[#D94F59]'
                            : 'border-[#F4DFE1] bg-white text-[#292929]'
                        }`}
                      >
                        <IconRenderer name={dept.icon} size={15} color={dept.color || '#D94F59'} />
                        <span className="text-xs font-bold truncate flex-1">{dept.shortName}</span>
                        {isChecked && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Priority Picker */}
            <div>
              <label className="block text-xs font-bold text-[#292929] mb-1.5">Urgency Level</label>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { id: 'SOS', label: 'Critical SOS' },
                  { id: 'Urgent', label: 'Urgent' },
                  { id: 'Normal', label: 'Standard' },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPriority(p.id)}
                    className={`py-2.5 px-3 rounded-2xl border-2 text-xs font-black transition-all ${
                      priority === p.id
                        ? 'border-[#D94F59] bg-[#FCEBEC] text-[#D94F59]'
                        : 'border-[#F4DFE1] bg-[#FFF8F8] text-[#6b7280]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Photo / Video & AI Scene Check */}
            <div className="rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowMediaTools(!showMediaTools)}
                className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-[#292929] hover:bg-[#FCEBEC]/50 transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Camera className="w-4 h-4 text-[#D94F59]" />
                  <span>Add Photo / Video or AI Scene Check (Optional)</span>
                </span>
                <span className="text-[#D94F59] font-extrabold">
                  {showMediaTools ? 'Hide' : media.length > 0 ? `${media.length} attached` : 'Add'}
                </span>
              </button>

              {showMediaTools && (
                <div className="p-4 bg-white border-t border-[#F4DFE1] space-y-4">
                  <MediaUpload media={media} onMediaChange={setMedia} />
                  <AIImageAnalyzer
                    descriptionHint={description}
                    onApplyResult={(imgRes) => {
                      const depts = imgRes.recommendedDepartments || [];
                      if (depts[0]) setSelectedDeptId(depts[0]);
                      if (depts.length > 1) {
                        setNeedOtherDepartment(true);
                        setAdditionalDepartments(depts.slice(1));
                      }
                      if (imgRes.possibleCategory) setEmergencyType(imgRes.possibleCategory);
                      if (imgRes.prioritySuggestion) setPriority(imgRes.prioritySuggestion);
                    }}
                  />
                </div>
              )}
            </div>

            {/* Compact Review Box */}
            <div className="bg-[#FFF8F8] rounded-2xl p-4 border border-[#F4DFE1] space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#6b7280]">Department</span>
                <span className="font-black text-[#292929]">
                  {primaryDept.name}
                  {additionalDepartments.length > 0 ? ` (+${additionalDepartments.length})` : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6b7280]">Incident Type</span>
                <span className="font-bold text-[#292929]">{emergencyType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6b7280]">Caller</span>
                <span className="font-bold text-[#292929]">
                  {userName || 'Guest'} ({userPhone || 'N/A'})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6b7280]">Location</span>
                <span className="font-bold text-[#292929] truncate max-w-[230px]">
                  {address?.formatted || [city, stateName, country].filter(Boolean).join(', ')}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div className="flex items-center justify-between pt-5 border-t border-[#F4DFE1]">
          {currentStep === 2 ? (
            <button
              type="button"
              onClick={() => setCurrentStep(1)}
              className="px-5 py-2.5 rounded-2xl border border-[#F4DFE1] hover:bg-[#FFF8F8] text-[#292929] text-xs font-bold flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onCancel}
              className="px-5 py-2.5 rounded-2xl border border-[#F4DFE1] hover:bg-[#FFF8F8] text-[#292929] text-xs font-bold"
            >
              Cancel
            </button>
          )}

          {currentStep === 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-[#E96F75] to-[#D94F59] text-white text-xs font-black flex items-center gap-1.5 shadow-sm ml-auto"
            >
              <span>Next: Extra Help & Send</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinalSubmit}
              disabled={isSubmitting}
              className="px-7 py-3 rounded-2xl bg-gradient-to-r from-[#E96F75] to-[#D94F59] text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg ml-auto disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-4 h-4" />
                  <span>{priority === 'SOS' ? 'Send Critical SOS' : 'Submit Emergency Request'}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <AIAssistantModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        onApplyRecommendation={handleApplyAIRec}
      />
    </div>
  );
};
