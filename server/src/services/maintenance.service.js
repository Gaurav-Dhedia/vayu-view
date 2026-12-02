import mongoose from 'mongoose';
import { MaintenanceRecord } from '../models/MaintenanceRecord.js';
import { ResourceReservation } from '../models/ResourceReservation.js';
import { Aircraft } from '../models/Aircraft.js';
import { Runway } from '../models/Runway.js';
import { Gate } from '../models/Gate.js';
import { ParkingStand } from '../models/ParkingStand.js';
import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { recordAudit } from '../utils/auditLogger.js';
import { logDetectedConflicts } from './conflictEngine.service.js';

const TARGET_MODEL_MAP = {
  AIRCRAFT: Aircraft,
  RUNWAY: Runway,
  GATE: Gate,
  PARKING_STAND: ParkingStand,
};

/**
 * Schedules maintenance or a runway/gate closure, creates a blocking reservation window,
 * and flags any existing confirmed flight reservations that collide with the maintenance window.
 */
export const scheduleMaintenanceWindow = async ({ payload, userId, io = null }) => {
  const {
    targetType,
    targetId,
    airportId = null,
    title,
    description = '',
    maintenanceType = 'ROUTINE',
    startTime,
    endTime,
    blocksOperations = true,
    assignedEngineer = '',
  } = payload;

  const start = new Date(startTime);
  const end = new Date(endTime);
  if (end <= start) {
    throw new ApiError(400, 'Maintenance endTime must be after startTime.');
  }

  const Model = TARGET_MODEL_MAP[targetType];
  if (!Model) throw new ApiError(400, `Invalid targetType: ${targetType}`);

  const targetDoc = await Model.findById(targetId);
  if (!targetDoc) throw new ApiError(404, `${targetType} target not found.`);

  const resolvedAirportId = airportId || targetDoc.airportId || targetDoc.currentAirportId || null;

  const session = await mongoose.startSession();
  let maintenanceRecord = null;
  let impactedReservations = [];

  try {
    await session.withTransaction(async () => {
      const [record] = await MaintenanceRecord.create(
        [
          {
            targetType,
            targetId,
            airportId: resolvedAirportId,
            title,
            description,
            maintenanceType,
            startTime: start,
            endTime: end,
            blocksOperations,
            status: 'SCHEDULED',
            assignedEngineer,
            createdBy: userId,
          },
        ],
        { session }
      );

      if (blocksOperations) {
        // Find any already-confirmed flights colliding with this maintenance window
        impactedReservations = await ResourceReservation.find({
          resourceType: targetType,
          resourceId: targetId,
          status: 'CONFIRMED',
          effectiveStartTime: { $lt: end },
          effectiveEndTime: { $gt: start },
        })
          .populate('flightId', 'flightNumber')
          .session(session);

        if (impactedReservations.length > 0) {
          await ResourceReservation.updateMany(
            { _id: { $in: impactedReservations.map((r) => r._id) } },
            { status: 'CONFLICTED' },
            { session }
          );
        }

        // Insert blocking reservation so future flights cannot be scheduled in this window
        await ResourceReservation.create(
          [
            {
              resourceType: targetType,
              resourceId: targetId,
              airportId: resolvedAirportId,
              maintenanceId: record._id,
              purpose: maintenanceType === 'CLOSURE' ? 'CLOSURE' : 'MAINTENANCE_BLOCK',
              startTime: start,
              endTime: end,
              effectiveStartTime: start,
              effectiveEndTime: end,
              status: 'CONFIRMED',
              notes: `${maintenanceType}: ${title}`,
            },
          ],
          { session }
        );
      }

      await recordAudit(
        {
          actorId: userId,
          action: 'MAINTENANCE_SCHEDULED',
          entityType: 'MaintenanceRecord',
          entityId: record._id,
          details: { targetType, targetId, title, startTime: start, endTime: end },
        },
        session
      );

      maintenanceRecord = record;
    });
  } finally {
    await session.endSession();
  }

  // Log conflicts if existing flights were impacted
  if (impactedReservations.length > 0) {
    const conflictsPayload = impactedReservations.map((resv) => ({
      conflictType: 'MAINTENANCE_VIOLATION',
      severity: 'CRITICAL',
      airportId: resolvedAirportId,
      resourceType: targetType,
      resourceId: targetId,
      resourceLabel: `${targetType} (${title})`,
      conflictingFlightId: resv.flightId?._id || null,
      overlapStart: new Date(Math.max(start.getTime(), new Date(resv.effectiveStartTime).getTime())),
      overlapEnd: new Date(Math.min(end.getTime(), new Date(resv.effectiveEndTime).getTime())),
      description: `Scheduled ${maintenanceType} '${title}' overlaps with Flight ${
        resv.flightId?.flightNumber || 'Unknown'
      }.`,
      alternatives: [],
    }));

    await logDetectedConflicts(conflictsPayload, null);
  }

  await Notification.create({
    airportId: resolvedAirportId,
    targetRoles: ['SUPER_ADMIN', 'AIRPORT_ADMIN', 'FLIGHT_OPS_MANAGER', 'MAINTENANCE_MANAGER'],
    category: maintenanceType === 'CLOSURE' ? 'RUNWAY_CLOSURE' : 'MAINTENANCE',
    severity: impactedReservations.length > 0 ? 'CRITICAL' : 'INFO',
    title: `${maintenanceType}: ${title}`,
    message:
      impactedReservations.length > 0
        ? `Scheduled block impacts ${impactedReservations.length} confirmed flight(s). Immediate reassignment required.`
        : `Scheduled from ${start.toISOString()} to ${end.toISOString()}.`,
  });

  if (io) io.emit('maintenance:scheduled', { maintenanceRecord, impactedCount: impactedReservations.length });

  return {
    maintenanceRecord,
    impactedFlightsCount: impactedReservations.length,
    impactedFlights: impactedReservations.map((r) => r.flightId),
  };
};

