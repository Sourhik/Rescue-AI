import express from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { DepartmentOperator } from '../models/DepartmentOperator.js';
import { getDatabaseStatus } from '../config/db.js';
import { authenticateJWT, signToken } from '../middleware/auth.js';
import { demoStore } from '../services/demoStore.js';

const router = express.Router();

const sanitizeUser = (u) => ({
  id: String(u._id),
  _id: String(u._id),
  fullName: u.fullName,
  name: u.fullName,
  phoneNumber: u.phoneNumber,
  phone: u.phoneNumber,
  email: u.email,
  role: u.role || 'user',
  country: u.country || 'India',
  state: u.state || '',
  city: u.city || '',
  areaLocality: u.areaLocality || '',
  area: u.areaLocality || '',
  gpsLatitude: u.gpsLatitude ?? null,
  gpsLongitude: u.gpsLongitude ?? null,
  bloodGroup: u.bloodGroup || 'O+',
  allergies: u.allergies || '',
  medicalConditions: u.medicalConditions || '',
  medicalNotes: u.medicalNotes || '',
  avatarUrl: u.avatarUrl || '',
  emergencyContact: u.emergencyContact || '',
  emergencyContacts: u.emergencyContacts || [],
});

/**
 * POST /api/auth/register
 * Registers a new citizen user with bcrypt password hashing & returns JWT.
 */
