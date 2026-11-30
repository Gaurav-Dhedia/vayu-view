import mongoose from 'mongoose';
import { AIRCRAFT_CATEGORIES, AIRCRAFT_STATUSES } from '../constants/aviation.js';

const aircraftSchema = new mongoose.Schema(
  {
    registrationNumber: { type: String, required: true, unique: true, uppercase: true, trim: true }, // e.g. "VT-VYO"
    manufacturer: { type: String, required: true, trim: true }, // Airbus, Boeing, ATR
    model: { type: String, required: true, trim: true },        // A320neo, B787-9
    aircraftType: { type: String, required: true, uppercase: true, trim: true }, // ICAO type: A20N, B789
    category: { type: String, enum: AIRCRAFT_CATEGORIES, required: true },
    airlineId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    seatingCapacity: { type: Number, required: true, min: 1 },
    maxRangeKm: { type: Number, required: true, min: 100 },
    minTurnaroundMinutes: { type: Number, default: 45, min: 10 },
    currentAirportId: { type: mongoose.Schema.Types.ObjectId, ref: 'Airport', required: true, index: true },
    operationalStatus: { type: String, enum: AIRCRAFT_STATUSES, default: 'AVAILABLE', index: true },
    maintenanceStatus: {
      type: String,
      enum: ['AIRWORTHY', 'DUE_SOON', 'IN_MAINTENANCE', 'AOG'],
      default: 'AIRWORTHY',
    },
    lastMaintenanceDate: { type: Date, default: null },
    nextMaintenanceDate: { type: Date, default: null },
    totalFlightHours: { type: Number, default: 0, min: 0 },
    reservationVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

aircraftSchema.index({ airlineId: 1, operationalStatus: 1 });

export const Aircraft = mongoose.model('Aircraft', aircraftSchema);