import { connectDatabase } from '../config/db.js';
import { seedDatabaseIfEmpty } from './seedData.js';
import mongoose from 'mongoose';

const run = async () => {
  const status = await connectDatabase();
  if (!status.connected) {
    console.error('Cannot run seed without MongoDB connection:', status.reason);
    process.exit(1);
  }
  await seedDatabaseIfEmpty();
  await mongoose.disconnect();
  process.exit(0);
};

run();
