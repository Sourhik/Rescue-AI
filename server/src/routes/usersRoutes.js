import express from 'express';
import { User } from '../models/User.js';
import { getDatabaseStatus } from '../config/db.js';
import { parseCoordinatePair } from '../middleware/validate.js';

const router = express.Router();

const findUserByIdentifier = async (identifier) => {
  if (/^[0-9a-fA-F]{24}$/.test(identifier)) {
    const byId = await User.findById(identifier);
    if (byId) return byId;
  }
  return User.findOne({ phoneNumber: decodeURIComponent(identifier) });
};

/**
 * POST /api/users/session
 * Citizen profile, medical info, emergency contacts & GPS upsert
 */
router.post('/session', async (req, res, next) => {
  try {
    const db = getDatabaseStatus();
    if (!db.connected) {
      return res.status(503).json({
        success: false,
        message: 'MongoDB Atlas is not connected. Configure MONGODB_URI in server/.env.',
      });
    }

    const {
      fullName,
      phoneNumber,
      email,
      country,
      state,
      city,
      areaLocality,
      gpsLatitude,
      gpsLongitude,
      bloodGroup,
      allergies,
      medicalConditions,
      medicalNotes,
      avatarUrl,
      emergencyContact,
      emergencyContacts,
    } = req.body || {};

    if (!fullName || !phoneNumber) {
      return res.status(400).json({
        success: false,
        message: 'fullName and phoneNumber are required.',
      });
    }

    const update = {
      fullName: String(fullName).trim(),
      phoneNumber: String(phoneNumber).trim(),
      ...(email !== undefined ? { email: String(email).trim() } : {}),
      ...(country !== undefined ? { country } : {}),
      ...(state !== undefined ? { state } : {}),
      ...(city !== undefined ? { city } : {}),
      ...(areaLocality !== undefined ? { areaLocality } : {}),
      ...(bloodGroup !== undefined ? { bloodGroup } : {}),
      ...(allergies !== undefined ? { allergies } : {}),
      ...(medicalConditions !== undefined ? { medicalConditions } : {}),
      ...(medicalNotes !== undefined ? { medicalNotes } : {}),
      ...(avatarUrl !== undefined ? { avatarUrl } : {}),
      ...(emergencyContact !== undefined ? { emergencyContact } : {}),
      ...(Array.isArray(emergencyContacts) ? { emergencyContacts } : {}),
    };

    if (gpsLatitude !== undefined && gpsLongitude !== undefined && gpsLatitude !== null && gpsLongitude !== null) {
      const parsed = parseCoordinatePair(gpsLatitude, gpsLongitude);
      if (!parsed.valid) {
        return res.status(400).json({ success: false, message: parsed.error });
      }
      update.gpsLatitude = parsed.lat;
      update.gpsLongitude = parsed.lng;
      update.lastLocationUpdatedAt = new Date();
    }

    const user = await User.findOneAndUpdate(
      { phoneNumber: update.phoneNumber },
      { $set: update },
      { upsert: true, new: true }
    );

    return res.json({
      success: true,
      data: user,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/users/:identifier
 */
router.get('/:identifier', async (req, res, next) => {
  try {
    const db = getDatabaseStatus();
    if (!db.connected) {
      return res.status(503).json({
        success: false,
        message: 'MongoDB Atlas is not connected.',
      });
    }

    const user = await findUserByIdentifier(req.params.identifier);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    return res.json({ success: true, data: user });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/users/:identifier/contacts
 */
router.get('/:identifier/contacts', async (req, res, next) => {
  try {
    const db = getDatabaseStatus();
    if (!db.connected) {
      return res.status(503).json({ success: false, message: 'MongoDB Atlas is not connected.' });
    }

    const user = await findUserByIdentifier(req.params.identifier);
    if (!user) {
      return res.json({ success: true, data: [] });
    }

    return res.json({ success: true, data: user.emergencyContacts || [] });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/users/:identifier/contacts
 */
router.post('/:identifier/contacts', async (req, res, next) => {
  try {
    const db = getDatabaseStatus();
    if (!db.connected) {
      return res.status(503).json({ success: false, message: 'MongoDB Atlas is not connected.' });
    }

    const { name, phone, relationship = 'Family / ICE', isPrimary = false } = req.body || {};
    if (!name || !phone) {
      return res.status(400).json({ success: false, message: 'Contact name and phone are required.' });
    }

    const phoneKey = decodeURIComponent(req.params.identifier);
    let user = await findUserByIdentifier(phoneKey);
    if (!user) {
      user = await User.create({
        fullName: 'Rescue AI Citizen',
        phoneNumber: phoneKey,
        emergencyContacts: [],
      });
    }

    const newContact = {
      id: `cnt-${Date.now()}-${Math.round(Math.random() * 1000)}`,
      name: String(name).trim(),
      phone: String(phone).trim(),
      relationship: String(relationship).trim(),
      isPrimary: Boolean(isPrimary),
    };

    if (newContact.isPrimary) {
      user.emergencyContacts.forEach((c) => {
        c.isPrimary = false;
      });
      user.emergencyContact = `${newContact.phone} (${newContact.name})`;
    }

    user.emergencyContacts.push(newContact);
    await user.save();

    return res.status(201).json({ success: true, data: user.emergencyContacts });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/users/:identifier/contacts/:contactId
 */
router.patch('/:identifier/contacts/:contactId', async (req, res, next) => {
  try {
    const db = getDatabaseStatus();
    if (!db.connected) {
      return res.status(503).json({ success: false, message: 'MongoDB Atlas is not connected.' });
    }

    const user = await findUserByIdentifier(req.params.identifier);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const target = user.emergencyContacts.find((c) => c.id === req.params.contactId);
    if (!target) {
      return res.status(404).json({ success: false, message: 'Contact not found.' });
    }

    const { name, phone, relationship, isPrimary } = req.body || {};
    if (name !== undefined) target.name = String(name).trim();
    if (phone !== undefined) target.phone = String(phone).trim();
    if (relationship !== undefined) target.relationship = String(relationship).trim();
    if (isPrimary !== undefined) {
      if (isPrimary) {
        user.emergencyContacts.forEach((c) => {
          c.isPrimary = false;
        });
        user.emergencyContact = `${target.phone} (${target.name})`;
      }
      target.isPrimary = Boolean(isPrimary);
    }

    await user.save();
    return res.json({ success: true, data: user.emergencyContacts });
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/users/:identifier/contacts/:contactId
 */
router.delete('/:identifier/contacts/:contactId', async (req, res, next) => {
  try {
    const db = getDatabaseStatus();
    if (!db.connected) {
      return res.status(503).json({ success: false, message: 'MongoDB Atlas is not connected.' });
    }

    const user = await findUserByIdentifier(req.params.identifier);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    user.emergencyContacts = user.emergencyContacts.filter((c) => c.id !== req.params.contactId);
    await user.save();

    return res.json({ success: true, data: user.emergencyContacts });
  } catch (err) {
    return next(err);
  }
});

export default router;
