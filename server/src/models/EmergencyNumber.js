import mongoose from 'mongoose';

const emergencyNumberSchema = new mongoose.Schema(
  {
    country: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    departmentId: {
      type: String,
      trim: true,
      index: true,
    },
    emergencyPhoneNumber: {
      type: String,
      required: true,
      trim: true,
    },
    regionState: {
      type: String,
      trim: true,
      default: 'National',
    },
    sourceOfInformation: {
      type: String,
      required: true,
      trim: true,
    },
    isTollFree: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'emergency_numbers',
  }
);

emergencyNumberSchema.index({ country: 1, department: 1, regionState: 1 }, { unique: true });

export const EmergencyNumber = mongoose.model('EmergencyNumber', emergencyNumberSchema);
