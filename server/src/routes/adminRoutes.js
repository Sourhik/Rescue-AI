import express from 'express';
import { User } from '../models/User.js';
import { Department } from '../models/Department.js';
import { DepartmentOperator } from '../models/DepartmentOperator.js';
import { EmergencyReport } from '../models/EmergencyReport.js';
import { getDatabaseStatus } from '../config/db.js';
import { authenticateJWT, requireRole } from '../middleware/auth.js';
import { DEPARTMENTS_SEED } from '../seed/seedData.js';
import { demoStore } from '../services/demoStore.js';

const router = express.Router();

// Protect all administrator routes
router.use(authenticateJWT, requireRole('admin'));

/**
 * GET /api/admin/overview
 */
router.get('/overview', async (_req, res, next) => {
  try {
    const db = getDatabaseStatus();

    if (db.connected) {
      const [usersCount, operatorsCount, incidents, departments] = await Promise.all([
        User.countDocuments({ role: 'user' }),
        DepartmentOperator.countDocuments({}),
        EmergencyReport.find({}).sort({ createdAt: -1 }).limit(200),
        Department.find({}).sort({ departmentName: 1 }),
      ]);

      const activeStatuses = ['RESOLVED', 'CLOSED', 'CANCELLED'];
      const activeIncidents = incidents.filter((i) => !activeStatuses.includes(i.reportStatus));
      const resolvedIncidents = incidents.filter((i) => i.reportStatus === 'RESOLVED');
      const criticalIncidents = incidents.filter((i) =>
        ['SOS', 'Critical'].includes(i.priority)
      );

      const deptBreakdown = DEPARTMENTS_SEED.map((d) => ({
        departmentId: d.departmentId,
        departmentName: d.departmentName,
        color: d.color,
        count: incidents.filter(
          (i) =>
            i.selectedDepartment === d.departmentId ||
            (i.additionalDepartmentSupport || []).includes(d.departmentId)
        ).length,
      }));

      return res.json({
        success: true,
        storageMode: 'mongodb-atlas',
        data: {
          totals: {
            users: usersCount,
            operators: operatorsCount,
            departments: departments.length || DEPARTMENTS_SEED.length,
            incidents: incidents.length,
            activeIncidents: activeIncidents.length,
            resolvedIncidents: resolvedIncidents.length,
            criticalIncidents: criticalIncidents.length,
          },
          departmentBreakdown: deptBreakdown,
        },
      });
    }

    const incidents = demoStore.incidents;
    const closedStatuses = ['RESOLVED', 'CLOSED', 'CANCELLED'];
    const activeIncidents = incidents.filter((i) => !closedStatuses.includes(i.reportStatus));
    const resolvedIncidents = incidents.filter((i) => i.reportStatus === 'RESOLVED');
    const criticalIncidents = incidents.filter((i) => ['SOS', 'Critical'].includes(i.priority));

    const deptBreakdown = DEPARTMENTS_SEED.map((d) => ({
      departmentId: d.departmentId,
      departmentName: d.departmentName,
      color: d.color,
      count: incidents.filter(
        (i) =>
          i.selectedDepartment === d.departmentId ||
          (i.additionalDepartmentSupport || []).includes(d.departmentId)
      ).length,
    }));

    return res.json({
      success: true,
      storageMode: 'demo-memory',
      data: {
        totals: {
          users: demoStore.users.filter((u) => u.role === 'user').length,
          operators: demoStore.operators.length,
          departments: DEPARTMENTS_SEED.length,
          incidents: incidents.length,
          activeIncidents: activeIncidents.length,
          resolvedIncidents: resolvedIncidents.length,
          criticalIncidents: criticalIncidents.length,
        },
        departmentBreakdown: deptBreakdown,
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/admin/users
 */
router.get('/users', async (_req, res, next) => {
  try {
    const db = getDatabaseStatus();
    if (db.connected) {
      const users = await User.find({}).sort({ createdAt: -1 });
      return res.json({ success: true, data: users });
    }
    const safeUsers = demoStore.users.map(({ passwordHash: _p, ...rest }) => rest);
    return res.json({ success: true, data: safeUsers });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/admin/users/:id/toggle
 */
router.patch('/users/:id/toggle', async (req, res, next) => {
  try {
    const db = getDatabaseStatus();
    if (db.connected) {
      const user = await User.findById(req.params.id);
      if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
      user.isActive = !user.isActive;
      await user.save();
      return res.json({ success: true, data: user });
    }
    const user = demoStore.users.find((u) => u._id === req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    user.isActive = !user.isActive;
    const { passwordHash: _p, ...safe } = user;
    return res.json({ success: true, data: safe });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/admin/operators
 */
router.get('/operators', async (_req, res, next) => {
  try {
    const db = getDatabaseStatus();
    if (db.connected) {
      const ops = await DepartmentOperator.find({}).sort({ departmentId: 1 });
      return res.json({ success: true, data: ops });
    }
    const safeOps = demoStore.operators.map(({ passwordHash: _p, ...rest }) => rest);
    return res.json({ success: true, data: safeOps });
  } catch (err) {
    return next(err);
  }
});

/**
 * Enrich incident records so Admin Panel always shows full client name, email, phone, SOS date, time, and department.
 */
const enrichIncidentClientDetails = (incident, usersById) => {
  const plain = typeof incident?.toObject === 'function' ? incident.toObject() : { ...incident };
  const owner = usersById.get(String(plain.userId || '')) || null;
  const created = plain.createdAt ? new Date(plain.createdAt) : new Date();

  const sosDate =
    plain.sosDate ||
    created.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const sosTime =
    plain.sosTime ||
    created.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return {
    ...plain,
    userName: plain.userName || owner?.fullName || 'Citizen Caller',
    userEmail: plain.userEmail || owner?.email || '',
    phoneNumber: plain.phoneNumber || owner?.phoneNumber || '',
    sosDate,
    sosTime,
  };
};

/**
 * GET /api/admin/incidents
 */
router.get('/incidents', async (_req, res, next) => {
  try {
    const db = getDatabaseStatus();
    if (db.connected) {
      const [incidents, users] = await Promise.all([
        EmergencyReport.find({}).sort({ createdAt: -1 }).limit(100),
        User.find({}).select('_id fullName email phoneNumber').lean(),
      ]);
      const usersById = new Map(users.map((u) => [String(u._id), u]));
      const enriched = incidents.map((inc) => enrichIncidentClientDetails(inc, usersById));
      return res.json({ success: true, data: enriched });
    }
    const usersById = new Map(demoStore.users.map((u) => [String(u._id), u]));
    const sorted = [...demoStore.incidents]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((inc) => enrichIncidentClientDetails(inc, usersById));
    return res.json({ success: true, data: sorted });
  } catch (err) {
    return next(err);
  }
});

export default router;
