import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema(
  {
    id: String,
    name: String,
    members: Number,
    vehicle: String,
    status: { type: String, default: 'Available' },
    officer: String,
    distanceKm: Number,
  },
  { _id: false }
);

const departmentSchema = new mongoose.Schema(
  {
    departmentId: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    departmentName: {
      type: String,
      required: true,
      trim: true,
    },
    departmentType: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    contactInformation: {
      hotline: { type: String, required: true },
      email: { type: String, default: '' },
      stationName: { type: String, default: '' },
      stationAddress: { type: String, default: '' },
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
    },
    color: { type: String, default: '#1565C0' },
    lightColor: { type: String, default: '#EBF3FC' },
    icon: { type: String, default: 'Shield' },
    tagline: { type: String, default: '' },
    emergencyTypes: { type: [String], default: [] },
    teams: { type: [teamSchema], default: [] },
  },
  {
    timestamps: true,
    collection: 'departments',
  }
);

export const Department = mongoose.model('Department', departmentSchema);
