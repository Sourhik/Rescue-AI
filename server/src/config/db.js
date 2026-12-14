import mongoose from 'mongoose';
import { env, isMongoConfigured } from './env.js';

let dbConnected = false;
let lastDbError = null;

export const connectDatabase = async () => {
  if (!isMongoConfigured()) {
    lastDbError = 'MONGODB_URI is not configured in server/.env';
    console.warn('⚠️  MongoDB Atlas URI not configured. Set MONGODB_URI in server/.env to persist data in MongoDB Atlas.');
    return { connected: false, reason: lastDbError };
  }

  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 8000,
    });
    dbConnected = true;
    lastDbError = null;
    console.log('✅ Connected to MongoDB Atlas successfully');
    return { connected: true };
  } catch (err) {
    dbConnected = false;
    lastDbError = err.message;
    console.error('❌ MongoDB Atlas connection failed:', err.message);
    return { connected: false, reason: err.message };
  }
};

export const getDatabaseStatus = () => ({
  connected: dbConnected && mongoose.connection.readyState === 1,
  readyState: mongoose.connection.readyState,
  configured: isMongoConfigured(),
  error: lastDbError,
});
