import mongoose from 'mongoose';

const departmentOperatorSchema = new mongoose.Schema(
  {
    operatorId: { type: String, required: true, unique: true, trim: true },
    operatorName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    departmentId: { type: String, required: true, lowercase: true, trim: true, index: true },
    badgeNumber: { type: String, default: '' },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['operator'], default: 'operator' },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    collection: 'department_operators',
  }
);

export const DepartmentOperator = mongoose.model('DepartmentOperator', departmentOperatorSchema);
