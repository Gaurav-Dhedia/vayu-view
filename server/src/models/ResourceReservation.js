import mongoose from 'mongoose';
import {
  RESERVATION_PURPOSES,
  RESERVATION_RESOURCE_TYPES,
  RESERVATION_STATUSES,
} from '../constants/aviation.js';

const resourceReservationSchema = new mongoose.Schema(
  {
    resourceType: { type: String, enum: RESERVATION_RESOURCE_TYPES, required: true },
    resourceId: { type: mongoose.Schema.Types.ObjectId, required: true },
    airportId: { type: mongoose.Schema.Types.ObjectId, ref: 'Airport', default: null },
    flightId: { type: mongoose.Schema.Types.ObjectId, ref: 'Flight', default: null },
    maintenanceId: { type: mongoose.Schema.Types.ObjectId, ref: 'MaintenanceRecord', default: null },
    purpose: { type: String, enum: RESERVATION_PURPOSES, required: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    effectiveStartTime: { type: Date, required: true }, // startTime - preBuffer
    effectiveEndTime: { type: Date, required: true },   // endTime + postBuffer
    status: { type: String, enum: RESERVATION_STATUSES, default: 'CONFIRMED' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

// Primary high-speed interval overlap query index
resourceReservationSchema.index({
  resourceType: 1,
  resourceId: 1,
  status: 1,
  effectiveStartTime: 1,
  effectiveEndTime: 1,
});
resourceReservationSchema.index({ flightId: 1 });
resourceReservationSchema.index({ airportId: 1, effectiveStartTime: 1 });

export const ResourceReservation = mongoose.model('ResourceReservation', resourceReservationSchema);