import mongoose from 'mongoose';
import { AIRPORT_STATUSES } from '../constants/aviation.js';

const airportSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    iataCode: { type: String, required: true, unique: true, uppercase: true, minlength: 3, maxlength: 3 },
    icaoCode: { type: String, required: true, unique: true, uppercase: true, minlength: 4, maxlength: 4 },
    city: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true }, // [longitude, latitude]
    },
    timezone: { type: String, required: true, default: 'Asia/Kolkata' },
    airportType: {
      type: String,
      enum: ['INTERNATIONAL', 'DOMESTIC', 'CARGO', 'REGIONAL', 'VERTIPORT'],
      default: 'INTERNATIONAL',
    },
    operationalStatus: {
      type: String,
      enum: AIRPORT_STATUSES,
      default: 'OPERATIONAL',
    },
    capacityConfig: {
      maxMovementsPerHour: { type: Number, default: 40, min: 1 },
      defaultTurnaroundMinutes: { type: Number, default: 45, min: 10 },
      defaultRunwayBufferMinutes: { type: Number, default: 3, min: 0 },
    },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', default: null },
  },
  { timestamps: true }
);

airportSchema.index({ location: '2dsphere' });
airportSchema.index({ operationalStatus: 1 });

export const Airport = mongoose.model('Airport', airportSchema);