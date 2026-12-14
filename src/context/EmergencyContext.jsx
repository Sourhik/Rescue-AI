import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { emergencyService } from '../services/emergencyService';
import { audioAlerts } from '../services/audioAlertService';
import { getDepartmentById } from '../data/departments';
import { sosApi } from '../services/api/sosApi';
import { notificationsApi } from '../services/api/authApi';
import { socketService } from '../services/api/socketClient';

const EmergencyContext = createContext();

export const EmergencyProvider = ({ children }) => {
  const [emergencies, setEmergencies] = useState(() => emergencyService.getAllEmergencies());
  const [activeDepartment, setActiveDepartmentState] = useState(() => emergencyService.getActiveDepartment());
  const [currentUser, setCurrentUserState] = useState(() => emergencyService.getCurrentUser());

  const setCurrentUser = useCallback((updater) => {
    setCurrentUserState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      emergencyService.saveCurrentUser(next);
      return next;
    });
  }, []);
  const [activeEmergencyId, setActiveEmergencyIdState] = useState(() => emergencyService.getActiveEmergencyId());
  const [audioMuted, setAudioMuted] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [backendStatus, setBackendStatus] = useState('checking'); // 'connected' | 'offline' | 'checking'
  const [notifications, setNotifications] = useState([]);

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await notificationsApi.list();
      if (Array.isArray(res?.data)) setNotifications(res.data);
    } catch {}
  }, []);

  const checkConnection = useCallback(async () => {
    try {
      const health = await sosApi.checkHealth();
      setBackendStatus(health.online ? 'connected' : 'offline');
    } catch {
      setBackendStatus('offline');
    }
  }, []);

  // Subscribe to service updates & check backend connection
  useEffect(() => {
    checkConnection();
    refreshNotifications();
    const interval = setInterval(checkConnection, 10000);

    const unsubscribe = emergencyService.subscribe((updatedEmergencies) => {
      setEmergencies([...updatedEmergencies]);
    });

    const unsubSocket = socketService.subscribe((event) => {
      if (event === 'notification_created' || event === 'sos_created' || event === 'sos_status_changed') {
        refreshNotifications();
      }
    });

    const handleDeptChange = (e) => {
      setActiveDepartmentState(e.detail);
    };

    window.addEventListener('rescue_ai_dept_change', handleDeptChange);

    return () => {
      clearInterval(interval);
      unsubscribe();
      unsubSocket();
      window.removeEventListener('rescue_ai_dept_change', handleDeptChange);
    };
  }, [checkConnection, refreshNotifications]);

  const addToast = (toast) => {
    const id = Date.now() + Math.random();
    const newToast = { id, ...toast };
    setToasts((prev) => [newToast, ...prev.slice(0, 4)]);
    setTimeout(() => {
      removeToast(id);
    }, toast.duration || 6000);
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const setActiveDepartment = (deptId) => {
    emergencyService.setActiveDepartment(deptId);
    setActiveDepartmentState(deptId);
  };

  const setActiveEmergencyId = (id) => {
    emergencyService.setActiveEmergencyId(id);
    setActiveEmergencyIdState(id);
  };

  const toggleAudio = () => {
    const muted = audioAlerts.toggleMute();
    setAudioMuted(muted);
    addToast({
      title: muted ? 'Audio Muted' : 'Audio Enabled',
      message: muted ? 'Emergency siren beeps are muted.' : 'Emergency sound alerts active.',
      type: 'info',
      duration: 3000,
    });
  };

  const createEmergency = async (formData) => {
    const created = await emergencyService.createEmergency(formData);
    const emergencyId = created.emergencyId || created._id;
    setActiveEmergencyId(emergencyId);

    const primaryDept = getDepartmentById(created.primaryDepartment);
    const isCritical = ['SOS', 'CRITICAL'].includes(String(created.priority || '').toUpperCase());
    addToast({
      title: isCritical ? '🚨 SOS BROADCAST ACTIVE' : '🟠 Emergency Dispatched',
      message: `Alert transmitted to ${primaryDept.name} (${emergencyId})`,
      type: isCritical ? 'sos' : 'warning',
      duration: 8000,
    });

    return created;
  };

  const updateStatus = async (id, status, note, deptId) => {
    const updated = await emergencyService.updateEmergencyStatus(id, status, note, deptId);
    if (updated) {
      addToast({
        title: `Status: ${status}`,
        message: `Incident ${id} updated to ${status}.`,
        type: 'info',
      });
    }
    return updated;
  };

  const acceptEmergency = async (id, deptId, officer) => {
    const updated = await emergencyService.acceptEmergency(id, deptId, officer);
    addToast({
      title: 'Incident Accepted',
      message: `Emergency ${id} accepted by ${deptId.toUpperCase()} Unit.`,
      type: 'success',
    });
    return updated;
  };

  const dispatchTeam = async (id, deptId, team, note = '') => {
    const updated = await emergencyService.dispatchTeam(id, deptId, team, note);
    addToast({
      title: '🚨 Unit Dispatched!',
      message: `${team?.name || 'Emergency Team'} is en route for incident ${id}.`,
      type: 'sos',
    });
    return updated;
  };

  const rejectEmergency = async (id, deptId, reason) => {
    const updated = await emergencyService.rejectEmergency(id, deptId, reason);
    addToast({
      title: 'Incident Rejected',
      message: `Incident ${id} rejected with reason recorded.`,
      type: 'warning',
    });
    return updated;
  };

  const markNotificationRead = async (notifId) => {
    try {
      await notificationsApi.markRead(notifId);
      refreshNotifications();
    } catch {}
  };

  const markAllNotificationsRead = async () => {
    try {
      await notificationsApi.markAllRead();
      refreshNotifications();
    } catch {}
  };

  const assignTeam = async (id, deptId, team) => {
    const updated = await emergencyService.assignTeam(id, deptId, team);
    addToast({
      title: 'Team Assigned',
      message: `${team.name} assigned to incident ${id}.`,
      type: 'info',
    });
    return updated;
  };

  const resolveEmergency = async (id, deptId, notes) => {
    const updated = await emergencyService.resolveEmergency(id, deptId, notes);
    addToast({
      title: '✅ Emergency Resolved',
      message: `Incident ${id} safely closed.`,
      type: 'success',
    });
    return updated;
  };

  const confirmArrival = async (id, actorSide = 'user', deptId = null, actorName = '') => {
    const updated = await emergencyService.confirmArrival(id, actorSide, deptId, actorName);
    const bothDone =
      updated?.arrivalConfirmation?.staffArrived && updated?.arrivalConfirmation?.userArrived;
    addToast({
      title: bothDone ? '✅ Arrived Chain Complete — SOS Done!' : '📍 Arrival Confirmed',
      message: bothDone
        ? `Both Staff and Citizen confirmed arrival for ${id}. Please rate your rescue experience.`
        : actorSide === 'staff'
        ? `Staff marked arrived for ${id}. Waiting for citizen confirmation.`
        : `You confirmed help arrived for ${id}. Waiting for staff confirmation.`,
      type: bothDone ? 'success' : 'info',
    });
    return updated;
  };

  const submitRating = async (id, ratingPayload) => {
    const updated = await emergencyService.submitRating(id, ratingPayload);
    addToast({
      title: '⭐ Thank You for Your Rating!',
      message: `Saved ${ratingPayload.rescueTeamRating}/5 for Rescue Team & ${ratingPayload.websiteRating}/5 for Website.`,
      type: 'success',
    });
    return updated;
  };

  const cancelEmergency = async (id) => {
    const updated = await emergencyService.cancelEmergency(id);
    addToast({
      title: 'Emergency Cancelled',
      message: `Incident ${id} marked cancelled.`,
      type: 'warning',
    });
    return updated;
  };

  const requestAdditionalDepartment = async (id, newDeptId) => {
    const dept = getDepartmentById(newDeptId);
    const updated = await emergencyService.requestAdditionalDepartment(id, newDeptId);
    addToast({
      title: `Additional Unit Requested`,
      message: `Linked alert sent to ${dept.name} for incident ${id}.`,
      type: 'warning',
    });
    return updated;
  };

  const resetDemoData = () => {
    emergencyService.resetDemoData();
    addToast({
      title: 'Demo Data Reset',
      message: 'Initial emergencies & test cases restored.',
      type: 'info',
    });
  };

  return (
    <EmergencyContext.Provider
      value={{
        emergencies,
        activeDepartment,
        setActiveDepartment,
        currentUser,
        setCurrentUser,
        activeEmergencyId,
        setActiveEmergencyId,
        audioMuted,
        toggleAudio,
        toasts,
        addToast,
        removeToast,
        backendStatus,
        checkConnection,
        notifications,
        refreshNotifications,
        markNotificationRead,
        markAllNotificationsRead,
        createEmergency,
        updateStatus,
        acceptEmergency,
        rejectEmergency,
        dispatchTeam,
        assignTeam,
        resolveEmergency,
        confirmArrival,
        submitRating,
        cancelEmergency,
        requestAdditionalDepartment,
        resetDemoData,
        syncNow: () => emergencyService.syncWithBackend(true),
      }}
    >
      {children}
    </EmergencyContext.Provider>
  );
};

export const useEmergency = () => {
  const context = useContext(EmergencyContext);
  if (!context) {
    throw new Error('useEmergency must be used within an EmergencyProvider');
  }
  return context;
};
