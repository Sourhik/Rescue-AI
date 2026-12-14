import express from 'express';
import { Notification } from '../models/Notification.js';
import { getDatabaseStatus } from '../config/db.js';
import { optionalAuth } from '../middleware/auth.js';
import { demoStore } from '../services/demoStore.js';

const router = express.Router();

/**
 * GET /api/notifications?dept=&userId=
 */
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { dept, userId } = req.query;
    const citizenOnlyId = req.auth?.role === 'user' ? String(req.auth.sub || '') : null;
    const db = getDatabaseStatus();

    if (db.connected) {
      const filter = {};
      if (citizenOnlyId) {
        filter.targetUserId = citizenOnlyId;
      } else {
        if (dept) {
          filter.$or = [{ targetDepartments: String(dept).toLowerCase() }, { targetRole: 'all' }];
        }
        if (userId) {
          filter.$or = [{ targetUserId: String(userId) }, { targetRole: 'all' }];
        }
      }
      const list = await Notification.find(filter).sort({ createdAt: -1 }).limit(50);
      return res.json({ success: true, data: list });
    }

    let list = [...demoStore.notifications].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
    if (citizenOnlyId) {
      list = list.filter((n) => String(n.targetUserId || '') === citizenOnlyId);
    } else if (dept) {
      const d = String(dept).toLowerCase();
      list = list.filter(
        (n) => n.targetRole === 'all' || (n.targetDepartments || []).includes(d)
      );
    }
    return res.json({ success: true, data: list.slice(0, 50) });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/notifications/:id/read
 */
router.patch('/:id/read', optionalAuth, async (req, res, next) => {
  try {
    const reader = req.auth?.sub || req.body?.readerId || 'viewer';
    const db = getDatabaseStatus();

    if (db.connected) {
      const notif = await Notification.findOneAndUpdate(
        { $or: [{ notificationId: req.params.id }, { _id: req.params.id }] },
        { $addToSet: { readBy: reader } },
        { new: true }
      );
      if (!notif) return res.status(404).json({ success: false, message: 'Notification not found.' });
      return res.json({ success: true, data: notif });
    }

    const notif = demoStore.notifications.find(
      (n) => n.notificationId === req.params.id || n._id === req.params.id
    );
    if (!notif) return res.status(404).json({ success: false, message: 'Notification not found.' });
    if (!notif.readBy.includes(reader)) notif.readBy.push(reader);
    return res.json({ success: true, data: notif });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/notifications/read-all
 */
router.patch('/read-all', optionalAuth, async (req, res, next) => {
  try {
    const reader = req.auth?.sub || req.body?.readerId || 'viewer';
    const db = getDatabaseStatus();

    if (db.connected) {
      await Notification.updateMany({}, { $addToSet: { readBy: reader } });
      return res.json({ success: true });
    }

    demoStore.notifications.forEach((n) => {
      if (!n.readBy.includes(reader)) n.readBy.push(reader);
    });
    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
