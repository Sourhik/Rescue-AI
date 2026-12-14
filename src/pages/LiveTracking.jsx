import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  ShieldAlert,
  CheckCircle2,
  Clock,
  XCircle,
  Truck,
  Phone,
  PlusCircle,
  Building2,
  MapPin,
  FileText,
  RefreshCw,
  User,
  CalendarClock,
  Trash2,
  RotateCcw,
  Star,
} from 'lucide-react';
import { useEmergency } from '../context/EmergencyContext';
import { useAuth } from '../context/AuthContext';
import { getDepartmentById, DEPARTMENTS } from '../data/departments';
import { StatusBadge } from '../components/StatusBadge';
import { filterEmergenciesForUser } from '../utils/userEmergencyScope';

const CLEANABLE_STATUSES = new Set(['RESOLVED', 'CLOSED', 'REJECTED', 'CANCELLED']);

const getClearedStorageKey = (authUser) => {
  const uid = authUser?.id || authUser?._id || authUser?.email || 'guest';
  return `rescue_ai_cleared_sos_v1_${uid}`;
};

const readClearedIds = (storageKey) => {
  try {
    const raw = localStorage.getItem(storageKey);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
};

const ACCEPTED_STATUSES = new Set([
  'ACCEPTED',
  'ACKNOWLEDGED',
  'TEAM_ASSIGNED',
  'ASSIGNED',
  'DISPATCHED',
  'ON_THE_WAY',
  'RESPONDING',
  'ARRIVED',
  'RESOLVED',
  'CLOSED',
]);

const RELEASED_STATUSES = new Set([
  'DISPATCHED',
  'ON_THE_WAY',
  'RESPONDING',
  'ARRIVED',
  'RESOLVED',
  'CLOSED',
]);

export const LiveTracking = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    emergencies,
    activeEmergencyId,
    setActiveEmergencyId,
    requestAdditionalDepartment,
    confirmArrival,
    submitRating,
    syncNow,
    addToast,
  } = useEmergency();
  const { authUser, role } = useAuth();

  const clearedKey = getClearedStorageKey(authUser);
  const [clearedIds, setClearedIds] = useState(() => readClearedIds(clearedKey));

  useEffect(() => {
    setClearedIds(readClearedIds(clearedKey));
  }, [clearedKey]);

  const persistClearedIds = (nextIds) => {
    const unique = Array.from(new Set(nextIds));
    setClearedIds(unique);
    try {
      localStorage.setItem(clearedKey, JSON.stringify(unique));
    } catch { }
  };

  const requestedId = searchParams.get('id');
  const isStaffInspectingById = Boolean(requestedId) && (role === 'admin' || role === 'operator');

  // Strictly show only emergencies belonging to the signed-in user (admins/operators can inspect via ?id=...)
  const userScopedEmergencies = React.useMemo(
    () =>
      filterEmergenciesForUser(emergencies, authUser, role, {
        strictOwn: !isStaffInspectingById,
      }),
    [emergencies, authUser, role, isStaffInspectingById]
  );

  const visibleEmergencies = React.useMemo(
    () => userScopedEmergencies.filter((e) => !clearedIds.includes(e.emergencyId)),
    [userScopedEmergencies, clearedIds]
  );

  const cleanableEmergencies = React.useMemo(
    () =>
      visibleEmergencies.filter((e) =>
        CLEANABLE_STATUSES.has(String(e.status || '').toUpperCase())
      ),
    [visibleEmergencies]
  );

  const currentId = requestedId || activeEmergencyId || visibleEmergencies[0]?.emergencyId;
  const emergency =
    (requestedId &&
      !clearedIds.includes(requestedId) &&
      userScopedEmergencies.find((e) => e.emergencyId === requestedId)) ||
    visibleEmergencies.find((e) => e.emergencyId === currentId) ||
    visibleEmergencies[0] ||
    null;

  const [addDeptModalOpen, setAddDeptModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [confirmingArrival, setConfirmingArrival] = useState(false);
  const [teamRating, setTeamRating] = useState(0);
  const [websiteRating, setWebsiteRating] = useState(0);
  const [ratingComment, setRatingComment] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);

  const handleCleanAllCompleted = () => {
    const ids = cleanableEmergencies.map((e) => e.emergencyId);
    if (ids.length === 0) return;
    persistClearedIds([...clearedIds, ...ids]);
    if (requestedId && ids.includes(requestedId)) {
      setSearchParams({});
    }
    const remaining = visibleEmergencies.filter((e) => !ids.includes(e.emergencyId));
    setActiveEmergencyId(remaining[0]?.emergencyId || null);
    addToast?.({
      title: 'SOS Feed Cleaned',
      message: `Cleared ${ids.length} solved/rejected item(s) from your feed.`,
      type: 'success',
    });
  };

  const handleRestoreFeed = () => {
    persistClearedIds([]);
    addToast?.({
      title: 'Feed Restored',
      message: 'Previously cleaned SOS alerts are visible again.',
      type: 'info',
    });
  };

  useEffect(() => {
    syncNow?.();
  }, []);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      await syncNow?.();
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (emergency?.emergencyId) {
      setActiveEmergencyId(emergency.emergencyId);
    }
    setTeamRating(0);
    setWebsiteRating(0);
    setRatingComment('');
  }, [emergency?.emergencyId, setActiveEmergencyId]);

  if (!emergency) {
    return (
      <div className="min-h-screen bg-[#FFF8F8] flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl border border-[#F4DFE1] text-center max-w-md shadow-sm space-y-3">
          <ShieldAlert className="w-12 h-12 text-[#D94F59] mx-auto" />
          <h3 className="text-lg font-black text-[#292929]">
            No SOS is on right now !!
          </h3>
          <p className="text-xs text-[#6b7280]">
            {clearedIds.length > 0 && userScopedEmergencies.length > 0
              ? 'All solved and rejected SOS alerts have been cleaned from your feed.'
              : 'Send an SOS alert or report an emergency to track whether it is accepted and when help is dispatched.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <Link
              to="/sos"
              className="inline-block px-5 py-2.5 bg-gradient-to-r from-[#E96F75] to-[#D94F59] text-white rounded-2xl font-bold text-xs shadow-sm"
            >
              Go to SOS Screen
            </Link>
            {clearedIds.length > 0 && (
              <button
                type="button"
                onClick={handleRestoreFeed}
                className="px-4 py-2.5 bg-[#FFF8F8] hover:bg-[#FCEBEC] border border-[#F4DFE1] text-[#292929] rounded-2xl font-bold text-xs inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#D94F59]" />
                <span>Restore Feed</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const normalized = (emergency.status || 'SOS_RECEIVED').toUpperCase();
  const primaryDept = getDepartmentById(emergency.primaryDepartment);
  const isRejected = normalized === 'REJECTED' || normalized === 'CANCELLED';
  const isAccepted = ACCEPTED_STATUSES.has(normalized);
  const isReleased = RELEASED_STATUSES.has(normalized);
  const isArrived = normalized === 'ARRIVED';
  const isResolved = normalized === 'RESOLVED' || normalized === 'CLOSED';

  const latestNote =
    emergency.timeline && emergency.timeline.length > 0
      ? emergency.timeline[emergency.timeline.length - 1]?.note
      : '';

  const timelineArr = Array.isArray(emergency.timeline) ? emergency.timeline : [];
  const acceptEvent = timelineArr.find((t) =>
    ['ACCEPTED', 'ACKNOWLEDGED', 'TEAM_ASSIGNED'].includes(String(t.status || '').toUpperCase())
  );
  const rejectEvent = timelineArr.find((t) =>
    ['REJECTED', 'CANCELLED'].includes(String(t.status || '').toUpperCase())
  );
  const dispatchEvent = timelineArr.find((t) =>
    ['DISPATCHED', 'ON_THE_WAY', 'RESPONDING', 'ARRIVED', 'RESOLVED'].includes(
      String(t.status || '').toUpperCase()
    )
  );

  const callerName = emergency.user?.name || emergency.userName || authUser?.fullName || 'Citizen';
  const callerPhone = emergency.user?.phone || emergency.phoneNumber || authUser?.phoneNumber || '';
  const sentTimeStr = emergency.emergencyTime
    ? new Date(emergency.emergencyTime).toLocaleString()
    : 'Just now';
  const fullLocationText =
    emergency.location?.address ||
    [
      emergency.address?.area,
      emergency.address?.city,
      emergency.address?.state,
      emergency.address?.country,
    ]
      .filter(Boolean)
      .join(', ') ||
    'Shared GPS Location';
  const hasGpsCoords =
    emergency.location?.latitude != null &&
    emergency.location?.longitude != null &&
    !Number.isNaN(Number(emergency.location.latitude));

  const arrival = emergency.arrivalConfirmation || {};
  const staffArrived = Boolean(arrival.staffArrived);
  const userArrived = Boolean(arrival.userArrived);
  const bothArrived = staffArrived && userArrived;
  const isArrivedChainComplete = bothArrived || isResolved;

  // Simple 4-step progress calculation
  const progressStep = isArrivedChainComplete
    ? 4
    : isReleased || staffArrived || userArrived || isArrived
      ? 4
      : isAccepted
        ? 3
        : 2;

  const steps = [
    { num: 1, title: 'SOS Sent', done: true },
    { num: 2, title: isRejected ? 'Rejected' : 'Accepted', done: isAccepted, error: isRejected },
    { num: 3, title: 'Dispatched', done: isReleased },
    {
      num: 4,
      title: isArrivedChainComplete
        ? 'Arrived & Done'
        : staffArrived || userArrived
          ? 'Arrived (1/2)'
          : 'Arrived',
      done: isArrivedChainComplete,
    },
  ];

  const handleUserArrived = async () => {
    if (confirmingArrival || userArrived || isRejected) return;
    setConfirmingArrival(true);
    try {
      await confirmArrival(
        emergency.emergencyId,
        'user',
        emergency.primaryDepartment,
        callerName
      );
    } finally {
      setConfirmingArrival(false);
    }
  };

  const handleSubmitRatings = async (e) => {
    e.preventDefault();
    if (teamRating < 1 || websiteRating < 1 || submittingRating) return;
    setSubmittingRating(true);
    try {
      await submitRating(emergency.emergencyId, {
        rescueTeamRating: teamRating,
        websiteRating,
        comment: ratingComment.trim(),
        submittedBy: callerName,
      });
    } finally {
      setSubmittingRating(false);
    }
  };

  const handleSelectEmergency = (id) => {
    setActiveEmergencyId(id);
    setSearchParams({ id });
  };

  return (
    <div className="sos-status-page bg-[#FFF8F8] min-h-screen py-6 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-5 animate-fade-in">
        {/* Top Header + Incident Selector */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#F4DFE1] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#D94F59]">
                Your SOS Status
              </span>
              <span className="font-mono text-xs font-black bg-[#FFF8F8] border border-[#F4DFE1] px-2.5 py-0.5 rounded-full text-[#292929]">
                {emergency.emergencyId}
              </span>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-red-100 text-red-700 border border-red-200">
                {emergency.priority || 'SOS'}
              </span>
              <StatusBadge status={emergency.status} size="sm" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#292929] mt-1">
              {emergency.emergencyType}
            </h1>
            <div className="text-xs text-[#6b7280] mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>
                Name: <strong className="text-[#292929]">{callerName}</strong>
              </span>
              <span>•</span>
              <span>
                Department: <strong className="text-[#292929]">{primaryDept.name}</strong>
              </span>
              <span>•</span>
              <span>
                Time: <strong className="text-[#292929]">{sentTimeStr}</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-2.5 shrink-0">
            {visibleEmergencies.length > 1 && (
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#6b7280] mb-1">
                  Your SOS Alerts ({visibleEmergencies.length})
                </label>
                <select
                  value={emergency.emergencyId}
                  onChange={(e) => handleSelectEmergency(e.target.value)}
                  className="px-3 py-2 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-bold text-[#292929]"
                >
                  {visibleEmergencies.slice(0, 10).map((item) => (
                    <option key={item.emergencyId} value={item.emergencyId}>
                      {item.emergencyId} — {item.emergencyType}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={refreshing}
              className="px-3.5 py-2 rounded-2xl bg-[#FFF8F8] hover:bg-[#FCEBEC] border border-[#F4DFE1] text-xs font-bold text-[#292929] flex items-center gap-1.5"
              title="Refresh latest status from server"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#D94F59] ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Syncing...' : 'Refresh'}</span>
            </button>
          </div>
        </div>
        {/* Two Main Answer Cards: 1) Is SOS Accepted? 2) Is Help Released? */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Card 1: SOS Accepted or Not */}
          <div
            className={`rounded-3xl p-5 border-2 shadow-xs transition-all ${isRejected
              ? 'bg-red-50 border-red-300'
              : isAccepted
                ? 'bg-emerald-50 border-emerald-300'
                : 'bg-amber-50 border-amber-300'
              }`}
          >
            <div className="flex items-start gap-3.5">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${isRejected
                  ? 'bg-red-600 text-white'
                  : isAccepted
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-500 text-white'
                  }`}
              >
                {isRejected ? (
                  <XCircle className="w-6 h-6" />
                ) : isAccepted ? (
                  <CheckCircle2 className="w-6 h-6" />
                ) : (
                  <Clock className="w-6 h-6 animate-pulse" />
                )}
              </div>

              <div>
                <div className="text-[11px] font-black uppercase tracking-wider text-[#4b5563]">
                  1. Accept / Reject Status
                </div>
                <h2 className="text-lg font-black text-[#111827] mt-0.5">
                  {isRejected
                    ? normalized === 'CANCELLED'
                      ? 'SOS Cancelled'
                      : 'REJECTED by Department'
                    : isAccepted
                      ? 'ACCEPTED by Staff'
                      : 'Waiting for Acceptance'}
                </h2>
                <p className="text-xs text-[#374151] mt-1 leading-relaxed">
                  {isRejected
                    ? rejectEvent?.note || latestNote || 'The department rejected or cancelled this request.'
                    : isAccepted
                      ? `${primaryDept.name} accepted your SOS${acceptEvent?.time ? ` at ${acceptEvent.time}` : ''}.`
                      : `Sent to ${primaryDept.name} — waiting for staff to Accept or Reject.`}
                </p>
              </div>
            </div>
          </div>

          {/* Card 2: Dispatch Status */}
          <div
            className={`rounded-3xl p-5 border-2 shadow-xs transition-all ${isRejected
              ? 'bg-slate-50 border-slate-300'
              : isReleased
                ? 'bg-emerald-50 border-emerald-300'
                : 'bg-white border-[#F4DFE1]'
              }`}
          >
            <div className="flex items-start gap-3.5">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${isRejected
                  ? 'bg-slate-400 text-white'
                  : isReleased
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#FCEBEC] text-[#D94F59]'
                  }`}
              >
                {isReleased ? (
                  <Truck className="w-6 h-6" />
                ) : (
                  <Clock className="w-6 h-6" />
                )}
              </div>

              <div>
                <div className="text-[11px] font-black uppercase tracking-wider text-[#4b5563]">
                  2. Dispatch Status (Help Released)
                </div>
                <h2 className="text-lg font-black text-[#111827] mt-0.5">
                  {isRejected
                    ? 'Not Dispatched'
                    : isResolved
                      ? 'Dispatched & Completed'
                      : isArrived
                        ? 'Dispatched — Team Arrived'
                        : isReleased
                          ? 'DISPATCHED — Help Released'
                          : 'Not Dispatched Yet'}
                </h2>
                <p className="text-xs text-[#374151] mt-1 leading-relaxed">
                  {isRejected
                    ? 'No rescue team was dispatched for this SOS.'
                    : isResolved
                      ? 'Rescue operation completed and marked resolved.'
                      : isArrived
                        ? 'The dispatched rescue team has reached your location.'
                        : isReleased
                          ? `${emergency.assignedTeam?.name || `${primaryDept.name} Unit`} (${emergency.assignedTeam?.vehicle || 'Emergency Vehicle'}) dispatched${dispatchEvent?.time ? ` at ${dispatchEvent.time}` : ''}.`
                          : isAccepted
                            ? 'SOS accepted. Waiting for staff to dispatch a rescue team.'
                            : 'Dispatch begins after staff accepts your SOS.'}
                </p>
              </div>
            </div>
          </div>
        </div>
        {/* Simple 4-Step Progress Bar */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#F4DFE1] shadow-xs">
          <h3 className="text-xs font-black uppercase tracking-wider text-[#6b7280] mb-4">
            Simple Progress Overview
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {steps.map((step) => {
              const active = step.num === progressStep && !isRejected;
              return (
                <div
                  key={step.num}
                  className={`p-3.5 rounded-2xl border text-center transition-all ${step.error
                    ? 'bg-red-50 border-red-200 text-red-800'
                    : step.done
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : active
                        ? 'bg-[#FCEBEC] border-[#E96F75] text-[#D94F59]'
                        : 'bg-[#FFF8F8] border-[#F4DFE1] text-[#929292]'
                    }`}
                >
                  <div
                    className={`w-7 h-7 rounded-full mx-auto mb-1.5 flex items-center justify-center text-xs font-black ${step.error
                      ? 'bg-red-600 text-white'
                      : step.done
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white border border-[#F4DFE1] text-[#6b7280]'
                      }`}
                  >
                    {step.error ? '!' : step.done ? '✓' : step.num}
                  </div>
                  <div className="text-xs font-black">{step.title}</div>
                </div>
              );
            })}
          </div>
        </div>
        {/* 2-Way Arrival Confirmation Card (User + Staff) */}
        {!isRejected && (
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#F4DFE1] shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-[#6b7280]">
                  2-Way Arrival Confirmation
                </h3>
                <p className="text-xs text-[#6b7280] mt-0.5">
                  {isArrivedChainComplete
                    ? 'Both Staff and User confirmed arrival — the Arrived chain is complete and this SOS is Done.'
                    : 'Both Staff and Citizen press Arrived when rescue reaches the spot to complete the SOS.'}
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-[11px] font-black self-start sm:self-auto ${isArrivedChainComplete
                  ? 'bg-emerald-100 text-emerald-800'
                  : staffArrived || userArrived
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-[#FFF8F8] text-[#6b7280] border border-[#F4DFE1]'
                  }`}
              >
                {isArrivedChainComplete
                  ? '2/2 Complete — SOS Done'
                  : staffArrived || userArrived
                    ? '1/2 Confirmed'
                    : '0/2 Confirmed'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                className={`p-3.5 rounded-2xl border flex items-center gap-3 ${staffArrived
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-[#FFF8F8] border-[#F4DFE1] text-[#4b5563]'
                  }`}
              >
                {staffArrived ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <Clock className="w-5 h-5 text-amber-500 shrink-0" />
                )}
                <div className="text-xs">
                  <div className="font-black">1. Staff Arrived Button</div>
                  <div className="text-[11px] mt-0.5">
                    {staffArrived
                      ? `Confirmed by ${arrival.staffArrivedBy || 'Staff'}`
                      : 'Waiting for Staff to press Arrived'}
                  </div>
                </div>
              </div>

              <div
                className={`p-3.5 rounded-2xl border flex items-center gap-3 ${userArrived || isResolved
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-[#FFF8F8] border-[#F4DFE1] text-[#4b5563]'
                  }`}
              >
                {userArrived || isResolved ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <Clock className="w-5 h-5 text-[#D94F59] shrink-0" />
                )}
                <div className="text-xs">
                  <div className="font-black">2. Your Arrived Button</div>
                  <div className="text-[11px] mt-0.5">
                    {userArrived
                      ? `Confirmed by ${arrival.userArrivedBy || callerName}`
                      : isResolved
                        ? 'SOS marked completed'
                        : 'Press Arrived once rescue help reaches you'}
                  </div>
                </div>
              </div>
            </div>

            {!isArrivedChainComplete && (
              <div className="pt-1">
                {userArrived ? (
                  <div className="w-full py-3 px-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-extrabold text-center">
                    ✓ You pressed Arrived — Waiting for Staff to press Arrived to finish this SOS.
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleUserArrived}
                    disabled={confirmingArrival}
                    className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[#E96F75] to-[#D94F59] hover:opacity-95 disabled:opacity-60 text-white font-black text-sm shadow-sm flex items-center justify-center gap-2 transition-all"
                  >
                    <MapPin className="w-4 h-4" />
                    <span>{confirmingArrival ? 'Confirming Arrival...' : 'Arrived — Confirm Help Reached Me'}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Two-Part Rating Card (Unlocked when SOS is Done / Both Arrived) */}
        {!isRejected && isArrivedChainComplete && (
          <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-amber-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h3 className="text-sm font-black text-[#111827] flex items-center gap-1.5">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                  <span>Rate Your Rescue Experience</span>
                </h3>
                <p className="text-xs text-[#6b7280] mt-0.5">
                  Your SOS is done. Please rate both the rescue team and the Rescue AI website.
                </p>
              </div>
              {emergency.feedback?.submittedAt && (
                <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-black">
                  ✓ Rating Submitted
                </span>
              )}
            </div>

            {emergency.feedback?.submittedAt ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1]">
                  <div className="text-[11px] font-black uppercase tracking-wider text-[#6b7280]">
                    1. Rescue Team Rating
                  </div>
                  <div className="flex items-center gap-1 mt-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-5 h-5 ${star <= Number(emergency.feedback.rescueTeamRating || 0)
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300'
                          }`}
                      />
                    ))}
                    <span className="ml-2 text-xs font-black text-[#111827]">
                      {emergency.feedback.rescueTeamRating} / 5
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1]">
                  <div className="text-[11px] font-black uppercase tracking-wider text-[#6b7280]">
                    2. Website Rating
                  </div>
                  <div className="flex items-center gap-1 mt-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-5 h-5 ${star <= Number(emergency.feedback.websiteRating || 0)
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300'
                          }`}
                      />
                    ))}
                    <span className="ml-2 text-xs font-black text-[#111827]">
                      {emergency.feedback.websiteRating} / 5
                    </span>
                  </div>
                </div>

                {emergency.feedback.comment && (
                  <div className="sm:col-span-2 p-3.5 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1] text-xs text-[#374151]">
                    <span className="font-black text-[#111827]">Your Note:</span> {emergency.feedback.comment}
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmitRatings} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Rescue Team Star Selector */}
                  <div className="p-4 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1] space-y-2">
                    <div className="text-xs font-black text-[#111827]">
                      1. Stars for Rescue Team
                    </div>
                    <p className="text-[11px] text-[#6b7280]">
                      How helpful and fast was {primaryDept.name}?
                    </p>
                    <div className="flex items-center gap-1.5 pt-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setTeamRating(star)}
                          className="p-1 rounded-lg hover:scale-110 transition-transform"
                          aria-label={`Rate rescue team ${star} star${star > 1 ? 's' : ''}`}
                        >
                          <Star
                            className={`w-7 h-7 ${star <= teamRating
                              ? 'fill-amber-400 text-amber-500'
                              : 'text-slate-300 hover:text-amber-300'
                              }`}
                          />
                        </button>
                      ))}
                      {teamRating > 0 && (
                        <span className="ml-1 text-xs font-black text-[#111827]">
                          {teamRating}/5
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Website Star Selector */}
                  <div className="p-4 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1] space-y-2">
                    <div className="text-xs font-black text-[#111827]">
                      2. Stars for Website
                    </div>
                    <p className="text-[11px] text-[#6b7280]">
                      How easy was it to use the Rescue AI website?
                    </p>
                    <div className="flex items-center gap-1.5 pt-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setWebsiteRating(star)}
                          className="p-1 rounded-lg hover:scale-110 transition-transform"
                          aria-label={`Rate website ${star} star${star > 1 ? 's' : ''}`}
                        >
                          <Star
                            className={`w-7 h-7 ${star <= websiteRating
                              ? 'fill-amber-400 text-amber-500'
                              : 'text-slate-300 hover:text-amber-300'
                              }`}
                          />
                        </button>
                      ))}
                      {websiteRating > 0 && (
                        <span className="ml-1 text-xs font-black text-[#111827]">
                          {websiteRating}/5
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <input
                  type="text"
                  value={ratingComment}
                  onChange={(e) => setRatingComment(e.target.value)}
                  placeholder="Optional comment about the rescue team or website..."
                  maxLength={500}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#F4DFE1] bg-[#FFF8F8] text-xs font-semibold text-[#292929] focus:outline-none focus:ring-2 focus:ring-[#E96F75]"
                />

                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <span className="text-[11px] text-[#6b7280]">
                    {teamRating === 0 || websiteRating === 0
                      ? 'Please select stars for both the Rescue Team and the Website.'
                      : 'Ready to submit your feedback!'}
                  </span>
                  <button
                    type="submit"
                    disabled={teamRating < 1 || websiteRating < 1 || submittingRating}
                    className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#E96F75] to-[#D94F59] hover:opacity-95 disabled:opacity-40 text-white text-xs font-black shadow-sm transition-all"
                  >
                    {submittingRating ? 'Submitting...' : 'Submit Ratings'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Assigned Team, Linked Departments & Emergency Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Assigned Unit & Hotline */}
          <div className="bg-white rounded-3xl p-5 border border-[#F4DFE1] shadow-xs space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-[#6b7280]">
              Assigned Rescue Team & Contact
            </h3>

            {emergency.assignedTeam ? (
              <div className="p-4 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1] space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#6b7280]">Team Name</span>
                  <span className="font-black text-[#111827]">{emergency.assignedTeam.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6b7280]">Vehicle</span>
                  <span className="font-bold text-[#111827]">{emergency.assignedTeam.vehicle || 'Emergency Unit'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6b7280]">Lead Officer</span>
                  <span className="font-bold text-[#111827]">{emergency.assignedTeam.officer || 'Assigned Officer'}</span>
                </div>
                <a
                  href={`tel:${emergency.assignedTeam.phone || primaryDept.hotline}`}
                  className="mt-2 w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Rescue Team</span>
                </a>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-[#FFF8F8] border border-[#F4DFE1] text-xs text-[#6b7280]">
                No team assigned yet. You will see team details here as soon as the department assigns a squad.
              </div>
            )}

            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-black uppercase text-red-700">
                  {primaryDept.name} Hotline
                </div>
                <div className="text-sm font-black text-[#111827]">Dial {primaryDept.hotline}</div>
              </div>
              <a
                href={`tel:${primaryDept.hotline}`}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black flex items-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call</span>
              </a>
            </div>
          </div>

          {/* Full SOS Details: Name, Time, Department, Location, SOS Type, Accept/Reject & Dispatch */}
          <div className="bg-white rounded-3xl p-5 border border-[#F4DFE1] shadow-xs space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-[#6b7280]">
              SOS Details & Location
            </h3>

            <div className="space-y-2.5 text-xs bg-[#FFF8F8] p-4 rounded-2xl border border-[#F4DFE1]">
              <div className="flex items-start justify-between gap-3">
                <span className="text-[#6b7280] flex items-center gap-1.5 shrink-0">
                  <User className="w-3.5 h-3.5 text-[#D94F59]" /> Name
                </span>
                <span className="font-black text-[#111827] text-right">
                  {callerName} {callerPhone ? `(${callerPhone})` : ''}
                </span>
              </div>

              <div className="flex items-start justify-between gap-3 pt-2 border-t border-[#F4DFE1]">
                <span className="text-[#6b7280] flex items-center gap-1.5 shrink-0">
                  <CalendarClock className="w-3.5 h-3.5 text-[#D94F59]" /> Time
                </span>
                <span className="font-bold text-[#111827] text-right">{sentTimeStr}</span>
              </div>

              <div className="flex items-start justify-between gap-3 pt-2 border-t border-[#F4DFE1]">
                <span className="text-[#6b7280] flex items-center gap-1.5 shrink-0">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#D94F59]" /> SOS Type
                </span>
                <span className="font-black text-[#111827] text-right">
                  {emergency.emergencyType} ({emergency.priority || 'SOS'})
                </span>
              </div>

              <div className="flex items-start justify-between gap-3 pt-2 border-t border-[#F4DFE1]">
                <span className="text-[#6b7280] flex items-center gap-1.5 shrink-0">
                  <Building2 className="w-3.5 h-3.5 text-[#D94F59]" /> Department
                </span>
                <span className="font-bold text-[#111827] text-right">{primaryDept.name}</span>
              </div>

              <div className="flex items-start justify-between gap-3 pt-2 border-t border-[#F4DFE1]">
                <span className="text-[#6b7280] flex items-center gap-1.5 shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#D94F59]" /> Accept / Reject
                </span>
                <span
                  className={`font-black text-right ${isRejected ? 'text-red-600' : isAccepted ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                >
                  {isRejected
                    ? normalized === 'CANCELLED'
                      ? 'Cancelled'
                      : 'Rejected'
                    : isAccepted
                      ? `Accepted${acceptEvent?.time ? ` (${acceptEvent.time})` : ''}`
                      : 'Waiting'}
                </span>
              </div>

              <div className="flex items-start justify-between gap-3 pt-2 border-t border-[#F4DFE1]">
                <span className="text-[#6b7280] flex items-center gap-1.5 shrink-0">
                  <Truck className="w-3.5 h-3.5 text-[#D94F59]" /> Dispatch
                </span>
                <span
                  className={`font-black text-right ${isReleased ? 'text-emerald-700' : 'text-[#6b7280]'
                    }`}
                >
                  {isReleased
                    ? `${isResolved ? 'Resolved' : isArrived ? 'Arrived' : 'Dispatched'}${dispatchEvent?.time ? ` (${dispatchEvent.time})` : ''
                    }`
                    : 'Not Dispatched Yet'}
                </span>
              </div>

              <div className="pt-2 border-t border-[#F4DFE1] space-y-1">
                <div className="flex items-center gap-1.5 text-[#6b7280]">
                  <MapPin className="w-3.5 h-3.5 text-[#D94F59]" />
                  <span>Department / Incident Location</span>
                </div>
                <div className="font-semibold text-[#111827] leading-snug">{fullLocationText}</div>
                {hasGpsCoords && (
                  <div className="text-[11px] font-mono text-[#6b7280]">
                    GPS: {Number(emergency.location.latitude).toFixed(5)},{' '}
                    {Number(emergency.location.longitude).toFixed(5)}
                  </div>
                )}
              </div>

              {emergency.description && (
                <div className="flex items-start gap-2 pt-2 border-t border-[#F4DFE1]">
                  <FileText className="w-4 h-4 text-[#6b7280] shrink-0 mt-0.5" />
                  <span className="text-[#4b5563]">{emergency.description}</span>
                </div>
              )}
            </div>

            {Array.isArray(emergency.additionalDepartments) && emergency.additionalDepartments.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-bold text-[#6b7280]">Additional Coordinated Departments:</div>
                <div className="flex flex-wrap gap-2">
                  {emergency.additionalDepartments.map((dId) => {
                    const d = getDepartmentById(dId);
                    const coStatus = emergency.coordinationStatus?.[dId]?.status || 'ALERTED';
                    return (
                      <span
                        key={dId}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFF8F8] border border-[#F4DFE1] text-xs font-bold text-[#111827]"
                      >
                        <Building2 className="w-3.5 h-3.5 text-[#D94F59]" />
                        <span>{d.shortName}:</span>
                        <span className="text-[10px] font-black text-emerald-700">{coStatus.replace(/_/g, ' ')}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {!isResolved && !isRejected && (
              <button
                type="button"
                onClick={() => setAddDeptModalOpen(true)}
                className="w-full py-2.5 px-4 rounded-2xl bg-[#FCEBEC] hover:bg-[#F7DADF] text-[#D94F59] text-xs font-extrabold flex items-center justify-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Request Help From Another Department</span>
              </button>
            )}
          </div>
        </div>
        {/* Recent Status Updates Log */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#F4DFE1] shadow-xs space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-[#6b7280]">
            Department Updates ({(emergency.timeline || []).length})
          </h3>
          {(emergency.timeline || []).length === 0 ? (
            <p className="text-xs text-[#929292]">No updates posted yet.</p>
          ) : (
            <div className="divide-y divide-[#F4DFE1]">
              {[...(emergency.timeline || [])].reverse().map((item, idx) => (
                <div key={idx} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                  <div>
                    <span className="font-black text-[#111827] mr-2">
                      {(item.status || '').replace(/_/g, ' ')}
                    </span>
                    <span className="text-[#4b5563]">{item.note}</span>
                  </div>
                  <span className="text-[11px] font-mono text-[#929292] shrink-0">{item.time}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Clean Action Card */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#F4DFE1] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-black text-[#111827]">
              Clean SOS Feed
            </p>
            <p className="text-xs text-[#6b7280] mt-0.5">
              {cleanableEmergencies.length > 0
                ? `Clear ${cleanableEmergencies.length} solved or rejected SOS ${cleanableEmergencies.length === 1 ? 'alert' : 'alerts'} from your feed. Any ongoing SOS stays visible.`
                : 'No solved or rejected SOS alerts to clean — your active SOS stays visible.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {clearedIds.length > 0 && (
              <button
                type="button"
                onClick={handleRestoreFeed}
                className="px-4 py-2.5 rounded-2xl bg-[#FFF8F8] hover:bg-[#FCEBEC] border border-[#F4DFE1] text-[#292929] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#D94F59]" />
                <span>Restore Cleared</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCleanAllCompleted}
              disabled={cleanableEmergencies.length === 0}
              className={`px-5 py-2.5 rounded-2xl text-xs font-extrabold inline-flex items-center gap-2 transition-all ${cleanableEmergencies.length > 0
                ? 'bg-gradient-to-r from-[#E96F75] to-[#D94F59] hover:opacity-95 text-white shadow-sm'
                : 'bg-[#FFF8F8] border border-[#F4DFE1] text-[#929292] cursor-not-allowed'
                }`}
              title="Clean all solved and rejected SOS alerts while keeping active SOS visible"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>
                Clean{cleanableEmergencies.length > 0 ? ` (${cleanableEmergencies.length})` : ''}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal for adding another department */}
      {addDeptModalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-[#F4DFE1]">
            <h3 className="text-base font-black text-[#111827] mb-1">
              Request Help From Another Department
            </h3>
            <p className="text-xs text-[#6b7280] mb-4">
              Select another department to add to <strong>{emergency.emergencyId}</strong>.
            </p>

            <div className="grid grid-cols-2 gap-2.5 max-h-60 overflow-y-auto mb-5 p-1">
              {DEPARTMENTS.filter(
                (d) =>
                  d.id !== emergency.primaryDepartment &&
                  !(emergency.additionalDepartments || []).includes(d.id)
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    requestAdditionalDepartment(emergency.emergencyId, d.id);
                    setAddDeptModalOpen(false);
                  }}
                  className="p-3 rounded-2xl border border-[#F4DFE1] hover:border-[#D94F59] bg-[#FFF8F8] hover:bg-[#FCEBEC]/60 text-left transition-all flex items-center gap-2.5"
                >
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                  <span className="text-xs font-bold text-[#111827] truncate">{d.name}</span>
                </button>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setAddDeptModalOpen(false)}
                className="px-5 py-2.5 rounded-xl border border-[#F4DFE1] text-[#292929] font-bold text-xs hover:bg-[#FFF8F8]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const SOSStatus = LiveTracking;
