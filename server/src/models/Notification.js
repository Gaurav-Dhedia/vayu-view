import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    airportId: { type: mongoose.Schema.Types.ObjectId, ref: 'Airport', default: null, index: true },
    targetRoles: [{ type: String }],
    category: {
      type: String,
      enum: [
        'CONFLICT',
        'DELAY',
        'CANCELLATION',
        'RUNWAY_CLOSURE',
        'MAINTENANCE',
        'CAPACITY',
        'TURNAROUND',
        'SYSTEM',
      ],
      required: true,
    },
    severity: { type: String, enum: ['INFO', 'WARNING', 'CRITICAL'], default: 'INFO' },
    title: { type: String, required: true },
    message: { type: String, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

notificationSchema.index({ createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);