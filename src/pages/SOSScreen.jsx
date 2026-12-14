import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  MapPin,
  Phone,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ArrowRight,
  HeartPulse,
  UserCheck,
  X,
} from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { useAuth } from '../context/AuthContext';
import { useGeolocation } from '../hooks/useGeolocation';
import { HoldSOSButton } from '../components/HoldSOSButton';

export const SOSScreen = () => {
  const navigate = useNavigate();
  const { currentUser, createEmergency, addToast } = useEmergency();
  const { authUser, isAuthenticated, token } = useAuth();
  const {
    latitude,
    longitude,
    accuracy,
    address,
    source,
    loading: gpsLoading,
    error: gpsError,
    getCurrentLocation,
    estimateLocationFallback,
  } = useGeolocation(true);

  const [medicalSupportRequired, setMedicalSupportRequired] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [sentAlert, setSentAlert] = useState(null);

  const contacts = Array.isArray(currentUser?.emergencyContacts) ? currentUser.emergencyContacts : [];
  const primaryContact =
    contacts.find((c) => c.isPrimary) ||
    contacts[0] ||
    (currentUser?.emergencyContact
      ? { name: 'Primary ICE Contact', phone: currentUser.emergencyContact }
      : null);

  // Prevent accidental re-opening once alert is sent unless user explicitly resets
  useEffect(() => {
    setSubmitError('');
  }, [latitude, longitude]);

  const handleOpenConfirm = () => {
    if (isSubmitting || sentAlert) return;
    if (!isAuthenticated || !token || !authUser) {
      addToast({
        title: 'Login Required',
        message: 'Please login or register before sending an SOS.',
        type: 'warning',
      });
      navigate('/login');
      return;
    }
    if (latitude == null || longitude == null) {
      setSubmitError('Actual GPS location is required before triggering SOS. Allow GPS or use Network Estimate below.');
      return;
    }
    setSubmitError('');
    setConfirmOpen(true);
  };

  const handleDispatchSOS = async () => {
    if (isSubmitting || sentAlert) return;
    if (!isAuthenticated || !token || !authUser) {
      addToast({
        title: 'Login Required',
        message: 'Please login or register before sending an SOS.',
        type: 'warning',
      });
      navigate('/login');
      return;
    }
    setIsSubmitting(true);
    setSubmitError('');

    try {
      // Refresh/verify live position right at dispatch if available, else use current verified coordinates
      const payload = {
        isSOS: true,
        priority: 'SOS',
        primaryDepartment: 'police',
        additionalDepartments: medicalSupportRequired ? ['ambulance'] : [],
        medicalSupportRequired,
        emergencyType: 'CRIME',
        description: 'CRITICAL SOS DISPATCHED FROM RESCUE AI SOS SCREEN.',
        userId: authUser?.id || authUser?._id || undefined,
        userName: authUser?.fullName || currentUser?.name || 'Citizen Caller',
        userEmail: authUser?.email || currentUser?.email || '',
        userPhone: authUser?.phoneNumber || currentUser?.phone || '',
        country: currentUser?.country || 'India',
        state: currentUser?.state || '',
        city: currentUser?.city || '',
        area: address?.area || currentUser?.area || '',
        latitude,
        longitude,
        locationAccuracy: accuracy || 15,
        locationAddress:
          address?.formatted || `Lat ${Number(latitude).toFixed(5)}, Lng ${Number(longitude).toFixed(5)}`,
      };

      const created = await createEmergency(payload);
      setSentAlert(created);
      setConfirmOpen(false);
    } catch (err) {
      setSubmitError(err.message || 'Failed to send SOS alert. Please retry or dial 112.');
      addToast({
        title: 'SOS Dispatch Error',
        message: err.message || 'Could not reach backend server.',
        type: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8F8] py-6 px-4 sm:px-6">
      <div className="max-w-xl mx-auto space-y-5 animate-fade-in">
        {/* Top Emergency Warning Banner */}
        <div className="rounded-3xl bg-[#FCEBEC] border border-[#E96F75]/40 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#D94F59] shrink-0 mt-0.5" />
          <div>
            <h1 className="text-sm font-black text-[#D94F59]">Emergency SOS Dispatch</h1>
            <p className="text-xs text-[#292929]/80 mt-0.5 leading-relaxed">
              Use only in genuine emergencies. Activating SOS asks for confirmation, captures your actual GPS coordinates, and alerts responders immediately.
            </p>
          </div>
        </div>

        {/* Central Circular SOS Button OR Alert Sent Confirmation */}
        {sentAlert ? (
          <div className="ios-card p-8 text-center space-y-5 border-2 border-[#D94F59]/30 animate-scale-up">
            <div className="w-20 h-20 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border-4 border-emerald-100">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-[#FCEBEC] text-[#D94F59] text-[11px] font-black uppercase tracking-wider">
                Alert Sent • {sentAlert.status}
              </span>
              <h2 className="text-2xl font-black text-[#292929] mt-2">
                Help Is Being Dispatched
              </h2>
              <p className="text-xs text-[#929292] mt-1">
                Incident ID: <strong className="text-[#292929] font-mono">{sentAlert.emergencyId}</strong>
              </p>
            </div>

            <div className="bg-[#FFF8F8] rounded-2xl p-4 text-left text-xs space-y-1.5 border border-[#F4DFE1]">
              <div>
                <span className="text-[#929292] font-semibold">Location Sent: </span>
                <span className="font-bold text-[#292929]">{sentAlert.location?.address}</span>
              </div>
              <div>
                <span className="text-[#929292] font-semibold">Medical Support: </span>
                <span className="font-bold text-[#D94F59]">
                  {sentAlert.medicalSupportRequired ? 'Requested (Ambulance alerted)' : 'Standard'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => navigate(`/sos-status?id=${sentAlert.emergencyId}`)}
                className="py-3 px-4 rounded-2xl bg-gradient-to-r from-[#E96F75] to-[#D94F59] text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md"
              >
                <span>View Your SOS Status</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/nearby-services')}
                className="py-3 px-4 rounded-2xl bg-white border border-[#F4DFE1] text-[#292929] font-bold text-xs"
              >
                Find Nearby Hospitals
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSentAlert(null)}
              className="text-xs font-bold text-[#929292] hover:text-[#292929] underline"
            >
              Reset SOS Screen
            </button>
          </div>
        ) : (
          <div className="ios-card px-6 py-8 text-center space-y-6">
            <HoldSOSButton
              selectedDepartment="police"
              medicalSupportRequired={medicalSupportRequired}
              onDispatched={(created) => setSentAlert(created)}
            />

            {/* Medical Support Switch */}
            <label
              className={`flex items-center justify-between p-3.5 rounded-2xl border-2 cursor-pointer transition-all text-left ${
                medicalSupportRequired
                  ? 'bg-[#FCEBEC] border-[#D94F59] text-[#D94F59]'
                  : 'bg-[#FFF8F8] border-[#F4DFE1] text-[#292929]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <HeartPulse className="w-5 h-5 shrink-0" />
                <div>
                  <div className="text-xs font-black">Include Medical / Ambulance Support</div>
                  <div className="text-[11px] opacity-80">Co-alerts nearest medical responders</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={medicalSupportRequired}
                onChange={(e) => setMedicalSupportRequired(e.target.checked)}
                className="w-4 h-4 accent-[#D94F59]"
              />
            </label>

            {submitError && (
              <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold text-left">
                {submitError}
              </div>
            )}
          </div>
        )}

        {/* GPS Location Status Card */}
        <div className="ios-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#929292]">
              <MapPin className="w-4 h-4 text-[#D94F59]" />
              <span>GPS Location Status</span>
            </div>
            <button
              type="button"
              onClick={getCurrentLocation}
              disabled={gpsLoading}
              className="text-xs font-bold text-[#D94F59] hover:underline flex items-center gap-1"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${gpsLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {gpsLoading ? (
            <div className="flex items-center gap-2 text-xs font-bold text-[#929292]">
              <Loader2 className="w-4 h-4 animate-spin text-[#E96F75]" />
              <span>Acquiring real device GPS lock...</span>
            </div>
          ) : latitude != null && longitude != null ? (
            <div className="space-y-1.5">
              <div className="text-sm font-bold text-[#292929]">
                {address?.formatted || 'GPS Coordinates Fixed'}
              </div>
              <div className="text-xs font-mono text-[#929292] flex flex-wrap items-center gap-2">
                <span>
                  Lat {latitude.toFixed(5)}, Lng {longitude.toFixed(5)}
                  {accuracy ? ` (±${accuracy}m)` : ''} •{' '}
                  {source === 'google-geolocation-api'
                    ? 'Network Estimate'
                    : source === 'manual' || source === 'search'
                    ? 'Verified Pin'
                    : 'Device GPS'}
                </span>
                {accuracy > 100 && source === 'device-gps' && (
                  <Link to="/nearby-services" className="font-sans text-[11px] font-bold text-amber-700 underline">
                    Approximate Wi-Fi/IP — Adjust Pin on Map
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#D94F59]">
                {gpsError || 'GPS unavailable. Allow location permission or estimate via network.'}
              </p>
              <button
                type="button"
                onClick={estimateLocationFallback}
                className="px-3.5 py-2 rounded-xl bg-[#FCEBEC] text-[#D94F59] text-xs font-extrabold"
              >
                Estimate Location via Network
              </button>
            </div>
          )}
        </div>

        {/* Emergency Contact Information Card */}
        <div className="ios-card p-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#FCEBEC] text-[#D94F59] flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#929292]">
                Primary Emergency Contact
              </div>
              {primaryContact ? (
                <>
                  <div className="text-sm font-black text-[#292929]">{primaryContact.name}</div>
                  <div className="text-xs font-semibold text-[#929292]">{primaryContact.phone}</div>
                </>
              ) : (
                <div className="text-xs font-semibold text-[#929292]">No primary contact set</div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {primaryContact?.phone && (
              <a
                href={`tel:${primaryContact.phone}`}
                className="p-2.5 rounded-2xl bg-[#FCEBEC] text-[#D94F59] hover:bg-[#F7DADF]"
                title="Call Emergency Contact"
              >
                <Phone className="w-4 h-4" />
              </a>
            )}
            <Link
              to="/contacts"
              className="px-3 py-2 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1] text-xs font-bold text-[#292929]"
            >
              Manage
            </Link>
          </div>
        </div>
      </div>

      {/* Confirmation Modal Before Sending SOS */}
      {confirmOpen && (
        <div className="fixed inset-0 z-[99999] bg-[#292929]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-[#F4DFE1] space-y-4 animate-scale-up">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-[#D94F59]">
                Confirm SOS Activation
              </span>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={isSubmitting}
                className="p-1.5 rounded-full bg-[#FFF8F8] text-[#929292]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <h3 className="text-xl font-black text-[#292929]">
              Send Emergency SOS Alert?
            </h3>
            <p className="text-xs text-[#929292] leading-relaxed">
              Your name (<strong className="text-[#292929]">{currentUser?.name}</strong>), phone, and verified GPS coordinates (
              <span className="font-mono">
                {latitude?.toFixed(4)}, {longitude?.toFixed(4)}
              </span>
              ) will be transmitted to emergency dispatchers.
            </p>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={isSubmitting}
                className="py-3 rounded-2xl border border-[#F4DFE1] text-xs font-bold text-[#292929]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDispatchSOS}
                disabled={isSubmitting}
                className="py-3 rounded-2xl bg-gradient-to-r from-[#E96F75] to-[#D94F59] text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-md disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <span>Confirm SOS</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
