import { Airport } from '../models/Airport.js';
import { Runway } from '../models/Runway.js';
import { Gate } from '../models/Gate.js';
import { ParkingStand } from '../models/ParkingStand.js';
import { Aircraft } from '../models/Aircraft.js';
import { ResourceReservation } from '../models/ResourceReservation.js';
import { Conflict } from '../models/Conflict.js';

const RESOURCE_MODEL_MAP = {
  RUNWAY: Runway,
  GATE: Gate,
  PARKING_STAND: ParkingStand,
  AIRCRAFT: Aircraft,
};

const CONFLICT_TYPE_MAP = {
  RUNWAY: 'RUNWAY_OVERLAP',
  GATE: 'GATE_OVERLAP',
  PARKING_STAND: 'STAND_OVERLAP',
  AIRCRAFT: 'AIRCRAFT_OVERLAP',
};

const addMinutes = (date, mins) => new Date(new Date(date).getTime() + mins * 60 * 1000);

export const getResourceLabel = (resourceType, doc) => {
  if (!doc) return 'Unknown Resource';
  if (resourceType === 'RUNWAY') return `Runway ${doc.designation}`;
  if (resourceType === 'GATE') return `Gate ${doc.gateNumber} (${doc.terminal})`;
  if (resourceType === 'PARKING_STAND') return `Stand ${doc.standNumber}`;
  if (resourceType === 'AIRCRAFT') return `Aircraft ${doc.registrationNumber} (${doc.aircraftType})`;
  return String(doc._id);
};

/**
 * Finds alternative free sibling resources at the same airport AND the next conflict-free slot on the requested resource.
 */
const findResourceAlternatives = async ({
  resourceType,
  resourceDoc,
  airportId,
  aircraftCategory,
  startTime,
  endTime,
  preBuffer,
  postBuffer,
  excludeFlightId,
  session,
}) => {
  const alternatives = [];
  const durationMs = new Date(endTime).getTime() - new Date(startTime).getTime();
  const effectiveStart = addMinutes(startTime, -preBuffer);
  const effectiveEnd = addMinutes(endTime, postBuffer);

  // 1. Check sibling infrastructure at the same airport
  if (airportId && ['RUNWAY', 'GATE', 'PARKING_STAND'].includes(resourceType)) {
    const Model = RESOURCE_MODEL_MAP[resourceType];
    const siblings = await Model.find({
      airportId,
      _id: { $ne: resourceDoc._id },
      status: { $in: ['AVAILABLE', 'OCCUPIED'] },
      ...(aircraftCategory ? { supportedCategories: aircraftCategory } : {}),
    })
      .session(session)
      .lean();

    for (const sibling of siblings) {
      const sibPre = sibling.bufferBeforeMinutes ?? preBuffer;
      const sibPost = sibling.bufferAfterMinutes ?? postBuffer;
      const sibEffStart = addMinutes(startTime, -sibPre);
      const sibEffEnd = addMinutes(endTime, sibPost);

      const overlapping = await ResourceReservation.exists({
        resourceType,
        resourceId: sibling._id,
        status: 'CONFIRMED',
        ...(excludeFlightId ? { flightId: { $ne: excludeFlightId } } : {}),
        effectiveStartTime: { $lt: sibEffEnd },
        effectiveEndTime: { $gt: sibEffStart },
      }).session(session);

      if (!overlapping) {
        alternatives.push({
          type: 'ALTERNATIVE_RESOURCE',
          resourceType,
          resourceId: sibling._id,
          label: getResourceLabel(resourceType, sibling),
          availableStart: new Date(startTime).toISOString(),
          availableEnd: new Date(endTime).toISOString(),
        });
      }
    }
  }

  // 2. Find earliest conflict-free time window on the originally requested resource
  const upcomingReservations = await ResourceReservation.find({
    resourceType,
    resourceId: resourceDoc._id,
    status: 'CONFIRMED',
    ...(excludeFlightId ? { flightId: { $ne: excludeFlightId } } : {}),
    effectiveEndTime: { $gt: effectiveStart },
  })
    .sort({ effectiveStartTime: 1 })
    .session(session)
    .lean();

  let candidateStart = new Date(startTime);
  for (const resv of upcomingReservations) {
    const candEffStart = addMinutes(candidateStart, -preBuffer);
    const candEffEnd = addMinutes(new Date(candidateStart.getTime() + durationMs), postBuffer);

    if (candEffStart < new Date(resv.effectiveEndTime) && candEffEnd > new Date(resv.effectiveStartTime)) {
      // Shift candidate right after the conflicting reservation's effective end + preBuffer
      candidateStart = addMinutes(resv.effectiveEndTime, preBuffer);
    } else {
      break;
    }
  }

  alternatives.push({
    type: 'ALTERNATIVE_TIME_SLOT',
    resourceType,
    resourceId: resourceDoc._id,
    label: getResourceLabel(resourceType, resourceDoc),
    suggestedStart: candidateStart.toISOString(),
    suggestedEnd: new Date(candidateStart.getTime() + durationMs).toISOString(),
  });

  return alternatives;
};

