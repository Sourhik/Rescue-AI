import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PhoneCall, X, Loader2, ShieldAlert, AlertTriangle } from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { useAuth } from '../context/AuthContext';
import { useGeolocation } from '../hooks/useGeolocation';

const HOLD_DURATION_MS = 2000;
const COUNTDOWN_SECONDS = 5;

export const HoldSOSButton = ({
  selectedDepartment = 'police',
  medicalSupportRequired = true,
  onDispatched = null,
}) => {
  const navigate = useNavigate();
  const { currentUser, createEmergency, addToast } = useEmergency();
  const { authUser, isAuthenticated, token } = useAuth();
  const { latitude, longitude, accuracy, address, getCurrentLocation } = useGeolocation(true);

  const [phase, setPhase] = useState('idle'); // 'idle' | 'holding' | 'countdown' | 'sending'
  const [holdProgress, setHoldProgress] = useState(0); // 0 to 100
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
  const [holdHint, setHoldHint] = useState('Press & Hold 2s for Emergency SOS');
  const [errorMsg, setErrorMsg] = useState('');

  const holdIntervalRef = useRef(null);
  const holdStartRef = useRef(null);
  const countdownTimerRef = useRef(null);

  const clearHoldTimer = () => {
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  };

  const clearCountdownTimer = () => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearHoldTimer();
      clearCountdownTimer();
    };
  }, []);

  const triggerDispatch = async () => {
    clearCountdownTimer();
    if (!isAuthenticated || !token || !authUser) {
      setPhase('idle');
      addToast({
        title: 'Login Required',
        message: 'Please login or register before sending an SOS.',
        type: 'warning',
      });
      navigate('/login');
      return;
    }
    setPhase('sending');
    setErrorMsg('');

    try {
      let lat = latitude;
      let lng = longitude;
      let acc = accuracy;
      let addrText = address?.formatted || '';

      if (lat == null || lng == null) {
        const pos = await getCurrentLocation();
        if (pos) {
          lat = pos.latitude;
          lng = pos.longitude;
          acc = pos.accuracy;
          addrText = pos.address?.formatted || '';
        }
      }

      if (lat == null || lng == null) {
        setPhase('idle');
        setErrorMsg(
          'GPS coordinates are unavailable. Please allow location permission or set your area on the Map before sending SOS.'
        );
        return;
      }

      const payload = {
        isSOS: true,
        priority: 'SOS',
        primaryDepartment: selectedDepartment,
        additionalDepartments: medicalSupportRequired && selectedDepartment !== 'ambulance' ? ['ambulance'] : [],
        medicalSupportRequired,
        emergencyType: 'SOS Distress Signal',
        description:
          '[SIMULATED DEMO SOS] 2-second press-and-hold SOS activated with 5-second cancellation countdown.',
        userId: authUser?.id || authUser?._id || undefined,
        userName: authUser?.fullName || currentUser?.name || 'Citizen Caller',
        userEmail: authUser?.email || currentUser?.email || '',
        userPhone: authUser?.phoneNumber || currentUser?.phone || '',
        country: authUser?.country || currentUser?.country || 'India',
        state: authUser?.state || currentUser?.state || '',
        city: authUser?.city || currentUser?.city || '',
        area: address?.area || authUser?.areaLocality || currentUser?.area || '',
        latitude: lat,
        longitude: lng,
        locationAccuracy: acc || 15,
        locationAddress: addrText || `Lat ${Number(lat).toFixed(5)}, Lng ${Number(lng).toFixed(5)}`,
      };

      const created = await createEmergency(payload);
      setPhase('idle');
      setHoldProgress(0);
      if (onDispatched) {
        onDispatched(created);
      } else {
        navigate(`/sos-confirmation?id=${created.emergencyId || created._id}`);
      }
    } catch (err) {
      setPhase('idle');
      setErrorMsg(err.message || 'Failed to transmit SOS alert.');
      addToast({ title: 'SOS Error', message: err.message, type: 'error' });
    }
  };

  const startHold = () => {
    if (phase !== 'idle') return;
    if (!isAuthenticated || !token || !authUser) {
      setErrorMsg('Please login or register first to send an SOS.');
      addToast({
        title: 'Login Required',
        message: 'Please login or register before activating SOS.',
        type: 'warning',
      });
      navigate('/login');
      return;
    }
    setErrorMsg('');
    setPhase('holding');
    setHoldHint('Keep holding...');
    holdStartRef.current = Date.now();

    clearHoldTimer();
    holdIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - holdStartRef.current;
      const pct = Math.min(100, (elapsed / HOLD_DURATION_MS) * 100);
      setHoldProgress(pct);

      if (elapsed >= HOLD_DURATION_MS) {
        clearHoldTimer();
        setHoldProgress(100);
        startCountdown();
      }
    }, 30);
  };

  const cancelHoldEarly = () => {
    if (phase !== 'holding') return;
    clearHoldTimer();
    setPhase('idle');
    setHoldProgress(0);
    setHoldHint('Hold for full 2 seconds to activate SOS');
  };

  const startCountdown = () => {
    setPhase('countdown');
    setCountdown(COUNTDOWN_SECONDS);
    clearCountdownTimer();

    let remaining = COUNTDOWN_SECONDS;
    countdownTimerRef.current = setInterval(() => {
      remaining -= 1;
      setCountdown(remaining);
      if (remaining <= 0) {
        clearCountdownTimer();
        triggerDispatch();
      }
    }, 1000);
  };

  const cancelCountdown = () => {
    clearCountdownTimer();
    setPhase('idle');
    setHoldProgress(0);
    setCountdown(COUNTDOWN_SECONDS);
    setHoldHint('SOS Cancelled — Press & Hold 2s anytime');
    addToast({ title: 'SOS Cancelled', message: 'Emergency broadcast aborted before dispatch.', type: 'info' });
  };

  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (holdProgress / 100) * circumference;

  return (
    <div className="flex flex-col items-center space-y-4">
      {phase === 'countdown' ? (
        <div className="w-full max-w-sm rounded-3xl bg-red-600 text-white p-6 text-center shadow-2xl border-4 border-red-200 animate-scale-up space-y-4">
          <div className="text-[11px] font-black uppercase tracking-widest text-red-100">
            Sending Simulated SOS In...
          </div>
          <div className="text-6xl font-black font-mono">{countdown}s</div>
          <p className="text-xs text-red-100">
            Capturing GPS & notifying Demo Department Portal. Tap below to cancel.
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={cancelCountdown}
              className="py-3 px-4 rounded-2xl bg-white text-red-700 font-black text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95"
            >
              <X className="w-4 h-4" />
              <span>CANCEL SOS</span>
            </button>
            <button
              type="button"
              onClick={triggerDispatch}
              className="py-3 px-4 rounded-2xl bg-red-900 hover:bg-red-950 text-white font-black text-xs shadow-md active:scale-95"
            >
              Send Immediately
            </button>
          </div>
        </div>
      ) : phase === 'sending' ? (
        <div className="w-48 h-48 rounded-full bg-gradient-to-b from-[#E96F75] to-[#D94F59] text-white flex flex-col items-center justify-center border-8 border-[#FCEBEC] shadow-xl">
          <Loader2 className="w-10 h-10 animate-spin mb-2" />
          <span className="text-xs font-black uppercase tracking-wider">Transmitting SOS...</span>
        </div>
      ) : (
        <div className="relative flex items-center justify-center select-none">
          <span className="absolute w-56 h-56 sm:w-64 sm:h-64 rounded-full bg-[#E96F75]/20 coral-pulse-ring pointer-events-none" />
          <span className="absolute w-52 h-52 sm:w-60 sm:h-60 rounded-full bg-[#FCEBEC] coral-pulse-ring-delay pointer-events-none" />

          {/* 2-second circular progress ring */}
          <svg
            className="absolute w-52 h-52 -rotate-90 pointer-events-none z-20"
            viewBox="0 0 200 200"
          >
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.25)"
              strokeWidth="8"
            />
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              style={{ transition: 'stroke-dashoffset 30ms linear' }}
            />
          </svg>

          <button
            type="button"
            onMouseDown={startHold}
            onMouseUp={cancelHoldEarly}
            onMouseLeave={cancelHoldEarly}
            onTouchStart={startHold}
            onTouchEnd={cancelHoldEarly}
            onTouchCancel={cancelHoldEarly}
            onKeyDown={(e) => {
              if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) startHold();
            }}
            onKeyUp={(e) => {
              if (e.key === ' ' || e.key === 'Enter') cancelHoldEarly();
            }}
            aria-label="Press and hold for 2 seconds to activate SOS"
            className={`sos-btn-pulse relative z-10 w-44 h-44 sm:w-48 sm:h-48 rounded-full bg-gradient-to-b from-[#E96F75] to-[#D94F59] text-white flex flex-col items-center justify-center border-8 border-[#FCEBEC] cursor-pointer transition-transform ${
              phase === 'holding' ? 'scale-95' : 'hover:scale-[1.02]'
            }`}
          >
            {phase === 'holding' ? (
              <ShieldAlert className="w-11 h-11 mb-1.5 animate-bounce" />
            ) : (
              <PhoneCall className="w-11 h-11 mb-1.5 stroke-[2.2]" />
            )}
            <span className="text-2xl font-black tracking-wider">SOS</span>
            <span className="text-[11px] font-bold text-white/95 mt-0.5 px-4 text-center leading-tight">
              {phase === 'holding' ? `${Math.round(holdProgress)}% Hold...` : 'Hold 2s for Help'}
            </span>
          </button>
        </div>
      )}

      <p className="text-xs font-bold text-[#929292] text-center">{holdHint}</p>

      <div className="max-w-md rounded-2xl bg-[#FCEBEC]/70 border border-[#F4DFE1] px-3.5 py-2 text-[11px] text-[#292929] text-center font-semibold">
        Demo Simulation Notice: Alerts notify the configured ResQue AI Demo Department Portal and do not contact official 100/101/108/112 government lines.
      </div>

      {errorMsg && (
        <div className="max-w-md rounded-2xl bg-red-50 border border-red-200 p-3 text-xs font-bold text-red-700 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
};
