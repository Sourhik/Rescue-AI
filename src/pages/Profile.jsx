import React, { useState, useEffect, useRef } from 'react';
import {
  User,
  Heart,
  Save,
  Check,
  MapPin,
  Navigation,
  Loader2,
  Edit3,
  Camera,
  Phone,
  AlertCircle,
  FileText,
  Droplets,
  X,
} from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { useGeolocation } from '../hooks/useGeolocation';
import { emergencyServicesApi } from '../services/api/emergencyServicesApi';
import { emergencyService } from '../services/emergencyService';

export const Profile = () => {
  const { currentUser, setCurrentUser, addToast } = useEmergency();
  const [formData, setFormData] = useState({ ...currentUser });
  const [isEditing, setIsEditing] = useState(false);
  const [savingDb, setSavingDb] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const photoInputRef = useRef(null);

  const {
    latitude,
    longitude,
    address,
    loading: gpsLoading,
    error: gpsError,
    getCurrentLocation,
  } = useGeolocation(false);

  // Retrieve latest profile from backend on mount if available
  useEffect(() => {
    const phone = currentUser?.phone;
    if (!phone) return;
    let active = true;
    setLoadingProfile(true);

    emergencyServicesApi
      .getUserProfile(phone)
      .then((res) => {
        if (!active || !res?.data) return;
        const u = res.data;
        const merged = {
          ...currentUser,
          name: u.fullName || currentUser.name,
          phone: u.phoneNumber || currentUser.phone,
          email: u.email ?? currentUser.email,
          country: u.country || currentUser.country || 'India',
          state: u.state ?? currentUser.state,
          city: u.city ?? currentUser.city,
          area: u.areaLocality ?? currentUser.area,
          bloodGroup: u.bloodGroup || currentUser.bloodGroup || 'O+',
          allergies: u.allergies ?? currentUser.allergies ?? '',
          medicalConditions: u.medicalConditions ?? currentUser.medicalConditions ?? '',
          medicalNotes: u.medicalNotes ?? currentUser.medicalNotes ?? '',
          avatarUrl: u.avatarUrl ?? currentUser.avatarUrl ?? '',
          emergencyContact: u.emergencyContact || currentUser.emergencyContact,
          emergencyContacts:
            Array.isArray(u.emergencyContacts) && u.emergencyContacts.length > 0
              ? u.emergencyContacts
              : currentUser.emergencyContacts,
          gpsLatitude: u.gpsLatitude ?? currentUser.gpsLatitude,
          gpsLongitude: u.gpsLongitude ?? currentUser.gpsLongitude,
        };
        setFormData(merged);
        setCurrentUser(merged);
      })
      .catch(() => {
        // Offline/local mode fallback handled silently
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setFormData((prev) => ({ ...prev, avatarUrl: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const handleDetectLocation = async () => {
    const pos = await getCurrentLocation();
    if (pos) {
      setFormData((prev) => ({
        ...prev,
        gpsLatitude: pos.latitude,
        gpsLongitude: pos.longitude,
        country: pos.address?.country || prev.country || 'India',
        state: pos.address?.state || prev.state || '',
        city: pos.address?.city || prev.city || '',
        area: pos.address?.area || prev.area || '',
        address: pos.address?.formatted || prev.address || '',
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSavingDb(true);

    const updatedUser = {
      ...formData,
      gpsLatitude: latitude ?? formData.gpsLatitude ?? null,
      gpsLongitude: longitude ?? formData.gpsLongitude ?? null,
    };

    setCurrentUser(updatedUser);
    emergencyService.saveCurrentUser(updatedUser);

    try {
      await emergencyServicesApi.saveUserSession({
        fullName: updatedUser.name,
        phoneNumber: updatedUser.phone,
        email: updatedUser.email || '',
        country: updatedUser.country || 'India',
        state: updatedUser.state || '',
        city: updatedUser.city || '',
        areaLocality: updatedUser.area || updatedUser.address || '',
        gpsLatitude: updatedUser.gpsLatitude,
        gpsLongitude: updatedUser.gpsLongitude,
        bloodGroup: updatedUser.bloodGroup,
        allergies: updatedUser.allergies || '',
        medicalConditions: updatedUser.medicalConditions || '',
        medicalNotes: updatedUser.medicalNotes || '',
        avatarUrl: updatedUser.avatarUrl || '',
        emergencyContact: updatedUser.emergencyContact || '',
        emergencyContacts: updatedUser.emergencyContacts || [],
      });

      addToast({
        title: 'Medical Profile Saved',
        message: 'Synced with Rescue AI backend & MongoDB.',
        type: 'success',
      });
    } catch {
      addToast({
        title: 'Medical Profile Saved Locally',
        message: 'Changes stored on device. Backend offline.',
        type: 'info',
      });
    } finally {
      setSavingDb(false);
      setIsEditing(false);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 3000);
    }
  };

  const initials = (formData.name || 'RC')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="profile-page min-h-screen bg-[#FFF8F8] py-6 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-5 animate-fade-in">
        {/* Top Medical ID Profile Header Card */}
        <div className="ios-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              {formData.avatarUrl ? (
                <img
                  src={formData.avatarUrl}
                  alt={formData.name}
                  className="w-20 h-20 rounded-full object-cover border-4 border-[#FCEBEC] shadow-sm"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#E96F75] to-[#D94F59] text-white font-black text-2xl flex items-center justify-center border-4 border-[#FCEBEC] shadow-sm">
                  {initials}
                </div>
              )}

              {isEditing && (
                <>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-white border border-[#F4DFE1] text-[#D94F59] flex items-center justify-center shadow-md hover:scale-105 transition-transform"
                    title="Upload Profile Photo"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FCEBEC] text-[#D94F59]">
                  Medical ID
                </span>
                {loadingProfile && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E96F75]" />}
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-[#292929] mt-1">
                {formData.name || 'Citizen Profile'}
              </h1>
              <div className="text-xs font-semibold text-[#929292] flex items-center gap-1.5 mt-0.5">
                <Phone className="w-3.5 h-3.5 text-[#E96F75]" />
                <span>{formData.phone || 'Phone not set'}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsEditing(!isEditing)}
            className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all self-start sm:self-auto ${
              isEditing
                ? 'bg-[#FFF8F8] border border-[#F4DFE1] text-[#292929]'
                : 'bg-[#FCEBEC] hover:bg-[#F7DADF] text-[#D94F59]'
            }`}
          >
            {isEditing ? (
              <>
                <X className="w-4 h-4" />
                <span>Cancel Edit</span>
              </>
            ) : (
              <>
                <Edit3 className="w-4 h-4" />
                <span>Edit Profile</span>
              </>
            )}
          </button>
        </div>

        {savedBanner && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-bold text-emerald-700 flex items-center gap-2">
            <Check className="w-4 h-4" />
            <span>Medical profile updated successfully.</span>
          </div>
        )}

        {/* View Mode vs Edit Mode */}
        {!isEditing ? (
          <div className="space-y-4">
            {/* Highlighted Blood Group + Allergies + Conditions */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="ios-card p-4 flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#FCEBEC] text-[#D94F59] flex items-center justify-center shrink-0">
                  <Droplets className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-[#929292]">Blood Group</div>
                  <div className="text-lg font-black text-[#D94F59]">
                    {formData.bloodGroup || 'O+'}
                  </div>
                </div>
              </div>

              <div className="ios-card p-4 sm:col-span-2 flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#FCEBEC] text-[#E96F75] flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[#929292]">Allergies</div>
                  <div className="text-sm font-bold text-[#292929] truncate">
                    {formData.allergies || 'None reported'}
                  </div>
                </div>
              </div>
            </div>

            <div className="ios-card p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#FCEBEC] text-[#D94F59] flex items-center justify-center shrink-0">
                  <Heart className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#929292]">
                    Medical Conditions
                  </div>
                  <p className="text-sm font-bold text-[#292929] mt-0.5">
                    {formData.medicalConditions || 'None reported'}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#F4DFE1] flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#FCEBEC] text-[#E96F75] flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#929292]">
                    Emergency Medical Notes
                  </div>
                  <p className="text-sm font-medium text-[#292929] mt-0.5 leading-relaxed">
                    {formData.medicalNotes || 'No additional emergency medical notes.'}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#F4DFE1] flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#FCEBEC] text-[#D94F59] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#929292]">
                    Address & Saved GPS
                  </div>
                  <p className="text-sm font-bold text-[#292929] mt-0.5">
                    {formData.address || [formData.area, formData.city, formData.state, formData.country].filter(Boolean).join(', ') || 'Not specified'}
                  </p>
                  {formData.gpsLatitude != null && formData.gpsLongitude != null && (
                    <p className="text-[11px] font-mono text-[#929292] mt-0.5">
                      GPS: {Number(formData.gpsLatitude).toFixed(5)}, {Number(formData.gpsLongitude).toFixed(5)}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="ios-card p-6 space-y-5">
            <h2 className="text-sm font-black uppercase tracking-wider text-[#929292] flex items-center gap-2">
              <User className="w-4 h-4 text-[#D94F59]" /> Personal & Medical Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#292929] mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={formData.name || ''}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] focus:outline-none focus:border-[#E96F75]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#292929] mb-1.5">Phone Number</label>
                <input
                  type="tel"
                  required
                  value={formData.phone || ''}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] focus:outline-none focus:border-[#E96F75]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#292929] mb-1.5">Blood Group</label>
                <select
                  value={formData.bloodGroup || 'O+'}
                  onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-bold text-[#292929] focus:outline-none focus:border-[#E96F75]"
                >
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#292929] mb-1.5">Allergies</label>
                <input
                  type="text"
                  value={formData.allergies || ''}
                  onChange={(e) => setFormData({ ...formData, allergies: e.target.value })}
                  placeholder="e.g. Penicillin, Peanuts, None"
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] focus:outline-none focus:border-[#E96F75]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#292929] mb-1.5">Medical Conditions</label>
                <input
                  type="text"
                  value={formData.medicalConditions || ''}
                  onChange={(e) => setFormData({ ...formData, medicalConditions: e.target.value })}
                  placeholder="e.g. Asthma, Diabetes, Hypertension, None"
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] focus:outline-none focus:border-[#E96F75]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#292929] mb-1.5">
                  Emergency Medical Notes
                </label>
                <textarea
                  rows={3}
                  value={formData.medicalNotes || ''}
                  onChange={(e) => setFormData({ ...formData, medicalNotes: e.target.value })}
                  placeholder="Important medications, donor status, or instructions for paramedics..."
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] focus:outline-none focus:border-[#E96F75] resize-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#292929] mb-1.5">Address</label>
                <input
                  type="text"
                  value={formData.address || ''}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] focus:outline-none focus:border-[#E96F75]"
                />
              </div>
            </div>

            {/* GPS Detection Row */}
            <div className="p-4 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-extrabold text-[#292929]">Current GPS Location</div>
                <div className="text-[11px] font-mono text-[#929292] mt-0.5">
                  {formData.gpsLatitude != null && formData.gpsLongitude != null
                    ? `${Number(formData.gpsLatitude).toFixed(5)}, ${Number(formData.gpsLongitude).toFixed(5)}`
                    : gpsError || 'Not captured yet'}
                </div>
                {address?.formatted && (
                  <div className="text-[11px] text-[#292929] mt-0.5">{address.formatted}</div>
                )}
              </div>

              <button
                type="button"
                onClick={handleDetectLocation}
                disabled={gpsLoading}
                className="px-4 py-2 rounded-2xl bg-[#FCEBEC] hover:bg-[#F7DADF] text-[#D94F59] text-xs font-extrabold flex items-center gap-1.5 shrink-0"
              >
                {gpsLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Navigation className="w-3.5 h-3.5" />
                )}
                <span>{gpsLoading ? 'Detecting...' : 'Detect My GPS'}</span>
              </button>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-5 py-2.5 rounded-2xl border border-[#F4DFE1] text-xs font-bold text-[#292929]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingDb}
                className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-[#E96F75] to-[#D94F59] text-white text-xs font-black flex items-center gap-1.5 shadow-md disabled:opacity-60"
              >
                {savingDb ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Save Profile</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
