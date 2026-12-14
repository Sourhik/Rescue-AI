import mongoose from 'mongoose';

const attachmentSchema = new mongoose.Schema(
  {
    url: String,
    type: { type: String, default: 'image' },
    originalName: String,
    mimeType: String,
    size: Number,
  },
  { _id: false }
);

const timelineEntrySchema = new mongoose.Schema(
  {
    status: String,
    time: String,
    deptId: String,
    note: String,
  },
  { _id: false }
);

const emergencyReportSchema = new mongoose.Schema(
  {
    emergencyId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: String,
      trim: true,
      index: true,
      default: 'anonymous',
    },
    userRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    userName: {
      type: String,
      trim: true,
      default: 'Citizen Caller',
    },
    userEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    phoneNumber: {
      type: String,
      trim: true,
      default: '',
    },
    sosDate: {
      type: String,
      default: '',
    },
    sosTime: {
      type: String,
      default: '',
    },
    emergencyType: {
      type: String,
      required: true,
      trim: true,
    },
    backendEmergencyType: {
      type: String,
      enum: ['ACCIDENT', 'MEDICAL', 'FIRE', 'CRIME', 'OTHER'],
      default: 'OTHER',
    },
    emergencyDescription: {
      type: String,
      trim: true,
      default: 'Emergency assistance requested via Rescue AI.',
    },
    gpsLatitude: {
      type: Number,
      required: true,
      min: -90,
      max: 90,
    },
    gpsLongitude: {
      type: Number,
      required: true,
      min: -180,
      max: 180,
    },
    // Alias fields kept for backward compatibility with frontend sosApi / backendAdapter
    latitude: {
      type: Number,
      min: -90,
      max: 90,
    },
    longitude: {
      type: Number,
      min: -180,
      max: 180,
    },
    locationAccuracy: {
      type: Number,
      default: null,
    },
    locationAddress: {
      type: String,
      default: '',
    },
    address: {
      country: { type: String, default: '' },
      state: { type: String, default: '' },
      city: { type: String, default: '' },
      area: { type: String, default: '' },
      landmark: { type: String, default: '' },
    },
    selectedDepartment: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    departments: {
      type: [String],
      default: ['POLICE'],
    },
    medicalSupportRequired: {
      type: Boolean,
      default: false,
    },
    additionalDepartmentSupport: {
      type: [String],
      default: [],
    },
    priority: {
      type: String,
      enum: ['SOS', 'Critical', 'Urgent', 'High', 'Medium', 'Normal', 'Low'],
      default: 'SOS',
    },
    aiAnalysis: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    uploadedMediaUrls: {
      type: [String],
      default: [],
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
    },
    reportStatus: {
      type: String,
      enum: [
        'SUBMITTED',
        'RECEIVED',
        'SOS_RECEIVED',
        'ACCEPTED',
        'ACKNOWLEDGED',
        'ASSIGNED',
        'TEAM_ASSIGNED',
        'DISPATCHED',
        'RESPONDING',
        'ON_THE_WAY',
        'ARRIVED',
        'RESOLVED',
        'CANCELLED',
        'REJECTED',
        'CLOSED',
      ],
      default: 'SOS_RECEIVED',
    },
    status: {
      type: String,
      default: 'SOS_RECEIVED',
    },
    assignedTeam: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    departmentStatuses: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    isSimulatedDemo: {
      type: Boolean,
      default: true,
    },
    timeline: {
      type: [timelineEntrySchema],
      default: [],
    },
    coordinationStatus: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    arrivalConfirmation: {
      staffArrived: { type: Boolean, default: false },
      staffArrivedAt: { type: String, default: null },
      staffArrivedBy: { type: String, default: '' },
      userArrived: { type: Boolean, default: false },
      userArrivedAt: { type: String, default: null },
      userArrivedBy: { type: String, default: '' },
      completedAt: { type: String, default: null },
    },
    feedback: {
      rescueTeamRating: { type: Number, min: 1, max: 5, default: null },
      websiteRating: { type: Number, min: 1, max: 5, default: null },
      comment: { type: String, trim: true, default: '' },
      submittedAt: { type: String, default: null },
      submittedBy: { type: String, trim: true, default: '' },
    },
  },
  {
    timestamps: true,
    collection: 'emergency_reports',
  }
);

emergencyReportSchema.pre('save', function syncAliases(next) {
  if (this.latitude == null && this.gpsLatitude != null) this.latitude = this.gpsLatitude;
  if (this.longitude == null && this.gpsLongitude != null) this.longitude = this.gpsLongitude;
  if (this.gpsLatitude == null && this.latitude != null) this.gpsLatitude = this.latitude;
  if (this.gpsLongitude == null && this.longitude != null) this.gpsLongitude = this.longitude;
  if (this.status !== this.reportStatus) this.status = this.reportStatus;
  next();
});

export const EmergencyReport = mongoose.model('EmergencyReport', emergencyReportSchema);
