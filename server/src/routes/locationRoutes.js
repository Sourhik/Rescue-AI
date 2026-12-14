import express from 'express';
import { googleMapsService } from '../services/googleMapsService.js';
import { parseCoordinatePair } from '../middleware/validate.js';
import { User } from '../models/User.js';
import { getDatabaseStatus } from '../config/db.js';

const router = express.Router();

/**
 * GET /api/location/search?q=...
 * Forward geocodes an area/street/city query into candidate GPS coordinates.
 */
router.get('/search', async (req, res, next) => {
  try {
    const results = await googleMapsService.forwardGeocode(req.query.q);
    return res.json({
      success: true,
      data: results,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/location?lat=...&lng=...
 * Reverse geocodes GPS coordinates into a human-readable address using Google Geocoding API.
 */
router.get('/', async (req, res, next) => {
  try {
    const parsed = parseCoordinatePair(req.query.lat, req.query.lng);
    if (!parsed.valid) {
      return res.status(400).json({ success: false, message: parsed.error });
    }

    const locationData = await googleMapsService.reverseGeocode(parsed.lat, parsed.lng);
    return res.json({
      success: true,
      data: locationData,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/location/geolocate
 * Server-side Google Geolocation API estimation when browser GPS is unavailable.
 */
router.post('/geolocate', async (req, res, next) => {
  try {
    const geo = await googleMapsService.geolocate(req.body || { considerIp: true });
    let address = null;
    try {
      address = await googleMapsService.reverseGeocode(geo.latitude, geo.longitude);
    } catch {
      address = null;
    }

    return res.json({
      success: true,
      data: {
        ...geo,
        address,
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/location/user
 * Persists a user's live GPS coordinates and resolved address in MongoDB.
 */
router.post('/user', async (req, res, next) => {
  try {
    const parsed = parseCoordinatePair(req.body.latitude, req.body.longitude);
    if (!parsed.valid) {
      return res.status(400).json({ success: false, message: parsed.error });
    }

    const db = getDatabaseStatus();
    if (!db.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database is not connected. Configure MONGODB_URI in server/.env.',
      });
    }

    const { phoneNumber, fullName, country, state, city, areaLocality, formattedAddress, accuracy } =
      req.body;

    if (!phoneNumber) {
      return res.status(400).json({
        success: false,
        message: 'phoneNumber is required to save user location.',
      });
    }

    const updatedUser = await User.findOneAndUpdate(
      { phoneNumber: String(phoneNumber).trim() },
      {
        $set: {
          ...(fullName ? { fullName: String(fullName).trim() } : {}),
          ...(country ? { country } : {}),
          ...(state ? { state } : {}),
          ...(city ? { city } : {}),
          ...(areaLocality ? { areaLocality } : {}),
          ...(formattedAddress ? { formattedAddress } : {}),
          gpsLatitude: parsed.lat,
          gpsLongitude: parsed.lng,
          locationAccuracy: accuracy ? Number(accuracy) : null,
          lastLocationUpdatedAt: new Date(),
        },
        $setOnInsert: {
          fullName: fullName || 'Rescue AI Citizen',
        },
      },
      { upsert: true, new: true }
    );

    return res.json({
      success: true,
      data: updatedUser,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
