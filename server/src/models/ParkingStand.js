import mongoose from 'mongoose';
import { AIRCRAFT_CATEGORIES, RESOURCE_STATUSES } from '../constants/aviation.js';

const parkingStandSchema = new mongoose.Schema(
  {
    airportId: { type: mongoose.Schema.Types.ObjectId, ref: 'Airport', required: true, index: true },
    standNumber: { type: String, required: true, uppercase: true, trim: true }, // e.g. "S104"
    standType: {
      type: String,
      enum: ['CONTACT', 'REMOTE', 'CARGO', 'HANGAR', 'VERTIPAD'],
      default: 'REMOTE',
    },
    supportedCategories: {
      type: [String],
      enum: AIRCRAFT_CATEGORIES,
      default: ['LIGHT', 'MEDIUM', 'HEAVY', 'SUPER'],
    },
    status: { type: String, enum: RESOURCE_STATUSES, default: 'AVAILABLE' },
    bufferBeforeMinutes: { type: Number, default: 5, min: 0 },
    bufferAfterMinutes: { type: Number, default: 5, min: 0 },
    reservationVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

parkingStandSchema.index({ airportId: 1, standNumber: 1 }, { unique: true });
parkingStandSchema.index({ airportId: 1, status: 1 });

export const ParkingStand = mongoose.model('ParkingStand', parkingStandSchema);