import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import { env, isGoogleMapsConfigured, isAiProviderConfigured } from './config/env.js';
import { getDatabaseStatus } from './config/db.js';
import locationRoutes from './routes/locationRoutes.js';
import emergencyServicesRoutes from './routes/emergencyServicesRoutes.js';
import { createEmergencyReportsRouter } from './routes/emergencyReportsRoutes.js';
import departmentsRoutes from './routes/departmentsRoutes.js';
import usersRoutes from './routes/usersRoutes.js';
import authRoutes from './routes/authRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import notificationsRoutes from './routes/notificationsRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const createApp = (io = null) => {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = env.corsOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, true); // Allow localhost dev variants cleanly
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));

  const limiter = rateLimit({
    windowMs: env.rateLimitWindowMs,
    max: env.rateLimitMaxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many requests to Rescue AI backend. Please slow down briefly.',
    },
  });
  app.use('/api/', limiter);

  // Serve uploaded emergency media files
  app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

  // Health & Readiness Endpoint (used by frontend sosApi.checkHealth())
  const healthPayload = () => {
    const dbStatus = getDatabaseStatus();
    return {
      status: 'ok',
      service: 'ResQue AI Backend API',
      storageMode: dbStatus.connected ? 'mongodb-atlas' : 'demo-memory',
      timestamp: new Date().toISOString(),
      database: dbStatus,
      ai: {
        providerConfigured: isAiProviderConfigured(),
        mode: isAiProviderConfigured() ? 'cloud-ai' : 'rule-based-fallback',
      },
      googleMaps: {
        serverKeyConfigured: isGoogleMapsConfigured(),
        apis: ['Places API (New)', 'Routes API', 'Geocoding API', 'Geolocation API'],
      },
    };
  };

  app.get('/', (_req, res) => res.json(healthPayload()));
  app.get('/api/health', (_req, res) => res.json(healthPayload()));

  // Core REST API Endpoints
  app.use('/api/auth', authRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/notifications', notificationsRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/location', locationRoutes);
  app.use('/api/emergency-services', emergencyServicesRoutes);
  app.use('/api/departments', departmentsRoutes);
  app.use('/api/users', usersRoutes);

  // Emergency Numbers shortcut endpoint
  app.get('/api/emergency-numbers', (req, res, next) => {
    req.url = '/emergency-numbers' + (req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '');
    departmentsRoutes(req, res, next);
  });

  // Emergency Reports & Backward-Compatible /sos endpoints
  const emergencyRouter = createEmergencyReportsRouter(io);
  app.use('/api/emergency-reports', emergencyRouter);
  app.use('/sos', emergencyRouter);

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({
      success: false,
      message: `Endpoint not found: ${req.method} ${req.originalUrl}`,
    });
  });

  // Global error handler (never exposes private keys)
  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    const response = {
      success: false,
      message: err.message || 'Internal server error',
    };
    if (err.details) {
      response.details = err.details;
    }
    if (err.googleStatus) {
      response.googleStatus = err.googleStatus;
    }
    if (status >= 500) {
      console.error('❌ Server Error:', err.message);
    }
    res.status(status).json(response);
  });

  return app;
};
