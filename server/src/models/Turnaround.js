import mongoose from 'mongoose';

const milestoneSchema = new mongoose.Schema(
  {
    code: { type: String, required: true },
    label: { type: String, required: true },
    plannedTime: { type: Date, required: true },
    actualTime: { type: Date, default: null },
    status: {
      type: String,
      enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'DELAYED', 'SKIPPED'],
      default: 'PENDING',
    },
  },
  { _id: false }
);

const turnaroundSchema = new mongoose.Schema(
  {
    airportId: { type: mongoose.Schema.Types.ObjectId, ref: 'Airport', required: true, index: true },
    aircraftId: { type: mongoose.Schema.Types.ObjectId, ref: 'Aircraft', required: true },
    arrivalFlightId: { type: mongoose.Schema.Types.ObjectId, ref: 'Flight', required: true },
    departureFlightId: { type: mongoose.Schema.Types.ObjectId, ref: 'Flight', default: null },
    parkingStandId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingStand', default: null },
    gateId: { type: mongoose.Schema.Types.ObjectId, ref: 'Gate', default: null },
    plannedDurationMinutes: { type: Number, required: true },
    actualDurationMinutes: { type: Number, default: null },
    status: {
      type: String,
      enum: ['PENDING', 'IN_PROGRESS', 'DELAYED', 'COMPLETED'],
      default: 'PENDING',
      index: true,
    },
    departureAtRisk: { type: Boolean, default: false },
    milestones: [milestoneSchema],
  },
  { timestamps: true }
);

turnaroundSchema.index({ arrivalFlightId: 1 });
turnaroundSchema.index({ departureFlightId: 1 });

export const Turnaround = mongoose.model('Turnaround', turnaroundSchema);