router.post('/register', async (req, res, next) => {
  try {
    const {
      fullName,
      phoneNumber,
      email,
      password,
      country = 'India',
      state = '',
      city = '',
      area = '',
      areaLocality = '',
      gpsLatitude = null,
      gpsLongitude = null,
    } = req.body || {};

    if (!fullName || !phoneNumber || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Full name, phone number, email, and password are required.',
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanPhone = String(phoneNumber).trim();
    const locality = String(areaLocality || area || '').trim();
    const passwordHash = await bcrypt.hash(String(password), 10);

    const db = getDatabaseStatus();
    if (db.connected) {
      const existing = await User.findOne({
        $or: [{ email: cleanEmail }, { phoneNumber: cleanPhone }],
      });
      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'An account with this email or phone number already exists.',
        });
      }

      const user = await User.create({
        fullName: String(fullName).trim(),
        phoneNumber: cleanPhone,
        email: cleanEmail,
        passwordHash,
        role: 'user',
        country: String(country).trim(),
        state: String(state).trim(),
        city: String(city).trim(),
        areaLocality: locality,
        gpsLatitude: gpsLatitude != null ? Number(gpsLatitude) : null,
        gpsLongitude: gpsLongitude != null ? Number(gpsLongitude) : null,
      });

      const token = signToken({
        sub: String(user._id),
        role: 'user',
        email: user.email,
        fullName: user.fullName,
      });

      return res.status(201).json({
        success: true,
        storageMode: 'mongodb-atlas',
        token,
        user: sanitizeUser(user),
      });
    }

    // Demonstration in-memory fallback when MongoDB Atlas URI is not yet configured
    const duplicate = demoStore.users.find(
      (u) => u.email?.toLowerCase() === cleanEmail || u.phoneNumber === cleanPhone
    );
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email or phone number already exists.',
      });
    }

    const newUser = {
      _id: `demo-user-${Date.now()}`,
      fullName: String(fullName).trim(),
      phoneNumber: cleanPhone,
      email: cleanEmail,
      passwordHash,
      role: 'user',
      isActive: true,
      country: String(country).trim(),
      state: String(state).trim(),
      city: String(city).trim(),
      areaLocality: locality,
      gpsLatitude: gpsLatitude != null ? Number(gpsLatitude) : null,
      gpsLongitude: gpsLongitude != null ? Number(gpsLongitude) : null,
      bloodGroup: 'O+',
      emergencyContacts: [],
      createdAt: new Date().toISOString(),
    };
    demoStore.users.push(newUser);

    const token = signToken({
      sub: newUser._id,
      role: 'user',
      email: newUser.email,
      fullName: newUser.fullName,
    });

    return res.status(201).json({
      success: true,
      storageMode: 'demo-memory',
      token,
      user: sanitizeUser(newUser),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/auth/login
 * Citizen (or Admin) login by email/phone + password
 */
router.post('/login', async (req, res, next) => {
  try {
    const {
      identifier,
      email,
      phoneNumber,
      password,
      fullName,
      country,
      state,
      city,
      area,
      areaLocality,
      gpsLatitude,
      gpsLongitude,
    } = req.body || {};
    const loginKey = String(identifier || email || phoneNumber || '').trim().toLowerCase();

    if (!loginKey || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email or phone number and password are required.',
      });
    }

    const applyDetectedFields = (targetUser) => {
      if (fullName && String(fullName).trim()) targetUser.fullName = String(fullName).trim();
      if (phoneNumber && String(phoneNumber).trim()) targetUser.phoneNumber = String(phoneNumber).trim();
      if (country && String(country).trim()) targetUser.country = String(country).trim();
      if (state && String(state).trim()) targetUser.state = String(state).trim();
      if (city && String(city).trim()) targetUser.city = String(city).trim();
      const detectedArea = String(areaLocality || area || '').trim();
      if (detectedArea) targetUser.areaLocality = detectedArea;
      if (gpsLatitude != null && !Number.isNaN(Number(gpsLatitude))) {
        targetUser.gpsLatitude = Number(gpsLatitude);
      }
      if (gpsLongitude != null && !Number.isNaN(Number(gpsLongitude))) {
        targetUser.gpsLongitude = Number(gpsLongitude);
      }
    };

    const db = getDatabaseStatus();
    if (db.connected) {
      const user = await User.findOne({
        $or: [{ email: loginKey }, { phoneNumber: String(identifier || phoneNumber || '').trim() }],
      }).select('+passwordHash');

      if (!user || !user.passwordHash) {
        return res.status(401).json({ success: false, message: 'Invalid credentials.' });
      }
      if (user.isActive === false) {
        return res.status(403).json({ success: false, message: 'Account is disabled by administrator.' });
      }

      const valid = await bcrypt.compare(String(password), user.passwordHash);
      if (!valid) {
        return res.status(401).json({ success: false, message: 'Invalid credentials.' });
      }

      applyDetectedFields(user);
      await user.save();

      const token = signToken({
        sub: String(user._id),
        role: user.role || 'user',
        email: user.email,
        fullName: user.fullName,
      });

      return res.json({
        success: true,
        storageMode: 'mongodb-atlas',
        token,
        user: sanitizeUser(user),
      });
    }

    const demoUser = demoStore.users.find(
      (u) => u.email?.toLowerCase() === loginKey || u.phoneNumber === String(identifier || phoneNumber || '').trim()
    );
    if (!demoUser || !demoUser.passwordHash) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }
    if (demoUser.isActive === false) {
      return res.status(403).json({ success: false, message: 'Account is disabled by administrator.' });
    }

    const valid = await bcrypt.compare(String(password), demoUser.passwordHash);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    applyDetectedFields(demoUser);

    const token = signToken({
      sub: demoUser._id,
      role: demoUser.role || 'user',
      email: demoUser.email,
      fullName: demoUser.fullName,
    });

    return res.json({
      success: true,
      storageMode: 'demo-memory',
      token,
      user: sanitizeUser(demoUser),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/auth/operator-login
 * Secure Department Operator login
 */
router.post('/operator-login', async (req, res, next) => {
  try {
    const { departmentId, email, operatorId, password } = req.body || {};
    if (!password || (!email && !operatorId && !departmentId)) {
      return res.status(400).json({
        success: false,
        message: 'Department/Operator credentials and password are required.',
      });
    }

    const cleanDept = departmentId ? String(departmentId).toLowerCase().trim() : null;
    const cleanEmail = email ? String(email).toLowerCase().trim() : null;
    const cleanOpId = operatorId ? String(operatorId).trim() : null;

    const db = getDatabaseStatus();
    if (db.connected) {
      const query = cleanEmail
        ? { email: cleanEmail }
        : cleanOpId
        ? { operatorId: cleanOpId }
        : { departmentId: cleanDept };

      const operator = await DepartmentOperator.findOne(query).select('+passwordHash');
      if (!operator || operator.isActive === false) {
        return res.status(401).json({ success: false, message: 'Invalid department operator credentials.' });
      }
      const valid = await bcrypt.compare(String(password), operator.passwordHash);
      if (!valid) {
        return res.status(401).json({ success: false, message: 'Invalid department operator credentials.' });
      }

      const token = signToken({
        sub: String(operator._id),
        role: 'operator',
        departmentId: operator.departmentId,
        email: operator.email,
        fullName: operator.operatorName,
      });

      return res.json({
        success: true,
        storageMode: 'mongodb-atlas',
        token,
        operator: {
          id: String(operator._id),
          operatorId: operator.operatorId,
          operatorName: operator.operatorName,
          email: operator.email,
          departmentId: operator.departmentId,
          badgeNumber: operator.badgeNumber,
          role: 'operator',
        },
      });
    }

    const demoOp = demoStore.operators.find((o) => {
      if (cleanEmail) return o.email.toLowerCase() === cleanEmail;
      if (cleanOpId) return o.operatorId === cleanOpId;
      return o.departmentId === cleanDept;
    });

    if (!demoOp || demoOp.isActive === false) {
      return res.status(401).json({ success: false, message: 'Invalid department operator credentials.' });
    }
    const valid = await bcrypt.compare(String(password), demoOp.passwordHash);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Invalid department operator credentials.' });
    }

    const token = signToken({
      sub: demoOp._id,
      role: 'operator',
      departmentId: demoOp.departmentId,
      email: demoOp.email,
      fullName: demoOp.operatorName,
    });

    return res.json({
      success: true,
      storageMode: 'demo-memory',
      token,
      operator: {
        id: demoOp._id,
        operatorId: demoOp.operatorId,
        operatorName: demoOp.operatorName,
        email: demoOp.email,
        departmentId: demoOp.departmentId,
        badgeNumber: demoOp.badgeNumber,
        role: 'operator',
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/auth/me
 * Returns authenticated user, operator, or admin profile
 */
router.get('/me', authenticateJWT, async (req, res, next) => {
  try {
    const db = getDatabaseStatus();
    if (req.auth.role === 'operator') {
      if (db.connected) {
        const op = await DepartmentOperator.findById(req.auth.sub);
        if (!op) return res.status(404).json({ success: false, message: 'Operator not found.' });
        return res.json({ success: true, user: { ...op.toObject(), role: 'operator' } });
      }
      const op = demoStore.operators.find((o) => o._id === req.auth.sub);
      if (!op) return res.status(404).json({ success: false, message: 'Operator not found.' });
      return res.json({
        success: true,
        user: {
          id: op._id,
          operatorId: op.operatorId,
          operatorName: op.operatorName,
          email: op.email,
          departmentId: op.departmentId,
          role: 'operator',
        },
      });
    }

    if (db.connected) {
      const user = await User.findById(req.auth.sub);
      if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
      return res.json({ success: true, user: sanitizeUser(user) });
    }

    const user = demoStore.users.find((u) => u._id === req.auth.sub);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    return res.json({ success: true, user: sanitizeUser(user) });
  } catch (err) {
    return next(err);
  }
});

export default router;
