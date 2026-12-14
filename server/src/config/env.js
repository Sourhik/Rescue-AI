import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load server/.env if present
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'rescue_ai_dev_demo_jwt_secret_change_in_prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  googleMapsServerApiKey: process.env.GOOGLE_MAPS_SERVER_API_KEY || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  placesCacheTtlMs: Number(process.env.PLACES_CACHE_TTL_MS) || 5 * 60 * 1000,
  routesCacheTtlMs: Number(process.env.ROUTES_CACHE_TTL_MS) || 3 * 60 * 1000,
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 60 * 1000,
  rateLimitMaxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 120,
};

export const isGoogleMapsConfigured = () =>
  Boolean(
    env.googleMapsServerApiKey &&
      !env.googleMapsServerApiKey.includes('your_private_google_maps')
  );

export const isMongoConfigured = () =>
  Boolean(
    env.mongodbUri &&
      !env.mongodbUri.includes('your_db_user') &&
      !env.mongodbUri.includes('your-cluster')
  );

export const isAiProviderConfigured = () =>
  Boolean(
    (env.geminiApiKey && !env.geminiApiKey.includes('your_gemini')) ||
      (env.openaiApiKey && !env.openaiApiKey.includes('your_openai'))
  );
