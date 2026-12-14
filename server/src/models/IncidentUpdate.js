import mongoose from 'mongoose';

const incidentUpdateSchema = new mongoose.Schema(
  {
    emergencyId: { type: String, required: true, index: true },
    incidentRef: { type: mongoose.Schema.Types.ObjectId, ref: 'EmergencyReport', default: null },
    status: { type: String, required: true },
    departmentId: { type: String, default: '' },
    actorName: { type: String, default: 'System' },
    actorRole: { type: String, default: 'system' },
    note: { type: String, default: '' },
    assignedTeam: { type: mongoose.Schema.Types.Mixed, default: null },
    rejectionReason: { type: String, default: '' },
  },
  {
    timestamps: true,
    collection: 'incident_updates',
  }
);

export const IncidentUpdate = mongoose.model('IncidentUpdate', incidentUpdateSchema);
