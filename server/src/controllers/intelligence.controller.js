import { Airport } from '../models/Airport.js';
import { Aircraft } from '../models/Aircraft.js';
import { Flight } from '../models/Flight.js';
import { Runway } from '../models/Runway.js';
import { Conflict } from '../models/Conflict.js';
import { MaintenanceRecord } from '../models/MaintenanceRecord.js';
import { Turnaround } from '../models/Turnaround.js';
import { ResourceReservation } from '../models/ResourceReservation.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { recommendFlightResources } from '../services/resourceRecommender.service.js';
import { simulateOperationalDisruption } from '../services/disruption.service.js';
import { getNetworkTelemetrySnapshot } from '../services/telemetry.service.js';

export const getDashboardOverview = async (req, res, next) => {
  try {
    const { airportId } = req.query;
    const flightFilter = airportId
      ? { $or: [{ originAirportId: airportId }, { destinationAirportId: airportId }] }
      : {};
    const infraFilter = airportId ? { airportId } : {};

    const [
      totalAirports,
      totalAircraft,
      availableAircraft,
      runways,
      flights,
      openConflicts,
      activeMaintenance,
      delayedTurnarounds,
    ] = await Promise.all([
      Airport.countDocuments(),
      Aircraft.countDocuments({ operationalStatus: { $ne: 'RETIRED' } }),
      Aircraft.countDocuments({ operationalStatus: 'AVAILABLE' }),
      Runway.find(infraFilter).lean(),
      Flight.find(flightFilter)
        .populate('airlineId', 'name code')
        .populate('aircraftId', 'registrationNumber aircraftType')
        .populate('originAirportId', 'iataCode timezone')
        .populate('destinationAirportId', 'iataCode timezone')
        .sort({ 'schedule.scheduledDeparture': 1 })
        .lean(),
      Conflict.find({ ...infraFilter, status: { $in: ['OPEN', 'ACKNOWLEDGED'] } })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      MaintenanceRecord.countDocuments({ ...infraFilter, status: { $in: ['SCHEDULED', 'IN_PROGRESS'] } }),
      Turnaround.countDocuments({ ...infraFilter, departureAtRisk: true, status: { $ne: 'COMPLETED' } }),
    ]);

    const flightStats = {
      total: flights.length,
      scheduled: flights.filter((f) => f.status === 'SCHEDULED').length,
      active: flights.filter((f) => ['BOARDING', 'READY_FOR_DEPARTURE', 'DEPARTED', 'IN_FLIGHT'].includes(f.status)).length,
      delayed: flights.filter((f) => f.status === 'DELAYED').length,
      cancelled: flights.filter((f) => f.status === 'CANCELLED').length,
      arrived: flights.filter((f) => f.status === 'ARRIVED').length,
    };

    ApiResponse.send(res, 200, 'AOCC dashboard overview retrieved', {
      kpis: {
        totalAirports,
        totalAircraft,
        availableAircraft,
        availableRunways: runways.filter((r) => r.status === 'AVAILABLE').length,
        totalRunways: runways.length,
        openConflictsCount: openConflicts.length,
        activeMaintenanceCount: activeMaintenance,
        turnaroundsAtRisk: delayedTurnarounds,
        flights: flightStats,
      },
      upcomingFlights: flights.filter((f) => !['ARRIVED', 'CANCELLED'].includes(f.status)).slice(0, 15),
      recentConflicts: openConflicts,
    });
  } catch (error) {
    next(error);
  }
};

export const getGanttTimeline = async (req, res, next) => {
  try {
    const { airportId, date, resourceType } = req.query;
    const targetDate = date || new Date().toISOString().slice(0, 10);
    const dayStart = new Date(`${targetDate}T00:00:00.000Z`);
    const dayEnd = new Date(`${targetDate}T23:59:59.999Z`);

    const filter = {
      status: { $in: ['CONFIRMED', 'CONFLICTED'] },
      effectiveStartTime: { $lt: dayEnd },
      effectiveEndTime: { $gt: dayStart },
    };
    if (airportId) filter.airportId = airportId;
    if (resourceType) filter.resourceType = resourceType;

    const reservations = await ResourceReservation.find(filter)
      .populate('flightId', 'flightNumber status schedule')
      .populate('maintenanceId', 'title maintenanceType')
      .sort({ startTime: 1 })
      .lean();

    ApiResponse.send(res, 200, 'Gantt resource timeline retrieved', {
      date: targetDate,
      reservations,
    });
  } catch (error) {
    next(error);
  }
};

export const recommendResources = async (req, res, next) => {
  try {
    const recommendations = await recommendFlightResources(req.body);
    ApiResponse.send(res, 200, 'Resource recommendations generated', recommendations);
  } catch (error) {
    next(error);
  }
};

export const runDisruptionSimulation = async (req, res, next) => {
  try {
    const report = await simulateOperationalDisruption(req.body);
    ApiResponse.send(res, 200, 'Disruption simulation completed', report);
  } catch (error) {
    next(error);
  }
};

export const getNetworkMapData = async (_req, res, next) => {
  try {
    const snapshot = await getNetworkTelemetrySnapshot();
    ApiResponse.send(res, 200, 'Network telemetry snapshot retrieved', snapshot);
  } catch (error) {
    next(error);
  }
};

export const getAnalyticsSummary = async (req, res, next) => {
  try {
    const { airportId, startDate, endDate } = req.query;
    const filter = {};
    if (airportId) {
      filter.$or = [{ originAirportId: airportId }, { destinationAirportId: airportId }];
    }
    if (startDate && endDate) {
      filter['schedule.scheduledDeparture'] = {
        $gte: new Date(`${startDate}T00:00:00.000Z`),
        $lte: new Date(`${endDate}T23:59:59.999Z`),
      };
    }

    const [flights, conflicts, turnarounds] = await Promise.all([
      Flight.find(filter).lean(),
      Conflict.find(airportId ? { airportId } : {}).lean(),
      Turnaround.find(airportId ? { airportId } : {}).lean(),
    ]);

    const nonCancelled = flights.filter((f) => f.status !== 'CANCELLED');
    const onTimeFlights = nonCancelled.filter((f) => (f.delayMinutes || 0) <= 15);
    const otpPercentage =
      nonCancelled.length > 0 ? Math.round((onTimeFlights.length / nonCancelled.length) * 100) : 100;

    // Group conflicts by type for Recharts bar/pie charts
    const conflictsByType = conflicts.reduce((acc, c) => {
      acc[c.conflictType] = (acc[c.conflictType] || 0) + 1;
      return acc;
    }, {});

    ApiResponse.send(res, 200, 'Operational analytics summary generated', {
      onTimePerformancePct: otpPercentage,
      totalFlightsEvaluated: flights.length,
      cancelledFlights: flights.filter((f) => f.status === 'CANCELLED').length,
      averageDelayMinutes:
        nonCancelled.length > 0
          ? Math.round(nonCancelled.reduce((s, f) => s + (f.delayMinutes || 0), 0) / nonCancelled.length)
          : 0,
      conflictsByType: Object.entries(conflictsByType).map(([type, count]) => ({ type, count })),
      turnaroundStats: {
        total: turnarounds.length,
        delayed: turnarounds.filter((t) => t.status === 'DELAYED' || t.departureAtRisk).length,
        completed: turnarounds.filter((t) => t.status === 'COMPLETED').length,
      },
    });
  } catch (error) {
    next(error);
  }
};