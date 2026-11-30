import mongoose from 'mongoose';
import {
  CONFLICT_SEVERITIES,
  CONFLICT_STATUSES,
  CONFLICT_TYPES,
  RESERVATION_RESOURCE_TYPES,
} from '../constants/aviation.js';

const conflictSchema = new mongoose.Schema(
  {
    conflictCode: { type: String, required: true, unique: true }, // e.g. "CNF-2026-0041"
    conflictType: { type: String, enum: CONFLICT_TYPES, required: true },
    severity: { type: String, enum: CONFLICT_SEVERITIES, default: 'HIGH' },
    airportId: { type: mongoose.Schema.Types.ObjectId, ref: 'Airport', default: null, index: true },
    resourceType: { type: String, enum: RESERVATION_RESOURCE_TYPES, required: true },
    resourceId: { type: mongoose.Schema.Types.ObjectId, required: true },
    resourceLabel: { type: String, default: '' },
    primaryFlightId: { type: mongoose.Schema.Types.ObjectId, ref: 'Flight', default: null },
    conflictingFlightId: { type: mongoose.Schema.Types.ObjectId, ref: 'Flight', default: null },
    overlapStart: { type: Date, required: true },
    overlapEnd: { type: Date, required: true },
    description: { type: String, required: true },
    suggestedAlternatives: { type: [mongoose.Schema.Types.Mixed], default: [] },
    status: { type: String, enum: CONFLICT_STATUSES, default: 'OPEN', index: true },
    acknowledgedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: Date, default: null },
    resolutionNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

conflictSchema.index({ status: 1, severity: 1, createdAt: -1 });

export const Conflict = mongoose.model('Conflict', conflictSchema);