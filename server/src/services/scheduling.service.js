import mongoose from 'mongoose';
import { Airport } from '../models/Airport.js';
import { Aircraft } from '../models/Aircraft.js';
import { Runway } from '../models/Runway.js';
import { Gate } from '../models/Gate.js';
import { ParkingStand } from '../models/ParkingStand.js';
import { Flight } from '../models/Flight.js';
import { ResourceReservation } from '../models/ResourceReservation.js';
import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { calculateHaversineDistanceKm } from '../utils/geoUtils.js';
import { recordAudit } from '../utils/auditLogger.js';
import {
  evaluateSingleResource,
  evaluateAirportHourlyCapacity,
  logDetectedConflicts,
} from './conflictEngine.service.js';

const addMinutes = (date, mins) => new Date(new Date(date).getTime() + mins * 60 * 1000);

const LOCK_MODEL_MAP = {
  AIRCRAFT: Aircraft,
  RUNWAY: Runway,
  GATE: Gate,
  PARKING_STAND: ParkingStand,
};

/**
 * Acquires a WiredTiger document write lock on each involved resource inside the active MongoDB transaction
 * to serialize concurrent booking requests.
 */
const acquireResourceLocks = async (resourceChecks, session) => {
  // Sort by resourceId string to avoid any cross-resource deadlock ordering
  const sorted = [...resourceChecks].sort((a, b) => String(a.resourceId).localeCompare(String(b.resourceId)));
  const seen = new Set();

  for (const item of sorted) {
    const key = `${item.resourceType}:${item.resourceId}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const Model = LOCK_MODEL_MAP[item.resourceType];
    if (Model) {
      await Model.findByIdAndUpdate(
        item.resourceId,
        { $inc: { reservationVersion: 1 } },
        { session }
      );
    }
  }
};

/**
 * Builds the time intervals for all operational resources required by a flight leg.
 */
const buildFlightResourcePlan = ({
  aircraft,
  originAirportId,
  destinationAirportId,
  departureTime,
  arrivalTime,
  assignedResources = {},
}) => {
  const turnaroundMins = aircraft.minTurnaroundMinutes || 45;
  const plan = [
    {
      resourceType: 'AIRCRAFT',
      resourceId: aircraft._id,
      airportId: originAirportId,
      purpose: 'AIRCRAFT_LEG',
      // Aircraft is occupied from pre-flight prep (30m before dep) through post-arrival turnaround
      startTime: addMinutes(departureTime, -30),
      endTime: addMinutes(arrivalTime, turnaroundMins),
      notes: 'Aircraft flight leg + turnaround window',
    },
  ];

  if (assignedResources.departureRunwayId) {
    plan.push({
      resourceType: 'RUNWAY',
      resourceId: assignedResources.departureRunwayId,
      airportId: originAirportId,
      purpose: 'DEPARTURE_RUNWAY',
      startTime: addMinutes(departureTime, -3),
      endTime: addMinutes(departureTime, 4),
      notes: 'Departure runway takeoff slot',
    });
  }

  if (assignedResources.arrivalRunwayId) {
    plan.push({
      resourceType: 'RUNWAY',
      resourceId: assignedResources.arrivalRunwayId,
      airportId: destinationAirportId,
      purpose: 'ARRIVAL_RUNWAY',
      startTime: addMinutes(arrivalTime, -4),
      endTime: addMinutes(arrivalTime, 3),
      notes: 'Arrival runway landing slot',
    });
  }

  if (assignedResources.departureGateId) {
    plan.push({
      resourceType: 'GATE',
      resourceId: assignedResources.departureGateId,
      airportId: originAirportId,
      purpose: 'DEPARTURE_GATE',
      startTime: addMinutes(departureTime, -45),
      endTime: new Date(departureTime),
      notes: 'Departure boarding gate window',
    });
  }

  if (assignedResources.arrivalGateId) {
    plan.push({
      resourceType: 'GATE',
      resourceId: assignedResources.arrivalGateId,
      airportId: destinationAirportId,
      purpose: 'ARRIVAL_GATE',
      startTime: new Date(arrivalTime),
      endTime: addMinutes(arrivalTime, turnaroundMins),
      notes: 'Arrival gate disembarkation & turnaround',
    });
  }

  if (assignedResources.parkingStandId) {
    plan.push({
      resourceType: 'PARKING_STAND',
      resourceId: assignedResources.parkingStandId,
      airportId: destinationAirportId,
      purpose: 'PARKING_STAND',
      startTime: new Date(arrivalTime),
      endTime: addMinutes(arrivalTime, turnaroundMins),
      notes: 'Arrival apron parking stand',
    });
  }

  return plan;
};

/**
 * Validates and atomically schedules a new flight with all requested resource reservations.
 */
export const scheduleNewFlight = async ({ payload, userId, io = null }) => {
  const {
    flightNumber,
    airlineId,
    aircraftId,
    originAirportId,
    destinationAirportId,
    scheduledDeparture,
    plannedDurationMinutes,
    assignedResources = {},
  } = payload;

  if (originAirportId === destinationAirportId) {
    throw new ApiError(400, 'Origin airport and destination airport must be different.');
  }

  const [originAirport, destAirport, aircraft] = await Promise.all([
    Airport.findById(originAirportId),
    Airport.findById(destinationAirportId),
    Aircraft.findById(aircraftId),
  ]);

  if (!originAirport) throw new ApiError(404, 'Origin airport not found.');
  if (!destAirport) throw new ApiError(404, 'Destination airport not found.');
  if (!aircraft) throw new ApiError(404, 'Assigned aircraft not found.');

  // Validate route distance vs aircraft max range
  const routeDistanceKm = calculateHaversineDistanceKm(
    originAirport.location.coordinates,
    destAirport.location.coordinates
  );
  if (routeDistanceKm > aircraft.maxRangeKm) {
    throw new ApiError(
      400,
      `Route distance (${routeDistanceKm} km) exceeds ${aircraft.registrationNumber}'s maximum range (${aircraft.maxRangeKm} km).`
    );
  }

  const depTime = new Date(scheduledDeparture);
  const arrTime = addMinutes(depTime, plannedDurationMinutes);

  const resourcePlan = buildFlightResourcePlan({
    aircraft,
    originAirportId,
    destinationAirportId,
    departureTime: depTime,
    arrivalTime: arrTime,
    assignedResources,
  });

  const session = await mongoose.startSession();
  let createdFlight = null;
  let detectedConflicts = [];

  try {
    await session.withTransaction(async () => {
      // 1. Serialize concurrent scheduling attempts on identical resources
      await acquireResourceLocks(resourcePlan, session);

      // 2. Run conflict detection across every planned resource
      const evaluatedItems = [];
      for (const item of resourcePlan) {
        const result = await evaluateSingleResource({
          resourceType: item.resourceType,
          resourceId: item.resourceId,
          airportId: item.airportId,
          aircraftCategory: aircraft.category,
          startTime: item.startTime,
          endTime: item.endTime,
          session,
        });

        if (result.hasConflict) {
          detectedConflicts.push(...result.conflicts);
        } else {
          evaluatedItems.push({
            ...item,
            effectiveStartTime: result.effectiveStart,
            effectiveEndTime: result.effectiveEnd,
          });
        }
      }

      // 3. Evaluate airport hourly runway movement capacities
      const [depCapConflict, arrCapConflict] = await Promise.all([
        evaluateAirportHourlyCapacity({ airportId: originAirportId, movementTime: depTime, session }),
        evaluateAirportHourlyCapacity({ airportId: destinationAirportId, movementTime: arrTime, session }),
      ]);
      if (depCapConflict) detectedConflicts.push(depCapConflict);
      if (arrCapConflict) detectedConflicts.push(arrCapConflict);

      if (detectedConflicts.length > 0) {
        throw new ApiError(
          409,
          `Scheduling rejected due to ${detectedConflicts.length} operational resource conflict(s).`,
          detectedConflicts,
          { conflicts: detectedConflicts }
        );
      }

      // 4. Commit Flight & Confirmed ResourceReservations atomically
      const [flight] = await Flight.create(
        [
          {
            flightNumber: flightNumber.toUpperCase(),
            airlineId,
            aircraftId,
            originAirportId,
            destinationAirportId,
            schedule: {
              scheduledDeparture: depTime,
              estimatedDeparture: depTime,
              scheduledArrival: arrTime,
              estimatedArrival: arrTime,
              plannedDurationMinutes,
            },
            assignedResources,
            status: 'SCHEDULED',
            createdBy: userId,
          },
        ],
        { session }
      );

      await ResourceReservation.insertMany(
        evaluatedItems.map((item) => ({
          resourceType: item.resourceType,
          resourceId: item.resourceId,
          airportId: item.airportId,
          flightId: flight._id,
          purpose: item.purpose,
          startTime: item.startTime,
          endTime: item.endTime,
          effectiveStartTime: item.effectiveStartTime,
          effectiveEndTime: item.effectiveEndTime,
          status: 'CONFIRMED',
          notes: item.notes,
        })),
        { session }
      );

      await recordAudit(
        {
          actorId: userId,
          action: 'FLIGHT_SCHEDULED',
          entityType: 'Flight',
          entityId: flight._id,
          details: { flightNumber: flight.flightNumber, depTime, arrTime },
        },
        session
      );

      createdFlight = flight;
    });
  } catch (error) {
    if (error.statusCode === 409 && detectedConflicts.length > 0) {
      // Persist conflict audit records & emit real-time alert after transaction abort
      const savedConflicts = await logDetectedConflicts(detectedConflicts, null);
      await Notification.create({
        airportId: originAirportId,
        targetRoles: ['SUPER_ADMIN', 'AIRPORT_ADMIN', 'FLIGHT_OPS_MANAGER'],
        category: 'CONFLICT',
        severity: 'CRITICAL',
        title: `Scheduling Conflict Blocked: ${flightNumber.toUpperCase()}`,
        message: detectedConflicts[0].description,
        metadata: { conflictIds: savedConflicts.map((c) => c._id) },
      });

      if (io) {
        io.emit('conflict:detected', { flightNumber, conflicts: savedConflicts });
      }
    }
    throw error;
  } finally {
    await session.endSession();
  }

  if (io && createdFlight) {
    io.emit('flight:scheduled', createdFlight);
  }

  return Flight.findById(createdFlight._id)
    .populate('airlineId', 'name code')
    .populate('aircraftId', 'registrationNumber model aircraftType category')
    .populate('originAirportId', 'iataCode icaoCode name timezone')
    .populate('destinationAirportId', 'iataCode icaoCode name timezone')
    .populate('assignedResources.departureRunwayId', 'designation')
    .populate('assignedResources.arrivalRunwayId', 'designation')
    .populate('assignedResources.departureGateId', 'gateNumber terminal')
    .populate('assignedResources.arrivalGateId', 'gateNumber terminal')
    .populate('assignedResources.parkingStandId', 'standNumber standType');
};