/**
 * Updates maintenance status (e.g., IN_PROGRESS -> COMPLETED / CANCELLED) and updates target resource availability.
 */
export const updateMaintenanceStatus = async ({ maintenanceId, status, userId, io = null }) => {
  const record = await MaintenanceRecord.findById(maintenanceId);
  if (!record) throw new ApiError(404, 'Maintenance record not found.');

  record.status = status;
  await record.save();

  const Model = TARGET_MODEL_MAP[record.targetType];

  if (status === 'IN_PROGRESS' && record.blocksOperations && Model) {
    if (record.targetType === 'AIRCRAFT') {
      await Model.findByIdAndUpdate(record.targetId, {
        operationalStatus: 'UNDER_MAINTENANCE',
        maintenanceStatus: 'IN_MAINTENANCE',
      });
    } else {
      await Model.findByIdAndUpdate(record.targetId, {
        status: record.maintenanceType === 'CLOSURE' ? 'CLOSED' : 'MAINTENANCE',
      });
    }
  }

  if (['COMPLETED', 'CANCELLED'].includes(status)) {
    await ResourceReservation.updateMany(
      { maintenanceId: record._id, status: 'CONFIRMED' },
      { status: 'RELEASED', notes: `Maintenance ${status.toLowerCase()}` }
    );

    if (Model) {
      if (record.targetType === 'AIRCRAFT') {
        await Model.findByIdAndUpdate(record.targetId, {
          operationalStatus: 'AVAILABLE',
          maintenanceStatus: 'AIRWORTHY',
          ...(status === 'COMPLETED' ? { lastMaintenanceDate: new Date() } : {}),
        });
      } else {
        await Model.findByIdAndUpdate(record.targetId, { status: 'AVAILABLE' });
      }
    }
  }

  await recordAudit({
    actorId: userId,
    action: 'MAINTENANCE_STATUS_UPDATED',
    entityType: 'MaintenanceRecord',
    entityId: record._id,
    details: { status },
  });

  if (io) io.emit('maintenance:updated', record);
  return record;
};