import mongoose from 'mongoose';

const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    type: {
      type: String,
      enum: ['AIRPORT_AUTHORITY', 'AIRLINE', 'HYBRID', 'MRO'],
      required: true,
    },
    country: { type: String, default: 'India', trim: true },
    contactEmail: { type: String, lowercase: true, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Organization = mongoose.model('Organization', organizationSchema);