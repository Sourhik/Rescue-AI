import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    notificationId: { type: String, required: true, unique: true },
    type: {
      type: String,
      enum: ['NEW_EMERGENCY', 'INCIDENT_ACCEPTED', 'TEAM_ASSIGNED', 'STATUS_UPDATE', 'INCIDENT_RESOLVED', 'INCIDENT_REJECTED'],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    emergencyId: { type: String, index: true },
    targetRole: { type: String, enum: ['all', 'user', 'operator', 'admin'], default: 'all' },
    targetUserId: { type: String, default: '' },
    targetDepartments: { type: [String], default: [] },
    readBy: { type: [String], default: [] },
    channels: {
      inApp: { type: Boolean, default: true },
      emailQueued: { type: Boolean, default: false },
      smsQueued: { type: Boolean, default: false },
    },
  },
  {
    timestamps: true,
    collection: 'notifications',
  }
);

export const Notification = mongoose.model('Notification', notificationSchema);
