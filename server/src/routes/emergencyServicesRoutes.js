import express from 'express';
import { googleMapsService } from '../services/googleMapsService.js';
import {
  parseCoordinatePair,
  parseRadiusMeters,
  normalizeTravelMode,
} from '../middleware/validate.js';

const router = express.Router();

/**
 * GET /api/emergency-services/nearby
 * Query params: lat, lng, type (all|hospital|police|fire_station), radius (meters), travelMode
 */
router.get('/nearby', async (req, res, next) => {
  try {
    const parsed = parseCoordinatePair(req.query.lat, req.query.lng);
    if (!parsed.valid) {
      return res.status(400).json({ success: false, message: parsed.error });
    }

    const type = (req.query.type || 'all').toLowerCase().trim();
    const validTypes = ['all', 'hospital', 'police', 'fire_station', 'department_office'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: `Invalid service type "${type}". Expected one of: ${validTypes.join(', ')}`,
      });
    }

    const radius = parseRadiusMeters(req.query.radius, 5000);
    const travelMode = normalizeTravelMode(req.query.travelMode);

    const result = await googleMapsService.findNearbyEmergencyServices({
      lat: parsed.lat,
      lng: parsed.lng,
      type,
      radius,
      travelMode,
    });

    return res.json({
      success: true,
      origin: { latitude: parsed.lat, longitude: parsed.lng },
      radius,
      type,
      ...result,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/emergency-services/route
 * Query params: originLat, originLng, destLat, destLng, travelMode
 */
router.get('/route', async (req, res, next) => {
  try {
    const origin = parseCoordinatePair(req.query.originLat, req.query.originLng);
    if (!origin.valid) {
      return res.status(400).json({ success: false, message: `Origin error: ${origin.error}` });
    }

    const dest = parseCoordinatePair(req.query.destLat, req.query.destLng);
    if (!dest.valid) {
      return res.status(400).json({ success: false, message: `Destination error: ${dest.error}` });
    }

    const travelMode = normalizeTravelMode(req.query.travelMode);

    const route = await googleMapsService.computeRoute({
      originLat: origin.lat,
      originLng: origin.lng,
      destLat: dest.lat,
      destLng: dest.lng,
      travelMode,
    });

    return res.json({
      success: true,
      data: route,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/emergency-services/distance
 * Query params: originLat, originLng, destLat, destLng, travelMode
 */
router.get('/distance', async (req, res, next) => {
  try {
    const origin = parseCoordinatePair(req.query.originLat, req.query.originLng);
    if (!origin.valid) {
      return res.status(400).json({ success: false, message: `Origin error: ${origin.error}` });
    }

    const dest = parseCoordinatePair(req.query.destLat, req.query.destLng);
    if (!dest.valid) {
      return res.status(400).json({ success: false, message: `Destination error: ${dest.error}` });
    }

    const travelMode = normalizeTravelMode(req.query.travelMode);

    const matrix = await googleMapsService.computeDistanceMatrix({
      originLat: origin.lat,
      originLng: origin.lng,
      destinations: [{ latitude: dest.lat, longitude: dest.lng }],
      travelMode,
    });

    return res.json({
      success: true,
      data: matrix[0] || null,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/emergency-services/distance
 * Body: { originLat, originLng, destinations: [{ latitude, longitude, placeId }], travelMode }
 */
router.post('/distance', async (req, res, next) => {
  try {
    const origin = parseCoordinatePair(req.body.originLat, req.body.originLng);
    if (!origin.valid) {
      return res.status(400).json({ success: false, message: `Origin error: ${origin.error}` });
    }

    const destinations = Array.isArray(req.body.destinations) ? req.body.destinations : [];
    if (destinations.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'destinations array with at least one { latitude, longitude } is required.',
      });
    }

    for (const d of destinations) {
      const check = parseCoordinatePair(d.latitude, d.longitude);
      if (!check.valid) {
        return res.status(400).json({ success: false, message: `Destination error: ${check.error}` });
      }
    }

    const travelMode = normalizeTravelMode(req.body.travelMode);
    const matrix = await googleMapsService.computeDistanceMatrix({
      originLat: origin.lat,
      originLng: origin.lng,
      destinations,
      travelMode,
    });

    return res.json({
      success: true,
      data: matrix,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
