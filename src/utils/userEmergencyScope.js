const ANON_IDS = new Set(['', 'anonymous', 'anon', 'unknown', 'citizen caller_sos']);

const normalizePhone = (val) => String(val || '').replace(/[^0-9]/g, '');

/**
 * Checks whether an emergency report belongs to the given signed-in citizen.
 * Never falls back to unrelated records or name-only guesses when a userId exists.
 */
export const isEmergencyOwnedByUser = (emergency, authUser) => {
  if (!emergency || !authUser) return false;

  const userId = String(authUser.id || authUser._id || '').trim().toLowerCase();
  const userEmail = String(authUser.email || '').trim().toLowerCase();
  const userPhone = normalizePhone(authUser.phoneNumber || authUser.phone);

  const reportUserId = String(emergency.userId || '').trim().toLowerCase();
  const isRealReportUserId = Boolean(reportUserId) && !ANON_IDS.has(reportUserId);

  if (isRealReportUserId) {
    if (userId && reportUserId === userId) return true;
    if (userEmail && reportUserId === userEmail) return true;
    return false;
  }

  // Fallback only for offline local records created without a backend userId
  if (emergency.isLocalFallback) {
    const reportPhone = normalizePhone(emergency.user?.phone || emergency.phoneNumber);
    if (userPhone.length >= 6 && reportPhone.length >= 6 && userPhone === reportPhone) {
      return true;
    }
  }

  return false;
};

/**
 * Citizens (role === 'user') can only see their own SOS alerts/reports.
 * Operators and admins keep full queue visibility for dispatch/monitoring unless strictOwn is requested.
 */
export const filterEmergenciesForUser = (
  emergencies = [],
  authUser,
  role,
  { strictOwn = false } = {}
) => {
  if (!Array.isArray(emergencies)) return [];
  if (!strictOwn && (role === 'admin' || role === 'operator')) return emergencies;
  if (!authUser) return [];
  return emergencies.filter((em) => isEmergencyOwnedByUser(em, authUser));
};

/**
 * Citizens only see notifications targeted at their user ID.
 */
export const filterNotificationsForUser = (notifications = [], authUser, role) => {
  if (!Array.isArray(notifications)) return [];
  if (role === 'admin' || role === 'operator') return notifications;
  if (!authUser) return [];
  const userId = String(authUser.id || authUser._id || '').trim().toLowerCase();
  if (!userId) return [];
  return notifications.filter(
    (n) => String(n.targetUserId || '').trim().toLowerCase() === userId
  );
};
