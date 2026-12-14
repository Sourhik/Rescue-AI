import { INITIAL_EMERGENCIES } from '../data/mockEmergencies';
import { audioAlerts } from './audioAlertService';
import { sosApi } from './api/sosApi';
import { socketService } from './api/socketClient';
import { normalizeSOSFromBackend } from './api/backendAdapter';
import { API_CONFIG } from './api/config';

const STORAGE_KEY = 'rescue_ai_emergencies_v1';
const USER_KEY = 'rescue_ai_current_user_v1';
const ACTIVE_DEPT_KEY = 'rescue_ai_active_dept_v1';
const isSOSPriority = (p) => ['SOS', 'CRITICAL'].includes(String(p || '').toUpperCase());

class EmergencyService {
  constructor() {
    this.listeners = new Set();
    this.isBackendOnline = false;
    this.pollingTimer = null;
    this.channel =
      typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('rescue_ai_emergencies_sync') : null;
    this.initStorage();
    this.setupStorageListener();
    this.setupSocketListener();
    this.syncWithBackend(true);
    this.startPolling();
  }

  initStorage() {
    const existing = localStorage.getItem(STORAGE_KEY);
    if (!existing) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_EMERGENCIES));
    }
  }

  setupStorageListener() {
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) {
        this.notifyListeners();
      }
    });

    if (this.channel) {
      this.channel.onmessage = () => {
        this.notifyListeners();
      };
    }

    const syncNow = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        this.syncWithBackend(true);
      }
    };
    window.addEventListener('focus', syncNow);
    document.addEventListener('visibilitychange', syncNow);
  }

  upsertFromBackendDoc(rawDoc) {
    const normalized = normalizeSOSFromBackend(rawDoc);
    if (!normalized) return;
    const list = this.getLocalEmergencies();
    const idx = list.findIndex(
      (l) =>
        (l.emergencyId && l.emergencyId === normalized.emergencyId) ||
        (l.backendId && l.backendId === normalized.backendId) ||
        (l._id && l._id === normalized._id)
    );
    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        ...normalized,
        userId: normalized.userId || list[idx].userId || '',
        user: normalized.user || list[idx].user,
        address: normalized.address || list[idx].address,
        assignedTeam: normalized.assignedTeam || list[idx].assignedTeam,
        coordinationStatus: {
          ...(list[idx].coordinationStatus || {}),
          ...(normalized.coordinationStatus || {}),
        },
        timeline:
          (normalized.timeline?.length || 0) >= (list[idx].timeline?.length || 0)
            ? normalized.timeline
            : list[idx].timeline,
      };
    } else {
      list.unshift(normalized);
    }
    this.saveAll(list, true);
  }

  setupSocketListener() {
    socketService.subscribe((event, data) => {
      if (
        event === 'sos_created' ||
        event === 'sos_updated' ||
        event === 'sos_status_changed' ||
        event === 'sos_cancelled' ||
        event === 'new_sos' ||
        event === 'sos_alert' ||
        event === 'emergency_update'
      ) {
        if (data && (data.emergencyId || data._id)) {
          this.upsertFromBackendDoc(data);
        }
        this.syncWithBackend(true);
        if (event === 'sos_created' || event === 'new_sos') {
          audioAlerts.playSOSAlert();
        }
      }
    });
  }

  startPolling() {
    if (this.pollingTimer) clearInterval(this.pollingTimer);
    this.pollingTimer = setInterval(() => {
      this.syncWithBackend(true);
    }, Math.min(API_CONFIG.POLLING_INTERVAL || 4000, 2500));
  }

  async syncWithBackend(notify = true) {
    try {
      const backendList = await sosApi.getAllSOS();
      this.isBackendOnline = true;
      if (Array.isArray(backendList)) {
        const localList = this.getLocalEmergencies();

        // Merge backend list (backend status, assignedTeam, and timeline always win when present/newer)
        const merged = backendList.map((bItem) => {
          const localMatch = localList.find(
            (l) =>
              (l.emergencyId && l.emergencyId === bItem.emergencyId) ||
              (l.backendId && l.backendId === bItem.backendId) ||
              (l._id && l._id === bItem._id)
          );
          if (localMatch) {
            return {
              ...localMatch,
              ...bItem,
              userId: bItem.userId || localMatch.userId || '',
              user: bItem.user?.name ? bItem.user : localMatch.user,
              address: bItem.address?.area ? bItem.address : localMatch.address,
              assignedTeam: bItem.assignedTeam || localMatch.assignedTeam,
              coordinationStatus: {
                ...(localMatch.coordinationStatus || {}),
                ...(bItem.coordinationStatus || {}),
              },
              arrivalConfirmation: {
                ...(localMatch.arrivalConfirmation || {}),
                ...(bItem.arrivalConfirmation || {}),
                staffArrived: Boolean(
                  bItem.arrivalConfirmation?.staffArrived || localMatch.arrivalConfirmation?.staffArrived
                ),
                userArrived: Boolean(
                  bItem.arrivalConfirmation?.userArrived || localMatch.arrivalConfirmation?.userArrived
                ),
              },
              feedback: bItem.feedback?.submittedAt
                ? bItem.feedback
                : localMatch.feedback?.submittedAt
                ? localMatch.feedback
                : bItem.feedback || localMatch.feedback,
              timeline:
                (bItem.timeline?.length || 0) >= (localMatch.timeline?.length || 0)
                  ? bItem.timeline
                  : localMatch.timeline,
            };
          }
          return bItem;
        });

        // Keep purely local items created offline
        localList.forEach((localItem) => {
          if (
            localItem.isLocalFallback &&
            !merged.some(
              (m) => m.emergencyId === localItem.emergencyId || (m._id && m._id === localItem._id)
            )
          ) {
            merged.push(localItem);
          }
        });

        this.saveAll(merged, notify, false);
      }
    } catch (err) {
      this.isBackendOnline = false;
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notifyListeners(data = null) {
    const payload = data || this.getAllEmergencies();
    this.listeners.forEach((listener) => {
      try {
        listener(payload);
      } catch (err) {
        console.error('Listener notification error:', err);
      }
    });
    window.dispatchEvent(new CustomEvent('rescue_ai_update', { detail: payload }));
  }

  getLocalEmergencies() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : INITIAL_EMERGENCIES;
    } catch (e) {
      return INITIAL_EMERGENCIES;
    }
  }

  getAllEmergencies() {
    return this.getLocalEmergencies();
  }

  saveAll(emergencies, notify = true, broadcast = true) {
    const nextRaw = JSON.stringify(emergencies);
    const prevRaw = localStorage.getItem(STORAGE_KEY);
    if (nextRaw === prevRaw) return;
    localStorage.setItem(STORAGE_KEY, nextRaw);
    if (broadcast && this.channel) {
      try {
        this.channel.postMessage({ updatedAt: Date.now() });
      } catch {}
    }
    if (notify) {
      this.notifyListeners(emergencies);
    }
  }

  getEmergency(id) {
    if (!id) return null;
    const list = this.getAllEmergencies();
    const cleanId = String(id).toLowerCase();
    return (
      list.find(
        (e) =>
          (e.emergencyId && e.emergencyId.toLowerCase() === cleanId) ||
          (e._id && String(e._id).toLowerCase() === cleanId) ||
          (e.backendId && String(e.backendId).toLowerCase() === cleanId)
      ) || null
    );
  }

  getEmergenciesByDepartment(deptId) {
    if (!deptId) return [];
    const list = this.getAllEmergencies();
    const dId = deptId.toLowerCase();
    return list.filter(
      (e) =>
        (e.primaryDepartment && e.primaryDepartment.toLowerCase() === dId) ||
        (Array.isArray(e.additionalDepartments) &&
          e.additionalDepartments.map((d) => d.toLowerCase()).includes(dId))
    );
  }

  getUserEmergencies(phone) {
    const list = this.getAllEmergencies();
    if (!phone) return list;
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    return list.filter((e) => {
      if (!e.user?.phone) return false;
      const userPhone = e.user.phone.replace(/[^0-9]/g, '');
      return userPhone.includes(cleanPhone) || cleanPhone.includes(userPhone);
    });
  }

  generateEmergencyId() {
    const year = new Date().getFullYear();
    const randomNum = Math.floor(100000 + Math.random() * 900000);
    return `RA-${year}-${randomNum}`;
  }

  /**
   * Create emergency: calls real backend POST /sos and optionally attaches media
   */
  async createEmergency(formData) {
    const token = localStorage.getItem('rescue_ai_token');
    let storedAuthUser = null;
    try {
      const rawAuth = localStorage.getItem('rescue_ai_auth_user');
      storedAuthUser = rawAuth ? JSON.parse(rawAuth) : null;
    } catch {}

    if (!token || !storedAuthUser) {
      throw new Error('Please login or register before sending an SOS.');
    }

    const emergencies = this.getAllEmergencies();
    const fallbackId = this.generateEmergencyId();
    const now = new Date();
    const resolvedUserId =
      formData.userId || storedAuthUser?.id || storedAuthUser?._id || '';
    const enrichedFormData = {
      ...formData,
      ...(resolvedUserId ? { userId: resolvedUserId } : {}),
      userName: formData.userName || storedAuthUser?.fullName || storedAuthUser?.name || formData.name,
      userEmail: formData.userEmail || storedAuthUser?.email || formData.email || '',
      userPhone: formData.userPhone || storedAuthUser?.phoneNumber || storedAuthUser?.phone || formData.phone,
    };

    let createdEmergency = null;

    try {
      // 1. Attempt Real Backend API Call (POST /sos)
      createdEmergency = await sosApi.createSOS(enrichedFormData);
      console.log('✅ Real SOS successfully created on Backend:', createdEmergency);
    } catch (apiErr) {
      if (apiErr?.status === 401 || apiErr?.status === 403) {
        throw new Error(apiErr.message || 'Please login or register before sending an SOS.');
      }
      console.warn('Backend SOS creation failed or offline. Creating local fallback:', apiErr);
      
      // 2. Local Fallback Creation
      createdEmergency = {
        emergencyId: fallbackId,
        userId: resolvedUserId || 'anonymous',
        priority: enrichedFormData.priority || (enrichedFormData.isSOS ? 'SOS' : 'Normal'),
        primaryDepartment: enrichedFormData.primaryDepartment || 'fire',
        additionalDepartments: enrichedFormData.additionalDepartments || [],
        user: {
          name: enrichedFormData.userName || 'Anonymous Citizen',
          phone: enrichedFormData.userPhone || '+91 98765 43210',
          bloodGroup: formData.bloodGroup || 'Not Specified',
          emergencyContact: formData.emergencyContact || 'Not Specified',
        },
        address: {
          country: formData.country || 'India',
          state: formData.state || 'West Bengal',
          city: formData.city || 'Kolkata',
          area: formData.area || 'City Center Area',
          landmark: formData.landmark || '',
        },
        location: {
          latitude: Number(formData.latitude),
          longitude: Number(formData.longitude),
          address:
            formData.locationAddress ||
            `${formData.area || 'Detected Location'}${formData.city ? `, ${formData.city}` : ''}`,
        },
        emergencyType: formData.emergencyType || 'General Emergency',
        description:
          formData.description || 'Emergency assistance requested via Rescue AI platform.',
        media: formData.media || [],
        emergencyTime: now.toISOString(),
        status: 'SOS_RECEIVED',
        assignedTeam: null,
        timeline: [
          {
            status: 'SOS_RECEIVED',
            time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            note: formData.isSOS
              ? '🔴 CRITICAL SOS SIGNAL TRANSMITTED. Emergency units alerted with live GPS coordinates.'
              : '🟠 Emergency reported by citizen. Response team pending acknowledgment.',
          },
        ],
        coordinationStatus: {},
        isLocalFallback: true,
      };
    }

    // Initialize coordination status for additional departments
    if (createdEmergency.additionalDepartments?.length > 0) {
      if (!createdEmergency.coordinationStatus) createdEmergency.coordinationStatus = {};
      createdEmergency.additionalDepartments.forEach((dept) => {
        createdEmergency.coordinationStatus[dept] = {
          status: 'PENDING_COORDINATION',
          unit: 'Pending Assignment',
        };
      });
    }

    // Save into list and local storage
    emergencies.unshift(createdEmergency);
    this.saveAll(emergencies);

    // Save active emergency for current user session
    localStorage.setItem('rescue_ai_active_emergency_id', createdEmergency.emergencyId || createdEmergency._id);

    // Audio cue
    if (isSOSPriority(createdEmergency.priority)) {
      audioAlerts.playSOSAlert();
    } else {
      audioAlerts.playSuccessTone();
    }

    return createdEmergency;
  }

  /**
   * Update SOS status: calls real backend PATCH /api/emergency-reports/:id/status
   */
  async updateEmergencyStatus(emergencyId, newStatus, note = '', deptId = null, extra = {}) {
    const emergencies = this.getAllEmergencies();
    const index = emergencies.findIndex(
      (e) =>
        e.emergencyId === emergencyId ||
        e._id === emergencyId ||
        e.backendId === emergencyId
    );

    const emergency = index >= 0 ? emergencies[index] : { emergencyId, primaryDepartment: deptId || 'police' };
    const targetBackendId = emergency.backendId || emergency._id || emergency.emergencyId || emergencyId;

    let backendUpdated = null;
    if (targetBackendId) {
      try {
        backendUpdated = await sosApi.updateSOSStatus(targetBackendId, newStatus, {
          note,
          deptId: deptId || emergency.primaryDepartment,
          ...extra,
        });
      } catch (err) {
        console.warn('Backend PATCH status error (updating locally):', err);
      }
    }

    if (backendUpdated) {
      const mergedItem = {
        ...emergency,
        ...backendUpdated,
        assignedTeam: backendUpdated.assignedTeam || emergency.assignedTeam,
        coordinationStatus: {
          ...(emergency.coordinationStatus || {}),
          ...(backendUpdated.coordinationStatus || {}),
        },
        timeline:
          (backendUpdated.timeline?.length || 0) >= (emergency.timeline?.length || 0)
            ? backendUpdated.timeline
            : emergency.timeline,
      };
      if (index >= 0) {
        emergencies[index] = mergedItem;
      } else {
        emergencies.unshift(mergedItem);
      }
      this.saveAll(emergencies, true);
      if (newStatus === 'RESOLVED') audioAlerts.playSuccessTone();
      else if (newStatus === 'DISPATCHED') audioAlerts.playSOSAlert();
      return mergedItem;
    }

    if (index === -1) return null;

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    emergency.status = newStatus;
    if (!emergency.timeline) emergency.timeline = [];

    const defaultNotes = {
      SOS_RECEIVED: '🚨 Emergency SOS signal received.',
      ACCEPTED: 'Command Center acknowledged the emergency. Response team assigned.',
      DISPATCHED: '🚨 Rapid Response Unit DISPATCHED with beacon & siren.',
      ON_THE_WAY: 'Unit is on the way. Live GPS tracking active.',
      ARRIVED: '📍 Responders ARRIVED at the incident scene.',
      RESOLVED: '✅ Emergency successfully handled and marked RESOLVED.',
      CANCELLED: 'Incident marked cancelled.',
    };

    emergency.timeline.push({
      status: newStatus,
      time: timeStr,
      deptId: deptId || emergency.primaryDepartment,
      note: note || defaultNotes[newStatus] || `Status updated to ${newStatus}`,
    });

    if (deptId && emergency.coordinationStatus && emergency.coordinationStatus[deptId]) {
      emergency.coordinationStatus[deptId].status = newStatus;
    }

    emergencies[index] = emergency;
    this.saveAll(emergencies);

    if (newStatus === 'RESOLVED') {
      audioAlerts.playSuccessTone();
    } else if (newStatus === 'DISPATCHED') {
      audioAlerts.playSOSAlert();
    }

    return emergency;
  }

  async acceptEmergency(emergencyId, deptId, officerName = 'Command Officer') {
    return this.updateEmergencyStatus(
      emergencyId,
      'ACCEPTED',
      `Emergency accepted by ${officerName} at ${deptId.toUpperCase()} operations center.`,
      deptId
    );
  }

  async assignTeam(emergencyId, deptId, team) {
    const emergencies = this.getAllEmergencies();
    const index = emergencies.findIndex(
      (e) => e.emergencyId === emergencyId || e._id === emergencyId || e.backendId === emergencyId
    );
    if (index === -1) return null;

    emergencies[index].assignedTeam = team;
    if (deptId && emergencies[index].coordinationStatus?.[deptId]) {
      emergencies[index].coordinationStatus[deptId].unit = team.name;
    }
    this.saveAll(emergencies);

    return this.updateEmergencyStatus(
      emergencyId,
      'ACCEPTED',
      `Assigned Team: ${team.name} (${team.vehicle}) - Officer: ${team.officer}`,
      deptId
    );
  }

  async dispatchTeam(emergencyId, deptId, team = null, dispatchNote = '') {
    const emergencies = this.getAllEmergencies();
    const index = emergencies.findIndex(
      (e) => e.emergencyId === emergencyId || e._id === emergencyId || e.backendId === emergencyId
    );
    if (index === -1) return null;

    if (team) {
      emergencies[index].assignedTeam = team;
      if (deptId && emergencies[index].coordinationStatus?.[deptId]) {
        emergencies[index].coordinationStatus[deptId].unit = team.name;
      }
      this.saveAll(emergencies);
    }

    const teamInfo = team || emergencies[index].assignedTeam || {
      name: 'Rapid Response Unit',
      vehicle: 'Emergency Unit',
    };

    const noteText = dispatchNote
      ? `Unit DISPATCHED: ${teamInfo.name} (${teamInfo.vehicle}) — ${dispatchNote}`
      : `Unit DISPATCHED: ${teamInfo.name} (${teamInfo.vehicle}) en route.`;

    return this.updateEmergencyStatus(emergencyId, 'DISPATCHED', noteText, deptId, {
      assignedTeam: teamInfo,
    });
  }

  async rejectEmergency(emergencyId, deptId, rejectionReason) {
    return this.updateEmergencyStatus(
      emergencyId,
      'REJECTED',
      `Incident rejected by ${String(deptId || 'department').toUpperCase()}: ${rejectionReason}`,
      deptId,
      { rejectionReason }
    );
  }

  async resolveEmergency(
    emergencyId,
    deptId,
    resolutionNotes = 'Incident resolved safely. All units returning to base.'
  ) {
    return this.updateEmergencyStatus(
      emergencyId,
      'RESOLVED',
      `Resolution Log: ${resolutionNotes}`,
      deptId
    );
  }

  async confirmArrival(emergencyId, role = 'user', deptId = null, actorName = '') {
    const emergencies = this.getAllEmergencies();
    const index = emergencies.findIndex(
      (e) => e.emergencyId === emergencyId || e._id === emergencyId || e.backendId === emergencyId
    );
    const emergency = index >= 0 ? emergencies[index] : { emergencyId, primaryDepartment: deptId || 'police' };
    const targetBackendId = emergency.backendId || emergency._id || emergency.emergencyId || emergencyId;

    let backendUpdated = null;
    if (targetBackendId) {
      try {
        backendUpdated = await sosApi.confirmArrival(targetBackendId, {
          role,
          deptId: deptId || emergency.primaryDepartment,
          actorName,
        });
      } catch (err) {
        console.warn('Backend POST arrive error (updating locally):', err);
      }
    }

    if (backendUpdated) {
      const mergedItem = {
        ...emergency,
        ...backendUpdated,
        assignedTeam: backendUpdated.assignedTeam || emergency.assignedTeam,
        coordinationStatus: {
          ...(emergency.coordinationStatus || {}),
          ...(backendUpdated.coordinationStatus || {}),
        },
        timeline:
          (backendUpdated.timeline?.length || 0) >= (emergency.timeline?.length || 0)
            ? backendUpdated.timeline
            : emergency.timeline,
      };
      if (index >= 0) emergencies[index] = mergedItem;
      else emergencies.unshift(mergedItem);
      this.saveAll(emergencies, true);
      if (mergedItem.status === 'RESOLVED') audioAlerts.playSuccessTone();
      return mergedItem;
    }

    if (index === -1) return null;

    const now = new Date();
    const nowIso = now.toISOString();
    const prevArrival = emergency.arrivalConfirmation || {};
    const nextArrival = {
      staffArrived: role === 'staff' ? true : Boolean(prevArrival.staffArrived),
      staffArrivedAt: role === 'staff' ? prevArrival.staffArrivedAt || nowIso : prevArrival.staffArrivedAt || null,
      staffArrivedBy: role === 'staff' ? prevArrival.staffArrivedBy || actorName || 'Staff' : prevArrival.staffArrivedBy || '',
      userArrived: role === 'user' ? true : Boolean(prevArrival.userArrived),
      userArrivedAt: role === 'user' ? prevArrival.userArrivedAt || nowIso : prevArrival.userArrivedAt || null,
      userArrivedBy: role === 'user' ? prevArrival.userArrivedBy || actorName || 'Citizen' : prevArrival.userArrivedBy || '',
      completedAt: null,
    };

    const bothConfirmed = nextArrival.staffArrived && nextArrival.userArrived;
    if (bothConfirmed) {
      nextArrival.completedAt = nowIso;
      emergency.status = 'RESOLVED';
    } else if (role === 'staff' && !['ARRIVED', 'RESOLVED', 'CLOSED'].includes(String(emergency.status || '').toUpperCase())) {
      emergency.status = 'ARRIVED';
    }

    emergency.arrivalConfirmation = nextArrival;
    if (!emergency.timeline) emergency.timeline = [];
    emergency.timeline.push({
      status: bothConfirmed ? 'RESOLVED' : role === 'staff' ? 'ARRIVED' : emergency.status,
      time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      deptId: deptId || emergency.primaryDepartment,
      note: bothConfirmed
        ? '✅ Both Staff and User confirmed arrival — Arrived chain complete. SOS is Done!'
        : role === 'staff'
        ? '📍 Staff confirmed arrival. Waiting for Citizen to press Arrived.'
        : '📍 Citizen confirmed help arrived. Waiting for Staff to press Arrived.',
    });

    emergencies[index] = emergency;
    this.saveAll(emergencies);
    if (bothConfirmed) audioAlerts.playSuccessTone();
    return emergency;
  }

  async submitRating(emergencyId, { rescueTeamRating, websiteRating, comment = '', submittedBy = '' }) {
    const emergencies = this.getAllEmergencies();
    const index = emergencies.findIndex(
      (e) => e.emergencyId === emergencyId || e._id === emergencyId || e.backendId === emergencyId
    );
    const emergency = index >= 0 ? emergencies[index] : { emergencyId };
    const targetBackendId = emergency.backendId || emergency._id || emergency.emergencyId || emergencyId;

    let backendUpdated = null;
    if (targetBackendId) {
      try {
        backendUpdated = await sosApi.submitRating(targetBackendId, {
          rescueTeamRating,
          websiteRating,
          comment,
          submittedBy,
        });
      } catch (err) {
        console.warn('Backend POST rating error (saving locally):', err);
      }
    }

    if (backendUpdated) {
      const mergedItem = {
        ...emergency,
        ...backendUpdated,
        assignedTeam: backendUpdated.assignedTeam || emergency.assignedTeam,
        timeline:
          (backendUpdated.timeline?.length || 0) >= (emergency.timeline?.length || 0)
            ? backendUpdated.timeline
            : emergency.timeline,
      };
      if (index >= 0) emergencies[index] = mergedItem;
      else emergencies.unshift(mergedItem);
      this.saveAll(emergencies, true);
      audioAlerts.playSuccessTone();
      return mergedItem;
    }

    if (index === -1) return null;

    const now = new Date();
    emergency.feedback = {
      rescueTeamRating: Number(rescueTeamRating),
      websiteRating: Number(websiteRating),
      comment: comment || '',
      submittedAt: now.toISOString(),
      submittedBy: submittedBy || emergency.user?.name || 'Citizen',
    };
    if (!emergency.timeline) emergency.timeline = [];
    emergency.timeline.push({
      status: 'RATED',
      time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      deptId: emergency.primaryDepartment,
      note: `⭐ Feedback submitted: Rescue Team ${rescueTeamRating}/5 ★, Website ${websiteRating}/5 ★`,
    });

    emergencies[index] = emergency;
    this.saveAll(emergencies);
    audioAlerts.playSuccessTone();
    return emergency;
  }

  async cancelEmergency(emergencyId) {
    const emergencies = this.getAllEmergencies();
    const emergency = emergencies.find(
      (e) => e.emergencyId === emergencyId || e._id === emergencyId || e.backendId === emergencyId
    );
    const targetBackendId = emergency?.backendId || emergency?._id;

    if (targetBackendId && /^[0-9a-fA-F]{24}$/.test(targetBackendId)) {
      try {
        await sosApi.cancelSOS(targetBackendId);
      } catch (err) {
        console.warn('Backend DELETE /sos/:id error:', err);
      }
    }

    return this.updateEmergencyStatus(emergencyId, 'CANCELLED', 'Emergency cancelled by citizen/operator.');
  }

  async requestAdditionalDepartment(emergencyId, newDeptId) {
    const emergencies = this.getAllEmergencies();
    const index = emergencies.findIndex(
      (e) => e.emergencyId === emergencyId || e._id === emergencyId || e.backendId === emergencyId
    );
    if (index === -1) return null;

    const emergency = emergencies[index];
    if (!emergency.additionalDepartments) emergency.additionalDepartments = [];

    if (!emergency.additionalDepartments.includes(newDeptId)) {
      emergency.additionalDepartments.push(newDeptId);
      if (!emergency.coordinationStatus) emergency.coordinationStatus = {};
      emergency.coordinationStatus[newDeptId] = {
        status: 'PENDING_COORDINATION',
        unit: 'Pending Assignment',
      };

      const now = new Date();
      emergency.timeline.push({
        status: 'COORDINATION_REQUESTED',
        time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        deptId: newDeptId,
        note: `Additional assistance requested for ${newDeptId.toUpperCase()}.`,
      });

      emergencies[index] = emergency;
      this.saveAll(emergencies);
      audioAlerts.playSOSAlert();

      const targetId = emergency.backendId || emergency._id || emergency.emergencyId;
      if (targetId) {
        sosApi.linkDepartment(targetId, newDeptId).catch(() => {});
      }
    }
    return emergency;
  }

  getActiveEmergencyId() {
    return localStorage.getItem('rescue_ai_active_emergency_id') || 'RA-2026-000184';
  }

  setActiveEmergencyId(id) {
    localStorage.setItem('rescue_ai_active_emergency_id', id);
  }

  getCurrentUser() {
    const u = localStorage.getItem(USER_KEY);
    return u
      ? JSON.parse(u)
      : {
          name: 'Sourhik Chatterjee',
          phone: '+91 98301 23456',
          email: 'sourhik.rescue@demo.org',
          country: 'India',
          state: 'West Bengal',
          city: 'Kolkata',
          area: '',
          bloodGroup: 'O+',
          allergies: 'None reported',
          medicalConditions: 'None reported',
          medicalNotes: 'No known drug allergies. Contact ICE immediately.',
          avatarUrl: '',
          emergencyContact: '+91 98300 98765 (Father)',
          address: 'Uttarpara, Kolkata, West Bengal',
          emergencyContacts: [
            {
              id: 'cnt-default-1',
              name: 'Subrata Chatterjee',
              phone: '+91 98300 98765',
              relationship: 'Father',
              isPrimary: true,
            },
            {
              id: 'cnt-default-2',
              name: 'National Emergency 112',
              phone: '112',
              relationship: 'Unified Helpline',
              isPrimary: false,
            },
          ],
        };
  }

  saveCurrentUser(user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  getActiveDepartment() {
    return localStorage.getItem(ACTIVE_DEPT_KEY) || 'fire';
  }

  setActiveDepartment(deptId) {
    localStorage.setItem(ACTIVE_DEPT_KEY, deptId);
    window.dispatchEvent(new CustomEvent('rescue_ai_dept_change', { detail: deptId }));
  }

  resetDemoData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_EMERGENCIES));
    this.notifyListeners(INITIAL_EMERGENCIES);
  }
}

export const emergencyService = new EmergencyService();