/**
 * Reschedules an existing flight (and/or updates its assigned resources) with full conflict validation.
 */
export const rescheduleExistingFlight = async ({ flightId, updates, userId, io = null }) => {
  const existingFlight = await Flight.findById(flightId);
  if (!existingFlight) throw new ApiError(404, 'Flight not found.');
  if (['CANCELLED', 'ARRIVED'].includes(existingFlight.status)) {
    throw new ApiError(400, `Cannot reschedule a flight with status '${existingFlight.status}'.`);
  }

  const aircraftId = updates.aircraftId || existingFlight.aircraftId;
  const aircraft = await Aircraft.findById(aircraftId);
  if (!aircraft) throw new ApiError(404, 'Aircraft not found.');

  const depTime = updates.scheduledDeparture
    ? new Date(updates.scheduledDeparture)
    : existingFlight.schedule.scheduledDeparture;
  const duration = updates.plannedDurationMinutes || existingFlight.schedule.plannedDurationMinutes;
  const arrTime = addMinutes(depTime, duration);

  const mergedResources = {
    ...existingFlight.assignedResources.toObject(),
    ...(updates.assignedResources || {}),
  };

  const resourcePlan = buildFlightResourcePlan({
    aircraft,
    originAirportId: existingFlight.originAirportId,
    destinationAirportId: existingFlight.destinationAirportId,
    departureTime: depTime,
    arrivalTime: arrTime,
    assignedResources: mergedResources,
  });

  const session = await mongoose.startSession();
  let detectedConflicts = [];

  try {
    await session.withTransaction(async () => {
      await acquireResourceLocks(resourcePlan, session);

      const evaluatedItems = [];
      for (const item of resourcePlan) {
        const result = await evaluateSingleResource({
          resourceType: item.resourceType,
          resourceId: item.resourceId,
          airportId: item.airportId,
          aircraftCategory: aircraft.category,
          startTime: item.startTime,
          endTime: item.endTime,
          excludeFlightId: existingFlight._id, // Ignore self when rescheduling
          session,
        });

        if (result.hasConflict) {
          detectedConflicts.push(...result.conflicts);
        } else {
          evaluatedItems.push({
            ...item,
            effectiveStartTime: result.effectiveStart,
            effectiveEndTime: result.effectiveEnd,
          });
        }
      }

      if (detectedConflicts.length > 0) {
        throw new ApiError(
          409,
          `Reschedule rejected due to ${detectedConflicts.length} resource conflict(s).`,
          detectedConflicts,
          { conflicts: detectedConflicts }
        );
      }

      // Release old reservations for this flight and insert updated ones
      await ResourceReservation.updateMany(
        { flightId: existingFlight._id, status: 'CONFIRMED' },
        { status: 'RELEASED', notes: 'Released due to flight reschedule' },
        { session }
      );

      await ResourceReservation.insertMany(
        evaluatedItems.map((item) => ({
          resourceType: item.resourceType,
          resourceId: item.resourceId,
          airportId: item.airportId,
          flightId: existingFlight._id,
          purpose: item.purpose,
          startTime: item.startTime,
          endTime: item.endTime,
          effectiveStartTime: item.effectiveStartTime,
          effectiveEndTime: item.effectiveEndTime,
          status: 'CONFIRMED',
          notes: item.notes,
        })),
        { session }
      );

      existingFlight.aircraftId = aircraft._id;
      existingFlight.schedule.scheduledDeparture = depTime;
      existingFlight.schedule.estimatedDeparture = depTime;
      existingFlight.schedule.scheduledArrival = arrTime;
      existingFlight.schedule.estimatedArrival = arrTime;
      existingFlight.schedule.plannedDurationMinutes = duration;
      existingFlight.assignedResources = mergedResources;
      await existingFlight.save({ session });

      await recordAudit(
        {
          actorId: userId,
          action: 'FLIGHT_RESCHEDULED',
          entityType: 'Flight',
          entityId: existingFlight._id,
          details: { depTime, arrTime, mergedResources },
        },
        session
      );
    });
  } catch (error) {
    if (error.statusCode === 409 && detectedConflicts.length > 0) {
      await logDetectedConflicts(detectedConflicts, existingFlight._id);
    }
    throw error;
  } finally {
    await session.endSession();
  }

  if (io) io.emit('flight:updated', existingFlight);
  return Flight.findById(existingFlight._id);
};

