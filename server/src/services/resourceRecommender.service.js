import { Airport } from '../models/Airport.js';
import { Aircraft } from '../models/Aircraft.js';
import { Runway } from '../models/Runway.js';
import { Gate } from '../models/Gate.js';
import { ParkingStand } from '../models/ParkingStand.js';
import { ApiError } from '../utils/ApiError.js';
import { calculateHaversineDistanceKm } from '../utils/geoUtils.js';
import { evaluateSingleResource } from './conflictEngine.service.js';

const addMinutes = (date, mins) => new Date(new Date(date).getTime() + mins * 60 * 1000);

/**
 * Rule-based Resource Allocation Engine:
 * Recommends conflict-free aircraft, departure/arrival runways, gates, and parking stands
 * for a proposed route and schedule window.
 */
export const recommendFlightResources = async ({
  originAirportId,
  destinationAirportId,
  scheduledDeparture,
  plannedDurationMinutes,
  airlineId = null,
}) => {
  if (originAirportId === destinationAirportId) {
    throw new ApiError(400, 'Origin and destination airports must be different.');
  }

  const [originAirport, destAirport] = await Promise.all([
    Airport.findById(originAirportId).lean(),
    Airport.findById(destinationAirportId).lean(),
  ]);

  if (!originAirport || !destAirport) {
    throw new ApiError(404, 'Origin or destination airport not found.');
  }

  const routeDistanceKm = calculateHaversineDistanceKm(
    originAirport.location.coordinates,
    destAirport.location.coordinates
  );

  const depTime = new Date(scheduledDeparture);
  const arrTime = addMinutes(depTime, plannedDurationMinutes);

  // 1. Find range-capable, airworthy candidate aircraft
  const aircraftFilter = {
    operationalStatus: { $in: ['AVAILABLE', 'ON_GROUND'] },
    maintenanceStatus: { $in: ['AIRWORTHY', 'DUE_SOON'] },
    maxRangeKm: { $gte: routeDistanceKm },
    ...(airlineId ? { airlineId } : {}),
  };

  const candidateAircraft = await Aircraft.find(aircraftFilter)
    .populate('airlineId', 'name code')
    .lean();

  const recommendedAircraft = [];
  for (const ac of candidateAircraft) {
    const turnaroundMins = ac.minTurnaroundMinutes || 45;
    const check = await evaluateSingleResource({
      resourceType: 'AIRCRAFT',
      resourceId: ac._id,
      airportId: originAirportId,
      startTime: addMinutes(depTime, -30),
      endTime: addMinutes(arrTime, turnaroundMins),
    });

    if (!check.hasConflict) {
      // Prioritize aircraft already positioned at originAirport
      const isPositionedAtOrigin = String(ac.currentAirportId) === String(originAirportId);
      recommendedAircraft.push({
        ...ac,
        positionedAtOrigin: isPositionedAtOrigin,
        score: isPositionedAtOrigin ? 100 : 75,
      });
    }
  }
  recommendedAircraft.sort((a, b) => b.score - a.score);

  const targetCategory = recommendedAircraft[0]?.category || 'MEDIUM';

  // 2. Helper to filter conflict-free infrastructure
  const filterAvailableInfra = async (Model, resourceType, airportId, start, end) => {
    const items = await Model.find({
      airportId,
      status: { $in: ['AVAILABLE', 'OCCUPIED'] },
      supportedCategories: targetCategory,
    }).lean();

    const valid = [];
    for (const item of items) {
      const check = await evaluateSingleResource({
        resourceType,
        resourceId: item._id,
        airportId,
        aircraftCategory: targetCategory,
        startTime: start,
        endTime: end,
      });
      if (!check.hasConflict) valid.push(item);
    }
    return valid;
  };

  const [departureRunways, arrivalRunways, departureGates, arrivalGates, parkingStands] =
    await Promise.all([
      filterAvailableInfra(Runway, 'RUNWAY', originAirportId, addMinutes(depTime, -3), addMinutes(depTime, 4)),
      filterAvailableInfra(Runway, 'RUNWAY', destinationAirportId, addMinutes(arrTime, -4), addMinutes(arrTime, 3)),
      filterAvailableInfra(Gate, 'GATE', originAirportId, addMinutes(depTime, -45), depTime),
      filterAvailableInfra(Gate, 'GATE', destinationAirportId, arrTime, addMinutes(arrTime, 45)),
      filterAvailableInfra(ParkingStand, 'PARKING_STAND', destinationAirportId, arrTime, addMinutes(arrTime, 45)),
    ]);

  return {
    routeSummary: {
      origin: originAirport.iataCode,
      destination: destAirport.iataCode,
      distanceKm: routeDistanceKm,
      scheduledDeparture: depTime.toISOString(),
      scheduledArrival: arrTime.toISOString(),
    },
    recommendedPackage: {
      aircraftId: recommendedAircraft[0]?._id || null,
      departureRunwayId: departureRunways[0]?._id || null,
      arrivalRunwayId: arrivalRunways[0]?._id || null,
      departureGateId: departureGates[0]?._id || null,
      arrivalGateId: arrivalGates[0]?._id || null,
      parkingStandId: parkingStands[0]?._id || null,
    },
    candidates: {
      aircraft: recommendedAircraft,
      departureRunways,
      arrivalRunways,
      departureGates,
      arrivalGates,
      parkingStands,
    },
  };
};