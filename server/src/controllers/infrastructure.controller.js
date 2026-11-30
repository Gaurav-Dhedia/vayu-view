import { Airport } from '../models/Airport.js';
import { Runway } from '../models/Runway.js';
import { Gate } from '../models/Gate.js';
import { ParkingStand } from '../models/ParkingStand.js';
import { ResourceReservation } from '../models/ResourceReservation.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { recordAudit } from '../utils/auditLogger.js';

const ensureAirportExists = async (airportId) => {
  const airport = await Airport.findById(airportId);
  if (!airport) throw new ApiError(404, 'Airport not found');
  return airport;
};

// --- RUNWAYS ---
export const listRunways = async (req, res, next) => {
  try {
    const filter = req.params.airportId ? { airportId: req.params.airportId } : {};
    const runways = await Runway.find(filter)
      .populate('airportId', 'iataCode icaoCode name')
      .sort({ designation: 1 });
    ApiResponse.send(res, 200, 'Runways retrieved', runways);
  } catch (error) {
    next(error);
  }
};

export const createRunway = async (req, res, next) => {
  try {
    const airport = await ensureAirportExists(req.params.airportId);
    const runway = await Runway.create({ ...req.body, airportId: airport._id });

    await recordAudit({
      actorId: req.user._id,
      action: 'RUNWAY_CREATED',
      entityType: 'Runway',
      entityId: runway._id,
      details: { airport: airport.iataCode, designation: runway.designation },
    });

    ApiResponse.send(res, 201, 'Runway added successfully', runway);
  } catch (error) {
    next(error);
  }
};

export const updateRunway = async (req, res, next) => {
  try {
    const runway = await Runway.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!runway) throw new ApiError(404, 'Runway not found');

    await recordAudit({
      actorId: req.user._id,
      action: 'RUNWAY_UPDATED',
      entityType: 'Runway',
      entityId: runway._id,
      details: req.body,
    });

    ApiResponse.send(res, 200, 'Runway updated successfully', runway);
  } catch (error) {
    next(error);
  }
};

export const getRunwaySchedule = async (req, res, next) => {
  try {
    const runway = await Runway.findById(req.params.id).populate('airportId', 'iataCode timezone');
    if (!runway) throw new ApiError(404, 'Runway not found');

    const reservations = await ResourceReservation.find({
      resourceType: 'RUNWAY',
      resourceId: runway._id,
      status: { $in: ['CONFIRMED', 'CONFLICTED'] },
    })
      .populate('flightId', 'flightNumber status schedule')
      .sort({ startTime: 1 });

    ApiResponse.send(res, 200, 'Runway schedule retrieved', { runway, reservations });
  } catch (error) {
    next(error);
  }
};

// --- GATES ---
export const listGates = async (req, res, next) => {
  try {
    const filter = req.params.airportId ? { airportId: req.params.airportId } : {};
    const gates = await Gate.find(filter)
      .populate('airportId', 'iataCode name')
      .sort({ terminal: 1, gateNumber: 1 });
    ApiResponse.send(res, 200, 'Gates retrieved', gates);
  } catch (error) {
    next(error);
  }
};

export const createGate = async (req, res, next) => {
  try {
    const airport = await ensureAirportExists(req.params.airportId);
    const gate = await Gate.create({ ...req.body, airportId: airport._id });

    await recordAudit({
      actorId: req.user._id,
      action: 'GATE_CREATED',
      entityType: 'Gate',
      entityId: gate._id,
      details: { airport: airport.iataCode, gateNumber: gate.gateNumber },
    });

    ApiResponse.send(res, 201, 'Gate added successfully', gate);
  } catch (error) {
    next(error);
  }
};

export const updateGate = async (req, res, next) => {
  try {
    const gate = await Gate.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!gate) throw new ApiError(404, 'Gate not found');

    ApiResponse.send(res, 200, 'Gate updated successfully', gate);
  } catch (error) {
    next(error);
  }
};

// --- PARKING STANDS ---
export const listStands = async (req, res, next) => {
  try {
    const filter = req.params.airportId ? { airportId: req.params.airportId } : {};
    const stands = await ParkingStand.find(filter)
      .populate('airportId', 'iataCode name')
      .sort({ standNumber: 1 });
    ApiResponse.send(res, 200, 'Parking stands retrieved', stands);
  } catch (error) {
    next(error);
  }
};

export const createStand = async (req, res, next) => {
  try {
    const airport = await ensureAirportExists(req.params.airportId);
    const stand = await ParkingStand.create({ ...req.body, airportId: airport._id });

    await recordAudit({
      actorId: req.user._id,
      action: 'STAND_CREATED',
      entityType: 'ParkingStand',
      entityId: stand._id,
      details: { airport: airport.iataCode, standNumber: stand.standNumber },
    });

    ApiResponse.send(res, 201, 'Parking stand added successfully', stand);
  } catch (error) {
    next(error);
  }
};

export const updateStand = async (req, res, next) => {
  try {
    const stand = await ParkingStand.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!stand) throw new ApiError(404, 'Parking stand not found');

    ApiResponse.send(res, 200, 'Parking stand updated successfully', stand);
  } catch (error) {
    next(error);
  }
};