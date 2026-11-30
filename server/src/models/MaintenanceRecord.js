import mongoose from 'mongoose';

const maintenanceRecordSchema = new mongoose.Schema(
  {
    targetType: {
      type: String,
      enum: ['AIRCRAFT', 'RUNWAY', 'GATE', 'PARKING_STAND'],
      required: true,
    },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
    airportId: { type: mongoose.Schema.Types.ObjectId, ref: 'Airport', default: null },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    maintenanceType: {
      type: String,
      enum: ['ROUTINE', 'CORRECTIVE', 'EMERGENCY', 'INSPECTION', 'CLOSURE'],
      default: 'ROUTINE',
    },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    blocksOperations: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
      default: 'SCHEDULED',
      index: true,
    },
    assignedEngineer: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

maintenanceRecordSchema.index({ targetType: 1, targetId: 1, startTime: 1 });

export const MaintenanceRecord = mongoose.model('MaintenanceRecord', maintenanceRecordSchema);