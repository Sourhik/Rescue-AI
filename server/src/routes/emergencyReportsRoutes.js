import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { EmergencyReport } from '../models/EmergencyReport.js';
import { User } from '../models/User.js';
import { IncidentUpdate } from '../models/IncidentUpdate.js';
import { Notification } from '../models/Notification.js';
import { getDatabaseStatus } from '../config/db.js';
import { parseCoordinatePair } from '../middleware/validate.js';
import { authenticateJWT, optionalAuth } from '../middleware/auth.js';
import { demoStore } from '../services/demoStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.resolve(__dirname, '../../uploads');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}-${safeName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024, files: 5 },
});

const mapDepartmentToBackendEnum = (deptId = '') => {
  const id = String(deptId).toLowerCase().trim();
  if (['police', 'traffic', 'women', 'child'].includes(id)) return 'POLICE';
  if (['fire', 'disaster', 'electricity', 'gas'].includes(id)) return 'FIRE';
  return 'AMBULANCE';
};

const generateEmergencyId = () => {
  const year = new Date().getFullYear();
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `RA-${year}-${rand}`;
};

const findReportInMongo = async (id) => {
  if (mongoose.Types.ObjectId.isValid(id)) {
    const byObjectId = await EmergencyReport.findById(id);
    if (byObjectId) return byObjectId;
  }
  return EmergencyReport.findOne({ emergencyId: id });
};

const findReportInDemo = (id) =>
  demoStore.incidents.find((r) => r._id === id || r.emergencyId === id) || null;

const createAndEmitNotification = async (io, payload) => {
  const notifObj = {
    notificationId: `NOTIF-${Date.now()}-${Math.round(Math.random() * 1000)}`,
    type: payload.type,
    title: payload.title,
    message: payload.message,
    emergencyId: payload.emergencyId || '',
    targetRole: payload.targetRole || 'all',
    targetUserId: payload.targetUserId || '',
    targetDepartments: payload.targetDepartments || [],
    readBy: [],
    channels: { inApp: true, emailQueued: false, smsQueued: false },
    createdAt: new Date().toISOString(),
  };

  const db = getDatabaseStatus();
  if (db.connected) {
    try {
      const saved = await Notification.create(notifObj);
      if (io) io.emit('notification_created', saved);
      return saved;
    } catch {}
  } else {
    const demoNotif = { _id: `demo-notif-${Date.now()}`, ...notifObj };
    demoStore.notifications.unshift(demoNotif);
    if (io) io.emit('notification_created', demoNotif);
    return demoNotif;
  }
  return null;
};

const recordIncidentUpdate = async ({
  emergencyId,
  incidentRef = null,
  status,
  departmentId = '',
  actorName = 'System',
  actorRole = 'system',
  note = '',
  assignedTeam = null,
  rejectionReason = '',
}) => {
  const db = getDatabaseStatus();
  if (db.connected) {
    try {
      await IncidentUpdate.create({
        emergencyId,
        incidentRef,
        status,
        departmentId,
        actorName,
        actorRole,
        note,
        assignedTeam,
        rejectionReason,
      });
    } catch {}
  } else {
    demoStore.updates.unshift({
      _id: `demo-upd-${Date.now()}`,
      emergencyId,
      status,
      departmentId,
      actorName,
      actorRole,
      note,
      assignedTeam,
      rejectionReason,
      createdAt: new Date().toISOString(),
    });
  }
};

