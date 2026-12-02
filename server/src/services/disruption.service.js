import { ResourceReservation } from '../models/ResourceReservation.js';
import { Runway } from '../models/Runway.js';
import { Gate } from '../models/Gate.js';
import { ParkingStand } from '../models/ParkingStand.js';
import { Aircraft } from '../models/Aircraft.js';
import { Airport } from '../models/Airport.js';
import { ApiError } from '../utils/ApiError.js';

const addMinutes = (date, mins) => new Date(new Date(date).getTime() + mins * 60 * 1000);

/**
 * Non-destructive "What-If" Operational Disruption Simulator.
 * Evaluates cascading flight impacts without modifying live database records.
 */
export const simulateOperationalDisruption = async ({
  scenarioType,
  airportId,
  resourceType = null,
  resourceId = null,
  startTime,
  endTime,
  delayMinutes = 45,
}) => {
  const start = new Date(startTime);
  const end = new Date(endTime);
  if (end <= start) {
    throw new ApiError(400, 'Simulation endTime must be after startTime.');
  }

  const airport = await Airport.findById(airportId).lean();
  if (!airport) throw new ApiError(404, 'Airport not found.');

  // Query confirmed reservations colliding with the simulated disruption window
  const reservationQuery = {
    airportId,
    status: 'CONFIRMED',
    effectiveStartTime: { $lt: end },
    effectiveEndTime: { $gt: start },
    flightId: { $ne: null },
  };

  if (scenarioType === 'RESOURCE_CLOSURE' && resourceType && resourceId) {
    reservationQuery.resourceType = resourceType;
    reservationQuery.resourceId = resourceId;
  } else if (scenarioType === 'AIRCRAFT_GROUNDING' && resourceId) {
    delete reservationQuery.airportId;
    reservationQuery.resourceType = 'AIRCRAFT';
    reservationQuery.resourceId = resourceId;
  }

  const impactedReservations = await ResourceReservation.find(reservationQuery)
    .populate({
      path: 'flightId',
      populate: [
        { path: 'originAirportId', select: 'iataCode' },
        { path: 'destinationAirportId', select: 'iataCode' },
        { path: 'aircraftId', select: 'registrationNumber category' },
      ],
    })
    .lean();

  // Deduplicate impacted flights
  const flightMap = new Map();
  for (const resv of impactedReservations) {
    if (!resv.flightId) continue;
    const fId = String(resv.flightId._id);
    if (!flightMap.has(fId)) {
      flightMap.set(fId, {
        flight: resv.flightId,
        affectedReservations: [],
      });
    }
    flightMap.get(fId).affectedReservations.push(resv);
  }

  // Find alternative sibling resources free during the disruption window
  let alternateResources = [];
  if (scenarioType === 'RESOURCE_CLOSURE' && resourceType && resourceId) {
    const modelMap = { RUNWAY: Runway, GATE: Gate, PARKING_STAND: ParkingStand };
    const Model = modelMap[resourceType];
    if (Model) {
      const siblings = await Model.find({
        airportId,
        _id: { $ne: resourceId },
        status: { $in: ['AVAILABLE', 'OCCUPIED'] },
      }).lean();

      for (const sib of siblings) {
        const busy = await ResourceReservation.exists({
          resourceType,
          resourceId: sib._id,
          status: 'CONFIRMED',
          effectiveStartTime: { $lt: end },
          effectiveEndTime: { $gt: start },
        });
        if (!busy) {
          alternateResources.push({
            id: sib._id,
            label: sib.designation || sib.gateNumber || sib.standNumber,
          });
        }
      }
    }
  }

  const affectedFlightsAnalysis = Array.from(flightMap.values()).map(({ flight, affectedReservations }) => {
    const windowRemainderMins = Math.max(
      15,
      Math.round((end.getTime() - new Date(flight.schedule.scheduledDeparture).getTime()) / 60000)
    );
    const estimatedDelayMins =
      scenarioType === 'AIRCRAFT_GROUNDING'
        ? delayMinutes
        : alternateResources.length > 0
        ? 10 // Minor taxi/re-routing delay if alternate runway/gate is free
        : windowRemainderMins;

    return {
      flightId: flight._id,
      flightNumber: flight.flightNumber,
      route: `${flight.originAirportId?.iataCode} → ${flight.destinationAirportId?.iataCode}`,
      aircraft: flight.aircraftId?.registrationNumber,
      scheduledDeparture: flight.schedule.scheduledDeparture,
      projectedDeparture: addMinutes(flight.schedule.scheduledDeparture, estimatedDelayMins),
      estimatedDelayMinutes: estimatedDelayMins,
      impactedPurposes: affectedReservations.map((r) => r.purpose),
      recommendedAction:
        alternateResources.length > 0
          ? `Reassign to ${alternateResources[0].label}`
          : `Hold departure until ${end.toISOString()} (+${estimatedDelayMins}m)`,
    };
  });

  const totalDelayMinutes = affectedFlightsAnalysis.reduce((sum, f) => sum + f.estimatedDelayMinutes, 0);

  return {
    simulationMode: 'SANDBOX_NON_DESTRUCTIVE',
    disclaimer: 'Simulated operational impact assessment only. Live database schedules were not modified.',
    scenario: {
      scenarioType,
      airport: airport.iataCode,
      resourceType,
      resourceId,
      windowStart: start.toISOString(),
      windowEnd: end.toISOString(),
    },
    impactMetrics: {
      affectedFlightsCount: affectedFlightsAnalysis.length,
      totalProjectedDelayMinutes: totalDelayMinutes,
      averageDelayPerFlight:
        affectedFlightsAnalysis.length > 0 ? Math.round(totalDelayMinutes / affectedFlightsAnalysis.length) : 0,
      availableAlternateResources: alternateResources,
    },
    affectedFlights: affectedFlightsAnalysis,
  };
};