/**
 * Evaluates a single resource assignment for availability, compatibility, maintenance, and interval overlap.
 * Strict overlap predicate: newEffectiveStart < existingEffectiveEnd AND newEffectiveEnd > existingEffectiveStart
 */
export const evaluateSingleResource = async ({
  resourceType,
  resourceId,
  airportId = null,
  aircraftCategory = null,
  startTime,
  endTime,
  excludeFlightId = null,
  session = null,
}) => {
  const Model = RESOURCE_MODEL_MAP[resourceType];
  if (!Model) {
    throw new Error(`Unsupported resource type: ${resourceType}`);
  }

  const resourceDoc = await Model.findById(resourceId).session(session);
  if (!resourceDoc) {
    return {
      hasConflict: true,
      conflicts: [
        {
          conflictType: 'RESOURCE_CLOSED',
          severity: 'CRITICAL',
          resourceType,
          resourceId,
          resourceLabel: 'Missing Resource',
          description: `${resourceType} with ID ${resourceId} does not exist.`,
          overlapStart: new Date(startTime),
          overlapEnd: new Date(endTime),
          alternatives: [],
        },
      ],
    };
  }

  const label = getResourceLabel(resourceType, resourceDoc);
  const conflicts = [];

  // Check Airport Operational Status
  if (airportId) {
    const airport = await Airport.findById(airportId).session(session);
    if (!airport) {
      conflicts.push({
        conflictType: 'RESOURCE_CLOSED',
        severity: 'CRITICAL',
        airportId,
        resourceType,
        resourceId,
        resourceLabel: label,
        description: 'Associated airport not found.',
        overlapStart: new Date(startTime),
        overlapEnd: new Date(endTime),
        alternatives: [],
      });
    } else if (airport.operationalStatus === 'CLOSED') {
      conflicts.push({
        conflictType: 'RESOURCE_CLOSED',
        severity: 'CRITICAL',
        airportId,
        resourceType,
        resourceId,
        resourceLabel: label,
        description: `Airport ${airport.iataCode} (${airport.name}) is currently CLOSED to flight operations.`,
        overlapStart: new Date(startTime),
        overlapEnd: new Date(endTime),
        alternatives: [],
      });
    }
  }

  // Check Resource Operational & Maintenance Status
  if (resourceType === 'AIRCRAFT') {
    const blockedStatuses = ['UNDER_MAINTENANCE', 'GROUNDED', 'RETIRED'];
    if (blockedStatuses.includes(resourceDoc.operationalStatus) || resourceDoc.maintenanceStatus === 'AOG') {
      conflicts.push({
        conflictType: 'MAINTENANCE_VIOLATION',
        severity: 'CRITICAL',
        airportId,
        resourceType,
        resourceId,
        resourceLabel: label,
        description: `${label} is unavailable (status: ${resourceDoc.operationalStatus}, maintenance: ${resourceDoc.maintenanceStatus}).`,
        overlapStart: new Date(startTime),
        overlapEnd: new Date(endTime),
        alternatives: [],
      });
    }
  } else {
    if (['CLOSED', 'MAINTENANCE'].includes(resourceDoc.status)) {
      const alternatives = await findResourceAlternatives({
        resourceType,
        resourceDoc,
        airportId,
        aircraftCategory,
        startTime,
        endTime,
        preBuffer: resourceDoc.bufferBeforeMinutes || 0,
        postBuffer: resourceDoc.bufferAfterMinutes || 0,
        excludeFlightId,
        session,
      });

      conflicts.push({
        conflictType: resourceDoc.status === 'MAINTENANCE' ? 'MAINTENANCE_VIOLATION' : 'RESOURCE_CLOSED',
        severity: 'CRITICAL',
        airportId,
        resourceType,
        resourceId,
        resourceLabel: label,
        description: `${label} is currently ${resourceDoc.status}.`,
        overlapStart: new Date(startTime),
        overlapEnd: new Date(endTime),
        alternatives,
      });
    }

    // Check Aircraft Wake/Size Category Compatibility
    if (
      aircraftCategory &&
      Array.isArray(resourceDoc.supportedCategories) &&
      !resourceDoc.supportedCategories.includes(aircraftCategory)
    ) {
      conflicts.push({
        conflictType: 'INCOMPATIBLE_RESOURCE',
        severity: 'HIGH',
        airportId,
        resourceType,
        resourceId,
        resourceLabel: label,
        description: `${label} does not support aircraft category '${aircraftCategory}'. Supported: ${resourceDoc.supportedCategories.join(', ')}.`,
        overlapStart: new Date(startTime),
        overlapEnd: new Date(endTime),
        alternatives: [],
      });
    }
  }

  // Configurable buffers (Aircraft uses 0 extra buffer because turnaround is built into its leg window)
  const preBuffer = resourceType === 'AIRCRAFT' ? 0 : resourceDoc.bufferBeforeMinutes ?? 0;
  const postBuffer = resourceType === 'AIRCRAFT' ? 0 : resourceDoc.bufferAfterMinutes ?? 0;

  const effectiveStart = addMinutes(startTime, -preBuffer);
  const effectiveEnd = addMinutes(endTime, postBuffer);

  // Query overlapping confirmed reservations
  const overlappingReservations = await ResourceReservation.find({
    resourceType,
    resourceId,
    status: 'CONFIRMED',
    ...(excludeFlightId ? { flightId: { $ne: excludeFlightId } } : {}),
    effectiveStartTime: { $lt: effectiveEnd },
    effectiveEndTime: { $gt: effectiveStart },
  })
    .populate('flightId', 'flightNumber status')
    .populate('maintenanceId', 'title maintenanceType')
    .session(session)
    .lean();

  if (overlappingReservations.length > 0) {
    const alternatives = await findResourceAlternatives({
      resourceType,
      resourceDoc,
      airportId,
      aircraftCategory,
      startTime,
      endTime,
      preBuffer,
      postBuffer,
      excludeFlightId,
      session,
    });

    for (const existing of overlappingReservations) {
      const overlapStart = new Date(Math.max(effectiveStart.getTime(), new Date(existing.effectiveStartTime).getTime()));
      const overlapEnd = new Date(Math.min(effectiveEnd.getTime(), new Date(existing.effectiveEndTime).getTime()));

      const isMaintenance = existing.purpose === 'MAINTENANCE_BLOCK' || existing.purpose === 'CLOSURE';
      const conflictingLabel = isMaintenance
        ? `Maintenance/Closure (${existing.maintenanceId?.title || existing.notes || 'Scheduled Block'})`
        : `Flight ${existing.flightId?.flightNumber || 'Unknown'}`;

      conflicts.push({
        conflictType: isMaintenance ? 'MAINTENANCE_VIOLATION' : CONFLICT_TYPE_MAP[resourceType],
        severity: 'CRITICAL',
        airportId,
        resourceType,
        resourceId,
        resourceLabel: label,
        conflictingFlightId: existing.flightId?._id || null,
        conflictingFlightNumber: existing.flightId?.flightNumber || null,
        overlapStart,
        overlapEnd,
        description: `${label} is already reserved by ${conflictingLabel} between ${new Date(
          existing.effectiveStartTime
        ).toISOString()} and ${new Date(existing.effectiveEndTime).toISOString()} (including safety buffers).`,
        alternatives,
      });
    }
  }

  return {
    hasConflict: conflicts.length > 0,
    resourceDoc,
    effectiveStart,
    effectiveEnd,
    conflicts,
  };
};

