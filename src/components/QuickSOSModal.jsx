import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, MapPin, X, Radio, Loader2, AlertTriangle, RefreshCw, CheckCircle2 } from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { useAuth } from '../context/AuthContext';
import { locationService } from '../services/locationService';

export const QuickSOSModal = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const { createEmergency, currentUser, addToast } = useEmergency();
  const { authUser, isAuthenticated, token } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [coords, setCoords] = useState(null);
  const [locationAddr, setLocationAddr] = useState('');
  const [gpsError, setGpsError] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [medicalSupportRequired, setMedicalSupportRequired] = useState(true);

  const detectRealLocation = async () => {
    setIsLocating(true);
    setGpsError('');
    setErrorMessage('');

    try {
      const pos = await locationService.getCurrentPosition({ timeout: 8000 });
      setCoords({
        lat: pos.latitude,
        lng: pos.longitude,
        accuracy: pos.accuracy || 15,
        source: 'device-gps',
      });
      const addr = await locationService.reverseGeocode(pos.latitude, pos.longitude);
      setLocationAddr(addr?.formatted || `Lat ${pos.latitude.toFixed(5)}, Lng ${pos.longitude.toFixed(5)}`);
    } catch (e) {
      setCoords(null);
      setLocationAddr('');
      setGpsError(e.message || 'Unable to acquire device GPS.');
    } finally {
      setIsLocating(false);
    }
  };

  const handleEstimateViaNetwork = async () => {
    setIsLocating(true);
    setGpsError('');
    try {
      const est = await locationService.estimateLocationViaGoogle();
      setCoords({
        lat: est.latitude,
        lng: est.longitude,
        accuracy: est.accuracy || null,
        source: 'google-geolocation-api',
      });
      const addr = est.address || (await locationService.reverseGeocode(est.latitude, est.longitude));
      setLocationAddr(addr?.formatted || `Lat ${est.latitude.toFixed(5)}, Lng ${est.longitude.toFixed(5)}`);
    } catch (err) {
      setGpsError(err.message || 'Network location estimation failed.');
    } finally {
      setIsLocating(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      detectRealLocation();
    } else {
      setCoords(null);
      setLocationAddr('');
      setGpsError('');
      setErrorMessage('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleConfirmQuickSOS = async () => {
    if (!isAuthenticated || !token || !authUser) {
      addToast({
        title: 'Login Required',
        message: 'Please login or register before sending an SOS.',
        type: 'warning',
      });
      onClose?.();
      navigate('/login');
      return;
    }
    if (!coords?.lat || !coords?.lng) {
      setErrorMessage('Live location is required before sending SOS. Allow GPS or use Network Estimate.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    const payload = {
      isSOS: true,
      priority: 'SOS',
      primaryDepartment: 'police',
      additionalDepartments: medicalSupportRequired ? ['ambulance'] : [],
      medicalSupportRequired,
      emergencyType: 'CRIME',
      description: '🔴 1-TOUCH QUICK SOS BROADCAST: Citizen in immediate distress.',
      userId: authUser?.id || authUser?._id || undefined,
      userName: authUser?.fullName || currentUser?.name || 'Citizen Caller',
      userEmail: authUser?.email || currentUser?.email || '',
      userPhone: authUser?.phoneNumber || currentUser?.phone || '',
      latitude: coords.lat,
      longitude: coords.lng,
      locationAccuracy: coords.accuracy || 15,
      locationAddress: locationAddr,
    };

    try {
      const created = await createEmergency(payload);
      setIsSubmitting(false);
      onClose();
      const emergencyId = created.emergencyId || created._id;
      navigate(`/sos-confirmation?id=${emergencyId}`);
    } catch (err) {
      setIsSubmitting(false);
      setErrorMessage(err.message || 'Failed to submit SOS. Please try again or dial 112.');
      addToast({
        title: 'SOS Submission Failed',
        message: err.message || 'Please retry or call emergency hotline 112.',
        type: 'error',
        duration: 8000,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-[#292929]/75 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border-2 border-[#E96F75] overflow-hidden transform transition-all animate-scale-up">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#E96F75] to-[#D94F59] text-white p-6 text-center relative">
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/20 hover:bg-black/30 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center mx-auto mb-3 animate-pulse border border-white/30">
            <ShieldAlert className="w-9 h-9 text-white" />
          </div>

          <div className="text-[10px] font-black uppercase tracking-widest text-red-100 flex items-center justify-center gap-1.5">
            <Radio className="w-3.5 h-3.5 animate-ping" />
            <span>CONFIRM SOS EMERGENCY BROADCAST</span>
          </div>

          <h2 className="text-2xl font-black tracking-tight text-white mt-0.5">QUICK SOS</h2>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <p className="text-xs font-bold text-slate-700 leading-relaxed text-center">
            Confirm below to transmit your verified GPS coordinates and profile to Police & Medical dispatchers.
          </p>

          {/* Real GPS Lock Box */}
          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-xs space-y-2">
            {isLocating ? (
              <div className="flex items-center justify-center gap-2 text-blue-700 font-bold py-1">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Acquiring real-time GPS coordinates...</span>
              </div>
            ) : coords ? (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-emerald-700 font-extrabold">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    {coords.source === 'google-geolocation-api' ? 'Network Location Estimate' : 'Live GPS Locked'}
                  </span>
                  <button
                    type="button"
                    onClick={detectRealLocation}
                    className="text-blue-600 hover:underline flex items-center gap-1 text-[11px]"
                  >
                    <RefreshCw className="w-3 h-3" /> Refresh
                  </button>
                </div>
                <div className="text-[11px] text-slate-700 font-semibold">{locationAddr}</div>
                <div className="text-[10px] font-mono text-slate-500">
                  Lat {coords.lat.toFixed(5)}, Lng {coords.lng.toFixed(5)}
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-left">
                <div className="text-red-700 font-bold flex items-start gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{gpsError || 'GPS unavailable'}</span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={detectRealLocation}
                    className="flex-1 py-1.5 px-2.5 bg-blue-600 text-white rounded-lg text-[11px] font-bold"
                  >
                    Retry GPS
                  </button>
                  <button
                    type="button"
                    onClick={handleEstimateViaNetwork}
                    className="flex-1 py-1.5 px-2.5 bg-slate-900 text-white rounded-lg text-[11px] font-bold"
                  >
                    Network Estimate
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Medical Support Toggle */}
          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-blue-50/70 border border-blue-200 cursor-pointer text-xs font-bold text-slate-800">
            <input
              type="checkbox"
              checked={medicalSupportRequired}
              onChange={(e) => setMedicalSupportRequired(e.target.checked)}
              className="w-4 h-4 rounded text-blue-600"
            />
            <span>Also request Medical / Ambulance support</span>
          </label>

          {errorMessage && (
            <div className="bg-red-50 text-red-800 p-3 rounded-xl border border-red-200 text-xs flex items-center gap-2 text-left">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Actions */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="py-3 px-4 rounded-xl border border-slate-300 font-bold text-xs text-slate-700 hover:bg-slate-100 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleConfirmQuickSOS}
              disabled={isSubmitting || isLocating || !coords}
              className="py-3 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-red-600/30 flex items-center justify-center gap-1.5 transition-all active:scale-95 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Transmitting...</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-4 h-4" />
                  <span>CONFIRM SOS</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
