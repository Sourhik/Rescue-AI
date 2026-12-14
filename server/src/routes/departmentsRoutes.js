import express from 'express';
import { Department } from '../models/Department.js';
import { EmergencyNumber } from '../models/EmergencyNumber.js';
import { getDatabaseStatus } from '../config/db.js';
import { DEPARTMENTS_SEED, EMERGENCY_NUMBERS_SEED } from '../seed/seedData.js';

const router = express.Router();

/**
 * GET /api/departments
 * Lists all 13 Rescue AI emergency departments from MongoDB Atlas (or seed fallback if DB offline).
 */
router.get('/', async (_req, res, next) => {
  try {
    const db = getDatabaseStatus();
    if (db.connected) {
      const departments = await Department.find({}).sort({ departmentName: 1 });
      if (departments.length > 0) {
        return res.json({
          success: true,
          source: 'mongodb',
          count: departments.length,
          data: departments,
        });
      }
    }

    return res.json({
      success: true,
      source: 'seed-fallback',
      count: DEPARTMENTS_SEED.length,
      data: DEPARTMENTS_SEED,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/departments/emergency-numbers
 * Lists official emergency telephone numbers by country or department.
 */
router.get('/emergency-numbers', async (req, res, next) => {
  try {
    const { country, department } = req.query;
    const db = getDatabaseStatus();

    if (db.connected) {
      const filter = {};
      if (country) filter.country = new RegExp(String(country), 'i');
      if (department) filter.department = new RegExp(String(department), 'i');

      const numbers = await EmergencyNumber.find(filter).sort({ country: 1, department: 1 });
      if (numbers.length > 0) {
        return res.json({
          success: true,
          source: 'mongodb',
          count: numbers.length,
          data: numbers,
        });
      }
    }

    let filtered = EMERGENCY_NUMBERS_SEED;
    if (country) {
      const c = String(country).toLowerCase();
      filtered = filtered.filter((n) => n.country.toLowerCase().includes(c));
    }
    if (department) {
      const d = String(department).toLowerCase();
      filtered = filtered.filter((n) => n.department.toLowerCase().includes(d));
    }

    return res.json({
      success: true,
      source: 'seed-fallback',
      count: filtered.length,
      data: filtered,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/departments/:id
 */
router.get('/:id', async (req, res, next) => {
  try {
    const deptId = String(req.params.id).toLowerCase();
    const db = getDatabaseStatus();

    if (db.connected) {
      const dept = await Department.findOne({ departmentId: deptId });
      if (dept) {
        return res.json({ success: true, source: 'mongodb', data: dept });
      }
    }

    const seedMatch = DEPARTMENTS_SEED.find((d) => d.departmentId === deptId);
    if (!seedMatch) {
      return res.status(404).json({ success: false, message: `Department "${deptId}" not found.` });
    }

    return res.json({ success: true, source: 'seed-fallback', data: seedMatch });
  } catch (err) {
    return next(err);
  }
});

export default router;
