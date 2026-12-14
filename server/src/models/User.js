import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    phoneNumber: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      index: true,
    },
    passwordHash: {
      type: String,
      default: '',
      select: false,
    },
    role: {
      type: String,
      enum: ['user', 'operator', 'admin'],
      default: 'user',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    country: {
      type: String,
      trim: true,
      default: 'India',
    },
    state: {
      type: String,
      trim: true,
      default: '',
    },
    city: {
      type: String,
      trim: true,
      default: '',
    },
    areaLocality: {
      type: String,
      trim: true,
      default: '',
    },
    gpsLatitude: {
      type: Number,
      min: -90,
      max: 90,
      default: null,
    },
    gpsLongitude: {
      type: Number,
      min: -180,
      max: 180,
      default: null,
    },
    locationAccuracy: {
      type: Number,
      default: null,
    },
    formattedAddress: {
      type: String,
      default: '',
    },
    bloodGroup: {
      type: String,
      default: 'Not Specified',
    },
    allergies: {
      type: String,
      default: '',
    },
    medicalConditions: {
      type: String,
      default: '',
    },
    medicalNotes: {
      type: String,
      default: '',
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    emergencyContact: {
      type: String,
      default: '',
    },
    emergencyContacts: {
      type: [
        {
          id: { type: String, required: true },
          name: { type: String, required: true, trim: true },
          phone: { type: String, required: true, trim: true },
          relationship: { type: String, default: 'Family / ICE' },
          isPrimary: { type: Boolean, default: false },
        },
      ],
      default: [],
    },
    lastLocationUpdatedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'users',
  }
);

export const User = mongoose.model('User', userSchema);