export const createEmergencyReportsRouter = (io) => {
  const router = express.Router();

  /**
   * POST /api/emergency-reports (and POST /sos)
   * Requires authenticated user (login or registration). Creates ONE unique Incident ID.
   */
  router.post('/', authenticateJWT, async (req, res, next) => {
    try {
      const body = req.body || {};
      const parsedCoords = parseCoordinatePair(
        body.gpsLatitude ?? body.latitude,
        body.gpsLongitude ?? body.longitude
      );

      if (!parsedCoords.valid) {
        return res.status(400).json({ success: false, message: parsedCoords.error });
      }

      const selectedDepartment = (
        body.selectedDepartment ||
        body.primaryDepartment ||
        (Array.isArray(body.departments) ? body.departments[0] : null) ||
        'police'
      )
        .toString()
        .toLowerCase();

      const rawAdditional = Array.isArray(body.additionalDepartmentSupport)
        ? body.additionalDepartmentSupport
        : Array.isArray(body.additionalDepartments)
        ? body.additionalDepartments
        : [];

      const additionalDepts = Array.from(
        new Set(rawAdditional.map((d) => String(d).toLowerCase()).filter((d) => d !== selectedDepartment))
      );

      const enumDepartments =
        Array.isArray(body.departments) && body.departments.length > 0
          ? body.departments.map((d) => String(d).toUpperCase())
          : Array.from(
              new Set([
                mapDepartmentToBackendEnum(selectedDepartment),
                ...additionalDepts.map(mapDepartmentToBackendEnum),
              ])
            );

      const emergencyType = body.emergencyType || 'OTHER';
      const backendEmergencyType = ['ACCIDENT', 'MEDICAL', 'FIRE', 'CRIME', 'OTHER'].includes(
        String(emergencyType).toUpperCase()
      )
        ? String(emergencyType).toUpperCase()
        : 'OTHER';

      const medicalSupportRequired =
        typeof body.medicalSupportRequired === 'boolean'
          ? body.medicalSupportRequired
          : ['medical', 'ambulance'].includes(selectedDepartment) ||
            additionalDepts.some((d) => ['medical', 'ambulance'].includes(d)) ||
            enumDepartments.includes('AMBULANCE');

      const now = new Date();
      const sosDate = now.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const sosTime = now.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      const emergencyId = body.emergencyId || generateEmergencyId();
      const allInvolvedDepts = [selectedDepartment, ...additionalDepts];

      const departmentStatuses = {};
      allInvolvedDepts.forEach((d) => {
        departmentStatuses[d] = { status: 'SOS_RECEIVED', unit: 'Pending Assignment' };
      });

      const db = getDatabaseStatus();
      let authAccount = null;
      if (req.auth?.sub) {
        if (db.connected && mongoose.Types.ObjectId.isValid(req.auth.sub)) {
          authAccount = await User.findById(req.auth.sub).lean().catch(() => null);
        } else if (!db.connected) {
          authAccount = demoStore.users.find((u) => String(u._id) === String(req.auth.sub)) || null;
        }
      }

      const resolvedUserName =
        body.userName || body.name || authAccount?.fullName || req.auth?.fullName || 'Citizen Caller';
      const resolvedUserEmail =
        body.userEmail || body.email || authAccount?.email || req.auth?.email || '';
      const resolvedPhone =
        body.phoneNumber || body.userPhone || body.phone || authAccount?.phoneNumber || '';

      const docPayload = {
        emergencyId,
        userId: req.auth?.sub || (body.userId ? String(body.userId) : 'anonymous'),
        userRef: db.connected && req.auth?.sub && mongoose.Types.ObjectId.isValid(req.auth.sub) ? req.auth.sub : null,
        userName: resolvedUserName,
        userEmail: resolvedUserEmail,
        phoneNumber: resolvedPhone,
        sosDate,
        sosTime,
        emergencyType,
        backendEmergencyType,
        emergencyDescription:
          body.emergencyDescription ||
          body.description ||
          'Emergency assistance requested via Rescue AI.',
        gpsLatitude: parsedCoords.lat,
        gpsLongitude: parsedCoords.lng,
        latitude: parsedCoords.lat,
        longitude: parsedCoords.lng,
        locationAccuracy: body.locationAccuracy ? Number(body.locationAccuracy) : null,
        locationAddress: body.locationAddress || '',
        address: body.address || {
          country: body.country || '',
          state: body.state || '',
          city: body.city || '',
          area: body.area || '',
          landmark: body.landmark || '',
        },
        selectedDepartment,
        departments: enumDepartments,
        medicalSupportRequired,
        additionalDepartmentSupport: additionalDepts,
        priority: body.priority || 'SOS',
        aiAnalysis: body.aiAnalysis || null,
        uploadedMediaUrls: Array.isArray(body.uploadedMediaUrls) ? body.uploadedMediaUrls : [],
        attachments: [],
        reportStatus: 'SOS_RECEIVED',
        status: 'SOS_RECEIVED',
        assignedTeam: null,
        departmentStatuses,
        isSimulatedDemo: true,
        arrivalConfirmation: {
          staffArrived: false,
          staffArrivedAt: null,
          staffArrivedBy: '',
          userArrived: false,
          userArrivedAt: null,
          userArrivedBy: '',
          completedAt: null,
        },
        feedback: {
          rescueTeamRating: null,
          websiteRating: null,
          comment: '',
          submittedAt: null,
          submittedBy: '',
        },
        timeline: [
          {
            status: 'SOS_RECEIVED',
            time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            deptId: selectedDepartment,
            note: `[DEMO DISPATCH] Incident ${emergencyId} created with GPS coordinates and routed to ${allInvolvedDepts
              .map((d) => d.toUpperCase())
              .join(', ')}.`,
          },
        ],
      };

      let savedReport = null;

      if (db.connected) {
        const existing = await EmergencyReport.findOne({ emergencyId });
        if (existing) {
          return res.status(200).json({ success: true, duplicatePrevented: true, data: existing });
        }
        savedReport = await EmergencyReport.create(docPayload);
      } else {
        const existingDemo = demoStore.incidents.find((i) => i.emergencyId === emergencyId);
        if (existingDemo) {
          return res.status(200).json({ success: true, duplicatePrevented: true, data: existingDemo });
        }
        savedReport = {
          _id: `demo-inc-${Date.now()}`,
          ...docPayload,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        };
        demoStore.incidents.unshift(savedReport);
      }

      await recordIncidentUpdate({
        emergencyId,
        incidentRef: db.connected ? savedReport._id : null,
        status: 'SOS_RECEIVED',
        departmentId: selectedDepartment,
        actorName: docPayload.userName,
        actorRole: 'user',
        note: docPayload.emergencyDescription,
      });

      await createAndEmitNotification(io, {
        type: 'NEW_EMERGENCY',
        title: `New ${docPayload.priority} Incident (${emergencyId})`,
        message: `${docPayload.emergencyType} reported by ${docPayload.userName}. Agencies: ${allInvolvedDepts.join(', ')}.`,
        emergencyId,
        targetRole: 'all',
        targetUserId: docPayload.userId,
        targetDepartments: allInvolvedDepts,
      });

      if (io) {
        io.emit('sos_created', savedReport);
        io.emit('new_sos', savedReport);
      }

      return res.status(201).json({
        success: true,
        storageMode: db.connected ? 'mongodb-atlas' : 'demo-memory',
        data: savedReport,
      });
    } catch (err) {
      return next(err);
    }
  });

  /**
   * GET /api/emergency-reports (and GET /sos)
   * Logged-in citizens (role === 'user') only receive their own SOS reports.
   */
  router.get('/', optionalAuth, async (req, res, next) => {
    try {
      const db = getDatabaseStatus();
      const citizenOnlyId = req.auth?.role === 'user' ? String(req.auth.sub || '') : null;

      if (db.connected) {
        const filter = {};
        if (req.query.status) filter.reportStatus = String(req.query.status).toUpperCase();
        if (citizenOnlyId) filter.userId = citizenOnlyId;
        else if (req.query.userId) filter.userId = String(req.query.userId);
        if (req.query.department) {
          const deptParam = String(req.query.department);
          filter.$or = [
            { selectedDepartment: deptParam.toLowerCase() },
            { additionalDepartmentSupport: deptParam.toLowerCase() },
            { departments: deptParam.toUpperCase() },
          ];
        }
        const reports = await EmergencyReport.find(filter).sort({ createdAt: -1 }).limit(100);
        return res.json({ success: true, count: reports.length, data: reports });
      }

      let list = [...demoStore.incidents].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
      if (req.query.status) {
        const st = String(req.query.status).toUpperCase();
        list = list.filter((i) => i.reportStatus === st);
      }
      if (citizenOnlyId) {
        list = list.filter((i) => String(i.userId || '') === citizenOnlyId);
      } else if (req.query.userId) {
        list = list.filter((i) => i.userId === String(req.query.userId));
      }
      if (req.query.department) {
        const d = String(req.query.department).toLowerCase();
        list = list.filter(
          (i) =>
            i.selectedDepartment === d ||
            (i.additionalDepartmentSupport || []).includes(d) ||
            (i.departments || []).map((x) => x.toLowerCase()).includes(d)
        );
      }
      return res.json({ success: true, count: list.length, data: list });
    } catch (err) {
      return next(err);
    }
  });

  /**
   * GET /api/emergency-reports/:id
   */
  router.get('/:id', optionalAuth, async (req, res, next) => {
    try {
      const db = getDatabaseStatus();
      const report = db.connected
        ? await findReportInMongo(req.params.id)
        : findReportInDemo(req.params.id);

      if (!report) {
        return res.status(404).json({ success: false, message: 'Emergency report not found.' });
      }
      if (req.auth?.role === 'user' && String(report.userId || '') !== String(req.auth.sub || '')) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: you can only view your own SOS status.',
        });
      }
      return res.json({ success: true, data: report });
    } catch (err) {
      return next(err);
    }
  });

  /**
   * PATCH /api/emergency-reports/:id/status
   * Supports Accept, Reject with reason, Assign Team, Status transitions, and Operator notes.
   */
  router.patch('/:id/status', optionalAuth, async (req, res, next) => {
    try {
      const { status, note, deptId, assignedTeam, rejectionReason, actorName } = req.body || {};
      if (!status) {
        return res.status(400).json({ success: false, message: 'status is required.' });
      }

      const normalizedStatus = String(status).toUpperCase().trim();
      if (normalizedStatus === 'REJECTED' && (!rejectionReason || !String(rejectionReason).trim())) {
        return res.status(400).json({
          success: false,
          message: 'A rejectionReason is required when rejecting an incident.',
        });
      }

      const db = getDatabaseStatus();
      const report = db.connected
        ? await findReportInMongo(req.params.id)
        : findReportInDemo(req.params.id);

      if (!report) {
        return res.status(404).json({ success: false, message: 'Emergency report not found.' });
      }

      const actingDept = (deptId || req.auth?.departmentId || report.selectedDepartment).toLowerCase();
      const actor = actorName || req.auth?.fullName || `${actingDept.toUpperCase()} Operator`;

      if (!report.arrivalConfirmation) {
        report.arrivalConfirmation = {
          staffArrived: false,
          staffArrivedAt: null,
          staffArrivedBy: '',
          userArrived: false,
          userArrivedAt: null,
          userArrivedBy: '',
          completedAt: null,
        };
      }

      let finalStatus = normalizedStatus;
      if (normalizedStatus === 'ARRIVED') {
        const nowIso = new Date().toISOString();
        report.arrivalConfirmation.staffArrived = true;
        report.arrivalConfirmation.staffArrivedAt = report.arrivalConfirmation.staffArrivedAt || nowIso;
        report.arrivalConfirmation.staffArrivedBy = report.arrivalConfirmation.staffArrivedBy || actor;
        if (report.arrivalConfirmation.userArrived) {
          report.arrivalConfirmation.completedAt = nowIso;
          finalStatus = 'RESOLVED';
        }
      }

      report.reportStatus = finalStatus;
      report.status = finalStatus;

      if (assignedTeam) {
        report.assignedTeam = assignedTeam;
      }
      if (rejectionReason) {
        report.rejectionReason = String(rejectionReason).trim();
      }

      if (!report.departmentStatuses) report.departmentStatuses = {};
      report.departmentStatuses[actingDept] = {
        status: finalStatus,
        unit: assignedTeam?.name || report.departmentStatuses[actingDept]?.unit || 'Assigned',
        updatedAt: new Date().toISOString(),
      };

      const logNote =
        note ||
        (finalStatus === 'REJECTED'
          ? `Incident rejected by ${actingDept.toUpperCase()}: ${rejectionReason}`
          : normalizedStatus === 'ARRIVED' && finalStatus === 'RESOLVED'
          ? `✅ Both Staff and User confirmed arrival — Arrived chain complete. SOS is Done!`
          : `Status updated to ${finalStatus} by ${actor}`);

      report.timeline.push({
        status: finalStatus,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        deptId: actingDept,
        note: logNote,
      });

      if (db.connected) {
        report.markModified('departmentStatuses');
        report.markModified('arrivalConfirmation');
        await report.save();
      } else {
        report.updatedAt = new Date().toISOString();
      }

      await recordIncidentUpdate({
        emergencyId: report.emergencyId,
        incidentRef: db.connected ? report._id : null,
        status: finalStatus,
        departmentId: actingDept,
        actorName: actor,
        actorRole: req.auth?.role || 'operator',
        note: logNote,
        assignedTeam: assignedTeam || null,
        rejectionReason: rejectionReason || '',
      });

      const notifTypeMap = {
        ACCEPTED: 'INCIDENT_ACCEPTED',
        ACKNOWLEDGED: 'INCIDENT_ACCEPTED',
        TEAM_ASSIGNED: 'TEAM_ASSIGNED',
        ASSIGNED: 'TEAM_ASSIGNED',
        RESOLVED: 'INCIDENT_RESOLVED',
        REJECTED: 'INCIDENT_REJECTED',
      };

      await createAndEmitNotification(io, {
        type: notifTypeMap[finalStatus] || 'STATUS_UPDATE',
        title: `Incident ${report.emergencyId}: ${finalStatus.replace(/_/g, ' ')}`,
        message: logNote,
        emergencyId: report.emergencyId,
        targetRole: 'all',
        targetUserId: report.userId,
        targetDepartments: [report.selectedDepartment, ...(report.additionalDepartmentSupport || [])],
      });

      if (io) {
        io.emit('sos_status_changed', report);
        io.emit('sos_updated', report);
      }

      return res.json({ success: true, data: report });
    } catch (err) {
      return next(err);
    }
  });

  /**
   * POST /api/emergency-reports/:id/arrive
   * Dual arrival confirmation: both Staff and User press Arrive to complete the Arrived chain and finish the SOS.
   */
  router.post('/:id/arrive', optionalAuth, async (req, res, next) => {
    try {
      const { role, deptId, actorName } = req.body || {};
      const actorSide = String(role || (req.auth?.role === 'operator' || req.auth?.role === 'admin' ? 'staff' : 'user'))
        .toLowerCase()
        .trim();

      if (!['staff', 'user'].includes(actorSide)) {
        return res.status(400).json({ success: false, message: "role must be 'staff' or 'user'." });
      }

      const db = getDatabaseStatus();
      const report = db.connected
        ? await findReportInMongo(req.params.id)
        : findReportInDemo(req.params.id);

      if (!report) {
        return res.status(404).json({ success: false, message: 'Emergency report not found.' });
      }

      if (req.auth?.role === 'user' && String(report.userId || '') !== String(req.auth.sub || '')) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: you can only confirm arrival on your own SOS.',
        });
      }

      const currentStatus = String(report.reportStatus || report.status || '').toUpperCase();
      if (['REJECTED', 'CANCELLED'].includes(currentStatus)) {
        return res.status(400).json({
          success: false,
          message: 'Cannot confirm arrival for a rejected or cancelled emergency.',
        });
      }

      if (!report.arrivalConfirmation) {
        report.arrivalConfirmation = {
          staffArrived: false,
          staffArrivedAt: null,
          staffArrivedBy: '',
          userArrived: false,
          userArrivedAt: null,
          userArrivedBy: '',
          completedAt: null,
        };
      }

      const now = new Date();
      const nowIso = now.toISOString();
      const actingDept = (deptId || req.auth?.departmentId || report.selectedDepartment || 'police').toLowerCase();
      const actor =
        actorName ||
        req.auth?.fullName ||
        (actorSide === 'staff' ? `${actingDept.toUpperCase()} Operator` : report.userName || 'Citizen');

      if (actorSide === 'staff') {
        report.arrivalConfirmation.staffArrived = true;
        report.arrivalConfirmation.staffArrivedAt = report.arrivalConfirmation.staffArrivedAt || nowIso;
        report.arrivalConfirmation.staffArrivedBy = report.arrivalConfirmation.staffArrivedBy || actor;
      } else {
        report.arrivalConfirmation.userArrived = true;
        report.arrivalConfirmation.userArrivedAt = report.arrivalConfirmation.userArrivedAt || nowIso;
        report.arrivalConfirmation.userArrivedBy = report.arrivalConfirmation.userArrivedBy || actor;
      }

      const bothConfirmed =
        Boolean(report.arrivalConfirmation.staffArrived) &&
        Boolean(report.arrivalConfirmation.userArrived);

      if (bothConfirmed) {
        report.arrivalConfirmation.completedAt = report.arrivalConfirmation.completedAt || nowIso;
        report.reportStatus = 'RESOLVED';
        report.status = 'RESOLVED';
      } else if (
        actorSide === 'staff' &&
        !['ARRIVED', 'RESOLVED', 'CLOSED'].includes(currentStatus)
      ) {
        report.reportStatus = 'ARRIVED';
        report.status = 'ARRIVED';
      }

      if (!report.departmentStatuses) report.departmentStatuses = {};
      report.departmentStatuses[actingDept] = {
        status: report.reportStatus,
        unit: report.departmentStatuses[actingDept]?.unit || report.assignedTeam?.name || 'Assigned',
        updatedAt: nowIso,
      };

      const logNote = bothConfirmed
        ? '✅ Both Staff and User confirmed arrival — Arrived chain complete. SOS is Done!'
        : actorSide === 'staff'
        ? `📍 Staff (${actor}) confirmed arrival. Waiting for Citizen to press Arrived.`
        : `📍 Citizen (${actor}) confirmed help arrived. Waiting for Staff to press Arrived.`;

      report.timeline.push({
        status: bothConfirmed ? 'RESOLVED' : actorSide === 'staff' ? 'ARRIVED' : report.reportStatus,
        time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        deptId: actingDept,
        note: logNote,
      });

      if (db.connected) {
        report.markModified('arrivalConfirmation');
        report.markModified('departmentStatuses');
        await report.save();
      } else {
        report.updatedAt = nowIso;
      }

      await recordIncidentUpdate({
        emergencyId: report.emergencyId,
        incidentRef: db.connected ? report._id : null,
        status: report.reportStatus,
        departmentId: actingDept,
        actorName: actor,
        actorRole: actorSide === 'staff' ? 'operator' : 'user',
        note: logNote,
      });

      await createAndEmitNotification(io, {
        type: bothConfirmed ? 'INCIDENT_RESOLVED' : 'STATUS_UPDATE',
        title: bothConfirmed
          ? `SOS Done (${report.emergencyId})`
          : `Arrival Update (${report.emergencyId})`,
        message: logNote,
        emergencyId: report.emergencyId,
        targetRole: 'all',
        targetUserId: report.userId,
        targetDepartments: [report.selectedDepartment, ...(report.additionalDepartmentSupport || [])],
      });

      if (io) {
        io.emit('sos_status_changed', report);
        io.emit('sos_updated', report);
      }

      return res.json({ success: true, bothConfirmed, data: report });
    } catch (err) {
      return next(err);
    }
  });

  /**
   * POST /api/emergency-reports/:id/rating
   * Citizen submits star ratings for Rescue Team (1-5) and Website (1-5) after SOS completion.
   */
  router.post('/:id/rating', optionalAuth, async (req, res, next) => {
    try {
      const { rescueTeamRating, websiteRating, comment, submittedBy } = req.body || {};
      const teamStars = Number(rescueTeamRating);
      const siteStars = Number(websiteRating);

      if (
        !Number.isFinite(teamStars) ||
        teamStars < 1 ||
        teamStars > 5 ||
        !Number.isFinite(siteStars) ||
        siteStars < 1 ||
        siteStars > 5
      ) {
        return res.status(400).json({
          success: false,
          message: 'rescueTeamRating and websiteRating must both be between 1 and 5 stars.',
        });
      }

      const db = getDatabaseStatus();
      const report = db.connected
        ? await findReportInMongo(req.params.id)
        : findReportInDemo(req.params.id);

      if (!report) {
        return res.status(404).json({ success: false, message: 'Emergency report not found.' });
      }

      if (req.auth?.role === 'user' && String(report.userId || '') !== String(req.auth.sub || '')) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: you can only rate your own SOS.',
        });
      }

      const now = new Date();
      const nowIso = now.toISOString();
      const cleanComment = comment ? String(comment).trim().slice(0, 500) : '';
      const author = submittedBy || req.auth?.fullName || report.userName || 'Citizen';

      report.feedback = {
        rescueTeamRating: Math.round(teamStars),
        websiteRating: Math.round(siteStars),
        comment: cleanComment,
        submittedAt: nowIso,
        submittedBy: author,
      };

      report.timeline.push({
        status: 'RATED',
        time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        deptId: report.selectedDepartment,
        note: `⭐ Feedback submitted by ${author}: Rescue Team ${Math.round(teamStars)}/5 ★, Website ${Math.round(siteStars)}/5 ★${cleanComment ? ` — "${cleanComment}"` : ''}`,
      });

      if (db.connected) {
        report.markModified('feedback');
        await report.save();
      } else {
        report.updatedAt = nowIso;
      }

      if (io) {
        io.emit('sos_status_changed', report);
        io.emit('sos_updated', report);
      }

      return res.json({ success: true, data: report });
    } catch (err) {
      return next(err);
    }
  });

  /**
   * POST /api/emergency-reports/:id/departments
   * Links an additional department to an existing Incident ID without duplicating the record.
   */
  router.post('/:id/departments', optionalAuth, async (req, res, next) => {
    try {
      const { departmentId } = req.body || {};
      if (!departmentId) {
        return res.status(400).json({ success: false, message: 'departmentId is required.' });
      }
      const newDept = String(departmentId).toLowerCase().trim();

      const db = getDatabaseStatus();
      const report = db.connected
        ? await findReportInMongo(req.params.id)
        : findReportInDemo(req.params.id);

      if (!report) {
        return res.status(404).json({ success: false, message: 'Emergency report not found.' });
      }

      if (
        report.selectedDepartment !== newDept &&
        !(report.additionalDepartmentSupport || []).includes(newDept)
      ) {
        report.additionalDepartmentSupport = [...(report.additionalDepartmentSupport || []), newDept];
        const enumDept = mapDepartmentToBackendEnum(newDept);
        if (!(report.departments || []).includes(enumDept)) {
          report.departments = [...(report.departments || []), enumDept];
        }
        if (!report.departmentStatuses) report.departmentStatuses = {};
        report.departmentStatuses[newDept] = {
          status: 'PENDING_COORDINATION',
          unit: 'Pending Assignment',
        };
        report.timeline.push({
          status: 'COORDINATION_REQUESTED',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          deptId: newDept,
          note: `Multi-agency coordination linked ${newDept.toUpperCase()} to Incident ${report.emergencyId}.`,
        });

        if (db.connected) {
          report.markModified('departmentStatuses');
          await report.save();
        } else {
          report.updatedAt = new Date().toISOString();
        }

        await createAndEmitNotification(io, {
          type: 'NEW_EMERGENCY',
          title: `Co-Dispatch Request (${report.emergencyId})`,
          message: `${newDept.toUpperCase()} unit requested to join ${report.emergencyType}.`,
          emergencyId: report.emergencyId,
          targetRole: 'all',
          targetDepartments: [newDept],
        });

        if (io) io.emit('sos_updated', report);
      }

      return res.json({ success: true, data: report });
    } catch (err) {
      return next(err);
    }
  });

  /**
   * DELETE /api/emergency-reports/:id (soft cancel)
   */
  router.delete('/:id', async (req, res, next) => {
    try {
      const db = getDatabaseStatus();
      const report = db.connected
        ? await findReportInMongo(req.params.id)
        : findReportInDemo(req.params.id);

      if (!report) {
        return res.status(404).json({ success: false, message: 'Emergency report not found.' });
      }

      report.reportStatus = 'CANCELLED';
      report.status = 'CANCELLED';
      report.timeline.push({
        status: 'CANCELLED',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        deptId: report.selectedDepartment,
        note: 'Emergency cancelled by citizen/operator.',
      });

      if (db.connected) {
        await report.save();
      } else {
        report.updatedAt = new Date().toISOString();
      }

      if (io) {
        io.emit('sos_cancelled', report);
        io.emit('sos_updated', report);
      }

      return res.json({ success: true, data: report });
    } catch (err) {
      return next(err);
    }
  });

  /**
   * POST /api/emergency-reports/:id/attachments (and POST /sos/:id/attachments)
   */
  router.post('/:id/attachments', upload.array('files', 5), async (req, res, next) => {
    try {
      const db = getDatabaseStatus();
      const report = db.connected
        ? await findReportInMongo(req.params.id)
        : findReportInDemo(req.params.id);

      if (!report) {
        return res.status(404).json({ success: false, message: 'Emergency report not found.' });
      }

      const files = req.files || [];
      const newAttachments = files.map((f) => {
        const url = `/uploads/${f.filename}`;
        return {
          url,
          type: f.mimetype.startsWith('video/') ? 'video' : 'image',
          originalName: f.originalname,
          mimeType: f.mimetype,
          size: f.size,
        };
      });

      report.attachments.push(...newAttachments);
      report.uploadedMediaUrls.push(...newAttachments.map((a) => a.url));

      if (db.connected) {
        await report.save();
      } else {
        report.updatedAt = new Date().toISOString();
      }

      if (io) {
        io.emit('sos_updated', report);
      }

      return res.json({ success: true, data: report });
    } catch (err) {
      return next(err);
    }
  });

  return router;
};