/**
 * Records a flight delay, shifts estimated times & resource reservations, and flags any downstream conflicts.
 */
export const applyFlightDelay = async ({ flightId, delayMinutes, reason = '', userId, io = null }) => {
  const flight = await Flight.findById(flightId);
  if (!flight) throw new ApiError(404, 'Flight not found.');
  if (['CANCELLED', 'ARRIVED'].includes(flight.status)) {
    throw new ApiError(400, `Cannot apply delay to a flight with status '${flight.status}'.`);
  }

  const aircraft = await Aircraft.findById(flight.aircraftId);
  const newEstDep = addMinutes(flight.schedule.scheduledDeparture, delayMinutes);
  const newEstArr = addMinutes(flight.schedule.scheduledArrival, delayMinutes);

  const resourcePlan = buildFlightResourcePlan({
    aircraft,
    originAirportId: flight.originAirportId,
    destinationAirportId: flight.destinationAirportId,
    departureTime: newEstDep,
    arrivalTime: newEstArr,
    assignedResources: flight.assignedResources.toObject(),
  });

  // Check if shifting the flight causes new downstream conflicts
  const downstreamConflicts = [];
  for (const item of resourcePlan) {
    const res = await evaluateSingleResource({
      resourceType: item.resourceType,
      resourceId: item.resourceId,
      airportId: item.airportId,
      aircraftCategory: aircraft?.category,
      startTime: item.startTime,
      endTime: item.endTime,
      excludeFlightId: flight._id,
    });
    if (res.hasConflict) downstreamConflicts.push(...res.conflicts);
  }

  // Update flight delay state and shift reservations
  flight.delayMinutes = delayMinutes;
  flight.schedule.estimatedDeparture = newEstDep;
  flight.schedule.estimatedArrival = newEstArr;
  flight.status = 'DELAYED';
  await flight.save();

  const shiftMs = delayMinutes * 60 * 1000;
  const activeReservations = await ResourceReservation.find({ flightId: flight._id, status: 'CONFIRMED' });
  for (const r of activeReservations) {
    r.startTime = new Date(r.startTime.getTime() + shiftMs);
    r.endTime = new Date(r.endTime.getTime() + shiftMs);
    r.effectiveStartTime = new Date(r.effectiveStartTime.getTime() + shiftMs);
    r.effectiveEndTime = new Date(r.effectiveEndTime.getTime() + shiftMs);
    if (downstreamConflicts.length > 0) {
      r.status = 'CONFLICTED';
    }
    await r.save();
  }

  let loggedConflicts = [];
  if (downstreamConflicts.length > 0) {
    loggedConflicts = await logDetectedConflicts(downstreamConflicts, flight._id);
  }

  await Notification.create({
    airportId: flight.originAirportId,
    targetRoles: ['SUPER_ADMIN', 'AIRPORT_ADMIN', 'FLIGHT_OPS_MANAGER'],
    category: 'DELAY',
    severity: downstreamConflicts.length > 0 ? 'CRITICAL' : 'WARNING',
    title: `Flight ${flight.flightNumber} Delayed by ${delayMinutes} mins`,
    message:
      downstreamConflicts.length > 0
        ? `Delay caused ${downstreamConflicts.length} downstream resource conflict(s). Triage required in Conflict Center.`
        : `Estimated departure shifted to ${newEstDep.toISOString()}. ${reason}`,
  });

  await recordAudit({
    actorId: userId,
    action: 'FLIGHT_DELAYED',
    entityType: 'Flight',
    entityId: flight._id,
    details: { delayMinutes, reason, conflictsTriggered: loggedConflicts.length },
  });

  if (io) {
    io.emit('flight:delayed', { flight, conflicts: loggedConflicts });
  }

  return { flight, downstreamConflicts: loggedConflicts };
};

