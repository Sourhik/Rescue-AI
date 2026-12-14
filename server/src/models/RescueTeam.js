import mongoose from 'mongoose';

const rescueTeamSchema = new mongoose.Schema(
  {
    teamId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    departmentId: { type: String, required: true, lowercase: true, trim: true, index: true },
    members: { type: Number, default: 4 },
    vehicle: { type: String, default: 'Response Unit' },
    officer: { type: String, default: 'Lead Officer' },
    phone: { type: String, default: '' },
    status: { type: String, enum: ['Available', 'Dispatched', 'Busy'], default: 'Available' },
    distanceKm: { type: Number, default: 2.0 },
  },
  {
    timestamps: true,
    collection: 'rescue_teams',
  }
);

export const RescueTeam = mongoose.model('RescueTeam', rescueTeamSchema);
