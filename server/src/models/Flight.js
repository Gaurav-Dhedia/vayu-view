import mongoose from 'mongoose';
import { FLIGHT_STATUSES } from '../constants/aviation.js';

const flightSchema = new mongoose.Schema(
  {
    flightNumber: { type: String, required: true, uppercase: true, trim: true }, // e.g. "VO-102"
    airlineId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    aircraftId: { type: mongoose.Schema.Types.ObjectId, ref: 'Aircraft', required: true },
    originAirportId: { type: mongoose.Schema.Types.ObjectId, ref: 'Airport', required: true },
    destinationAirportId: { type: mongoose.Schema.Types.ObjectId, ref: 'Airport', required: true },
    schedule: {
      scheduledDeparture: { type: Date, required: true },
      estimatedDeparture: { type: Date, required: true },
      actualDeparture: { type: Date, default: null },
      scheduledArrival: { type: Date, required: true },
      estimatedArrival: { type: Date, required: true },
      actualArrival: { type: Date, default: null },
      plannedDurationMinutes: { type: Number, required: true, min: 10 },
      actualDurationMinutes: { type: Number, default: null },
    },
    assignedResources: {
      departureRunwayId: { type: mongoose.Schema.Types.ObjectId, ref: 'Runway', default: null },
      arrivalRunwayId: { type: mongoose.Schema.Types.ObjectId, ref: 'Runway', default: null },
      departureGateId: { type: mongoose.Schema.Types.ObjectId, ref: 'Gate', default: null },
      arrivalGateId: { type: mongoose.Schema.Types.ObjectId, ref: 'Gate', default: null },
      parkingStandId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingStand', default: null },
    },
    status: { type: String, enum: FLIGHT_STATUSES, default: 'SCHEDULED' },
    delayMinutes: { type: Number, default: 0 },
    cancellationReason: { type: String, default: null, trim: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

flightSchema.index({ flightNumber: 1, 'schedule.scheduledDeparture': 1 });
flightSchema.index({ originAirportId: 1, 'schedule.scheduledDeparture': 1 });
flightSchema.index({ destinationAirportId: 1, 'schedule.scheduledArrival': 1 });
flightSchema.index({ aircraftId: 1, 'schedule.scheduledDeparture': 1 });
flightSchema.index({ status: 1 });

export const Flight = mongoose.model('Flight', flightSchema);