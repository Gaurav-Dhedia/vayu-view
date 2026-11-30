import mongoose from 'mongoose';
import { AIRCRAFT_CATEGORIES, RESOURCE_STATUSES } from '../constants/aviation.js';

const gateSchema = new mongoose.Schema(
  {
    airportId: { type: mongoose.Schema.Types.ObjectId, ref: 'Airport', required: true, index: true },
    gateNumber: { type: String, required: true, uppercase: true, trim: true }, // e.g. "A12", "T2-G4"
    terminal: { type: String, required: true, trim: true },
    supportedCategories: {
      type: [String],
      enum: AIRCRAFT_CATEGORIES,
      default: ['LIGHT', 'MEDIUM', 'HEAVY'],
    },
    hasJetBridge: { type: Boolean, default: true },
    status: { type: String, enum: RESOURCE_STATUSES, default: 'AVAILABLE' },
    bufferBeforeMinutes: { type: Number, default: 5, min: 0 },
    bufferAfterMinutes: { type: Number, default: 5, min: 0 },
    reservationVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

gateSchema.index({ airportId: 1, gateNumber: 1 }, { unique: true });
gateSchema.index({ airportId: 1, status: 1 });

export const Gate = mongoose.model('Gate', gateSchema);