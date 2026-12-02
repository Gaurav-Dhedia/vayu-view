import { Turnaround } from '../models/Turnaround.js';
import { Flight } from '../models/Flight.js';
import { Aircraft } from '../models/Aircraft.js';
import { Notification } from '../models/Notification.js';
import { TURNAROUND_MILESTONES } from '../constants/aviation.js';
import { ApiError } from '../utils/ApiError.js';
import { recordAudit } from '../utils/auditLogger.js';

const addMinutes = (date, mins) => new Date(new Date(date).getTime() + mins * 60 * 1000);

/**
 * Initializes a turnaround workflow for an arriving flight (and optional outbound connecting flight).
 */
export const createTurnaroundWorkflow = async ({
  arrivalFlightId,
  departureFlightId = null,
  parkingStandId = null,
  gateId = null,
  plannedDurationMinutes = null,
  userId,
}) => {
  const arrivalFlight = await Flight.findById(arrivalFlightId);
  if (!arrivalFlight) throw new ApiError(404, 'Arrival flight not found.');

  const aircraft = await Aircraft.findById(arrivalFlight.aircraftId);
  const targetDuration = plannedDurationMinutes || aircraft?.minTurnaroundMinutes || 45;
  const baseArrival = arrivalFlight.schedule.actualArrival || arrivalFlight.schedule.estimatedArrival;

  // Scale standard 60-minute milestone offsets proportionally to targetDuration
  const scale = targetDuration / 60;
  const milestones = TURNAROUND_MILESTONES.map((m) => ({
    code: m.code,
    label: m.label,
    plannedTime: addMinutes(baseArrival, Math.round(m.offsetMinutes * scale)),
    actualTime: null,
    status: 'PENDING',
  }));

  const turnaround = await Turnaround.create({
    airportId: arrivalFlight.destinationAirportId,
    aircraftId: arrivalFlight.aircraftId,
    arrivalFlightId: arrivalFlight._id,
    departureFlightId: departureFlightId || null,
    parkingStandId: parkingStandId || arrivalFlight.assignedResources?.parkingStandId || null,
    gateId: gateId || arrivalFlight.assignedResources?.arrivalGateId || null,
    plannedDurationMinutes: targetDuration,
    status: 'PENDING',
    milestones,
  });

  await recordAudit({
    actorId: userId,
    action: 'TURNAROUND_CREATED',
    entityType: 'Turnaround',
    entityId: turnaround._id,
    details: { arrivalFlightId, departureFlightId, targetDuration },
  });

  return turnaround;
};

/**
 * Updates an individual ground turnaround milestone and evaluates whether the outbound departure is at risk.
 */
export const updateTurnaroundMilestone = async ({
  turnaroundId,
  milestoneCode,
  actualTime = new Date(),
  status = 'COMPLETED',
  userId,
  io = null,
}) => {
  const turnaround = await Turnaround.findById(turnaroundId);
  if (!turnaround) throw new ApiError(404, 'Turnaround record not found.');

  const milestone = turnaround.milestones.find((m) => m.code === milestoneCode.toUpperCase());
  if (!milestone) {
    throw new ApiError(404, `Milestone '${milestoneCode}' not found in turnaround workflow.`);
  }

  const timestamp = new Date(actualTime);
  milestone.actualTime = timestamp;
  milestone.status = status;

  // Check if milestone slipped past planned time
  const slipMinutes = Math.round((timestamp.getTime() - new Date(milestone.plannedTime).getTime()) / 60000);
  if (slipMinutes > 5 && status === 'COMPLETED') {
    milestone.status = 'DELAYED';
  }

  // Update overall turnaround status
  const allCompleted = turnaround.milestones.every((m) => ['COMPLETED', 'DELAYED', 'SKIPPED'].includes(m.status));
  const anyDelayed = turnaround.milestones.some((m) => m.status === 'DELAYED');

  if (allCompleted) {
    turnaround.status = 'COMPLETED';
    const firstActual = turnaround.milestones[0]?.actualTime;
    if (firstActual) {
      turnaround.actualDurationMinutes = Math.round((timestamp.getTime() - new Date(firstActual).getTime()) / 60000);
    }
  } else {
    turnaround.status = anyDelayed ? 'DELAYED' : 'IN_PROGRESS';
  }

  // Evaluate outbound departure risk if a connecting departure flight exists
  if (turnaround.departureFlightId && slipMinutes > 5) {
    const depFlight = await Flight.findById(turnaround.departureFlightId);
    if (depFlight) {
      const projectedReadyTime = addMinutes(depFlight.schedule.scheduledDeparture, slipMinutes);
      if (projectedReadyTime > depFlight.schedule.scheduledDeparture) {
        turnaround.departureAtRisk = true;

        await Notification.create({
          airportId: turnaround.airportId,
          targetRoles: ['SUPER_ADMIN', 'AIRPORT_ADMIN', 'FLIGHT_OPS_MANAGER'],
          category: 'TURNAROUND',
          severity: 'WARNING',
          title: `Turnaround Delay Threatens Outbound Flight ${depFlight.flightNumber}`,
          message: `Milestone '${milestone.label}' slipped by ${slipMinutes} mins. Outbound departure ${depFlight.flightNumber} may be delayed.`,
          metadata: { turnaroundId: turnaround._id, departureFlightId: depFlight._id },
        });
      }
    }
  }

  await turnaround.save();

  await recordAudit({
    actorId: userId,
    action: 'TURNAROUND_MILESTONE_UPDATED',
    entityType: 'Turnaround',
    entityId: turnaround._id,
    details: { milestoneCode, status: milestone.status, slipMinutes },
  });

  if (io) io.emit('turnaround:updated', turnaround);
  return turnaround;
};