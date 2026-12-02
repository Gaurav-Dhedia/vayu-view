import { Flight } from '../models/Flight.js';
import { Airport } from '../models/Airport.js';
import { Runway } from '../models/Runway.js';
import { Conflict } from '../models/Conflict.js';

/**
 * Generates simulated flight positions interpolated along origin -> destination coordinates
 * for active/scheduled flights. Clearly labeled as simulated telemetry.
 */
export const getNetworkTelemetrySnapshot = async () => {
  const now = new Date();

  const [airports, flights, runways, openConflictsCount] = await Promise.all([
    Airport.find().lean(),
    Flight.find({ status: { $nin: ['CANCELLED'] } })
      .populate('airlineId', 'name code')
      .populate('aircraftId', 'registrationNumber model aircraftType category')
      .populate('originAirportId', 'iataCode icaoCode city location timezone')
      .populate('destinationAirportId', 'iataCode icaoCode city location timezone')
      .lean(),
    Runway.find().lean(),
    Conflict.countDocuments({ status: { $in: ['OPEN', 'ACKNOWLEDGED'] } }),
  ]);

  const flightTelemetry = flights.map((flight) => {
    const dep = new Date(flight.schedule.actualDeparture || flight.schedule.estimatedDeparture);
    const arr = new Date(flight.schedule.actualArrival || flight.schedule.estimatedArrival);
    const originCoords = flight.originAirportId?.location?.coordinates || [0, 0];
    const destCoords = flight.destinationAirportId?.location?.coordinates || [0, 0];

    let progress = 0;
    let derivedPhase = flight.status;

    if (now >= arr || flight.status === 'ARRIVED') {
      progress = 1;
      derivedPhase = 'ARRIVED';
    } else if (now > dep) {
      progress = Math.min(0.98, Math.max(0.02, (now.getTime() - dep.getTime()) / (arr.getTime() - dep.getTime())));
      derivedPhase = 'IN_FLIGHT';
    } else {
      progress = 0;
    }

    const currentLng = Number((originCoords[0] + (destCoords[0] - originCoords[0]) * progress).toFixed(4));
    const currentLat = Number((originCoords[1] + (destCoords[1] - originCoords[1]) * progress).toFixed(4));

    return {
      flightId: flight._id,
      flightNumber: flight.flightNumber,
      airline: flight.airlineId?.code,
      aircraft: flight.aircraftId?.registrationNumber,
      aircraftType: flight.aircraftId?.aircraftType,
      origin: {
        iataCode: flight.originAirportId?.iataCode,
        coordinates: originCoords,
      },
      destination: {
        iataCode: flight.destinationAirportId?.iataCode,
        coordinates: destCoords,
      },
      status: flight.status,
      derivedPhase,
      progressPct: Math.round(progress * 100),
      simulatedPosition: {
        longitude: currentLng,
        latitude: currentLat,
        altitudeFt: progress > 0 && progress < 1 ? 34000 : 0,
        groundSpeedKts: progress > 0 && progress < 1 ? 465 : 0,
      },
      isSimulated: true,
      dataSourceLabel: 'SIMULATED_TELEMETRY',
    };
  });

  const airportNodes = airports.map((ap) => {
    const apRunways = runways.filter((r) => String(r.airportId) === String(ap._id));
    const activeDepartures = flights.filter(
      (f) => String(f.originAirportId?._id) === String(ap._id) && !['ARRIVED', 'CANCELLED'].includes(f.status)
    ).length;
    const activeArrivals = flights.filter(
      (f) => String(f.destinationAirportId?._id) === String(ap._id) && !['ARRIVED', 'CANCELLED'].includes(f.status)
    ).length;

    return {
      ...ap,
      metrics: {
        totalRunways: apRunways.length,
        availableRunways: apRunways.filter((r) => r.status === 'AVAILABLE').length,
        activeDepartures,
        activeArrivals,
      },
    };
  });

  return {
    timestampUtc: now.toISOString(),
    isSimulated: true,
    openConflictsCount,
    airports: airportNodes,
    flights: flightTelemetry,
  };
};