/**
 * Cancels a flight and immediately releases all confirmed resource reservations.
 */
export const cancelExistingFlight = async ({ flightId, cancellationReason, userId, io = null }) => {
  const session = await mongoose.startSession();
  let updatedFlight = null;

  try {
    await session.withTransaction(async () => {
      const flight = await Flight.findById(flightId).session(session);
      if (!flight) throw new ApiError(404, 'Flight not found.');
      if (flight.status === 'CANCELLED') {
        throw new ApiError(400, 'Flight is already cancelled.');
      }

      flight.status = 'CANCELLED';
      flight.cancellationReason = cancellationReason || 'Operational cancellation';
      await flight.save({ session });

      await ResourceReservation.updateMany(
        { flightId: flight._id, status: { $in: ['CONFIRMED', 'CONFLICTED'] } },
        { status: 'RELEASED', notes: `Released upon flight cancellation: ${flight.cancellationReason}` },
        { session }
      );

      await recordAudit(
        {
          actorId: userId,
          action: 'FLIGHT_CANCELLED',
          entityType: 'Flight',
          entityId: flight._id,
          details: { flightNumber: flight.flightNumber, cancellationReason: flight.cancellationReason },
        },
        session
      );

      updatedFlight = flight;
    });
  } finally {
    await session.endSession();
  }

  await Notification.create({
    airportId: updatedFlight.originAirportId,
    targetRoles: ['SUPER_ADMIN', 'AIRPORT_ADMIN', 'FLIGHT_OPS_MANAGER'],
    category: 'CANCELLATION',
    severity: 'WARNING',
    title: `Flight ${updatedFlight.flightNumber} Cancelled`,
    message: `All runway, gate, stand, and aircraft reservations have been released. Reason: ${updatedFlight.cancellationReason}`,
  });

  if (io) io.emit('flight:cancelled', updatedFlight);
  return updatedFlight;
};