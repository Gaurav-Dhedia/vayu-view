import mongoose from 'mongoose';
import { AIRCRAFT_CATEGORIES, RESOURCE_STATUSES } from '../constants/aviation.js';

const runwaySchema = new mongoose.Schema(
  {
    airportId: { type: mongoose.Schema.Types.ObjectId, ref: 'Airport', required: true, index: true },
    designation: { type: String, required: true, uppercase: true, trim: true }, // e.g. "09L/27R"
    lengthMeters: { type: Number, required: true, min: 300 },
    widthMeters: { type: Number, required: true, min: 15 },
    surfaceType: {
      type: String,
      enum: ['ASPHALT', 'CONCRETE', 'COMPOSITE', 'GRAVEL'],
      default: 'ASPHALT',
    },
    supportedCategories: {
      type: [String],
      enum: AIRCRAFT_CATEGORIES,
      default: ['LIGHT', 'MEDIUM', 'HEAVY', 'SUPER'],
    },
    status: { type: String, enum: RESOURCE_STATUSES, default: 'AVAILABLE' },
    bufferBeforeMinutes: { type: Number, default: 2, min: 0 },
    bufferAfterMinutes: { type: Number, default: 3, min: 0 },
    reservationVersion: { type: Number, default: 0 }, // Concurrency serialization lock
  },
  { timestamps: true }
);

runwaySchema.index({ airportId: 1, designation: 1 }, { unique: true });
runwaySchema.index({ airportId: 1, status: 1 });

export const Runway = mongoose.model('Runway', runwaySchema);