/**
 * Evaluates hourly runway movement capacity at an airport.
 */
export const evaluateAirportHourlyCapacity = async ({
  airportId,
  movementTime,
  excludeFlightId = null,
  session = null,
}) => {
  const airport = await Airport.findById(airportId).session(session);
  if (!airport) return null;

  const hourStart = new Date(movementTime);
  hourStart.setUTCMinutes(0, 0, 0);
  const hourEnd = addMinutes(hourStart, 60);

  const movementsCount = await ResourceReservation.countDocuments({
    airportId,
    resourceType: 'RUNWAY',
    status: 'CONFIRMED',
    ...(excludeFlightId ? { flightId: { $ne: excludeFlightId } } : {}),
    startTime: { $gte: hourStart, $lt: hourEnd },
  }).session(session);

  const maxAllowed = airport.capacityConfig?.maxMovementsPerHour || 40;
  if (movementsCount >= maxAllowed) {
    return {
      conflictType: 'CAPACITY_EXCEEDED',
      severity: 'HIGH',
      airportId,
      resourceType: 'RUNWAY',
      resourceId: airport._id,
      resourceLabel: `${airport.iataCode} Hourly Slot Capacity`,
      overlapStart: hourStart,
      overlapEnd: hourEnd,
      description: `Airport ${airport.iataCode} has reached its configured limit of ${maxAllowed} runway movements/hour (${movementsCount} booked in this UTC hour).`,
      alternatives: [],
    };
  }

  return null;
};

/**
 * Persists detected conflicts into the Conflict collection (outside rolled-back transactions) for Conflict Center triage.
 */
export const logDetectedConflicts = async (conflicts, primaryFlightId = null) => {
  if (!conflicts || conflicts.length === 0) return [];

  const created = [];
  for (const c of conflicts) {
    const randomCode = `CNF-${new Date().getUTCFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const doc = await Conflict.create({
      conflictCode: randomCode,
      conflictType: c.conflictType,
      severity: c.severity || 'HIGH',
      airportId: c.airportId || null,
      resourceType: c.resourceType,
      resourceId: c.resourceId,
      resourceLabel: c.resourceLabel || '',
      primaryFlightId,
      conflictingFlightId: c.conflictingFlightId || null,
      overlapStart: c.overlapStart,
      overlapEnd: c.overlapEnd,
      description: c.description,
      suggestedAlternatives: c.alternatives || [],
      status: 'OPEN',
    });
    created.push(doc);
  }
  return created;
};