import { Aircraft } from '../models/Aircraft.js';
import { Flight } from '../models/Flight.js';
import { ResourceReservation } from '../models/ResourceReservation.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { recordAudit } from '../utils/auditLogger.js';

export const listAircraft = async (req, res, next) => {
  try {
    const { airlineId, airportId, category, status, search } = req.query;
    const filter = {};

    if (airlineId) filter.airlineId = airlineId;
    if (airportId) filter.currentAirportId = airportId;
    if (category) filter.category = category;
    if (status) filter.operationalStatus = status;
    if (search) {
      filter.$or = [
        { registrationNumber: { $regex: search, $options: 'i' } },
        { model: { $regex: search, $options: 'i' } },
        { aircraftType: { $regex: search, $options: 'i' } },
      ];
    }

    const fleet = await Aircraft.find(filter)
      .populate('airlineId', 'name code')
      .populate('currentAirportId', 'iataCode icaoCode city')
      .sort({ registrationNumber: 1 });

    ApiResponse.send(res, 200, 'Aircraft fleet retrieved', fleet);
  } catch (error) {
    next(error);
  }
};

export const getAircraftDetails = async (req, res, next) => {
  try {
    const aircraft = await Aircraft.findById(req.params.id)
      .populate('airlineId', 'name code')
      .populate('currentAirportId', 'iataCode icaoCode name city');
    if (!aircraft) throw new ApiError(404, 'Aircraft not found');

    const [flightHistory, activeReservations] = await Promise.all([
      Flight.find({ aircraftId: aircraft._id })
        .populate('originAirportId', 'iataCode')
        .populate('destinationAirportId', 'iataCode')
        .sort({ 'schedule.scheduledDeparture': -1 })
        .limit(20)
        .lean(),
      ResourceReservation.find({
        resourceType: 'AIRCRAFT',
        resourceId: aircraft._id,
        status: 'CONFIRMED',
      })
        .sort({ startTime: 1 })
        .lean(),
    ]);

    ApiResponse.send(res, 200, 'Aircraft details retrieved', {
      aircraft,
      flightHistory,
      activeReservations,
    });
  } catch (error) {
    next(error);
  }
};

export const createAircraft = async (req, res, next) => {
  try {
    const aircraft = await Aircraft.create(req.body);

    await recordAudit({
      actorId: req.user._id,
      action: 'AIRCRAFT_CREATED',
      entityType: 'Aircraft',
      entityId: aircraft._id,
      details: { registrationNumber: aircraft.registrationNumber, model: aircraft.model },
    });

    ApiResponse.send(res, 201, 'Aircraft added to fleet', aircraft);
  } catch (error) {
    next(error);
  }
};

export const updateAircraft = async (req, res, next) => {
  try {
    const aircraft = await Aircraft.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!aircraft) throw new ApiError(404, 'Aircraft not found');

    await recordAudit({
      actorId: req.user._id,
      action: 'AIRCRAFT_UPDATED',
      entityType: 'Aircraft',
      entityId: aircraft._id,
      details: req.body,
    });

    ApiResponse.send(res, 200, 'Aircraft updated successfully', aircraft);
  } catch (error) {
    next(error);
  }
};

export const retireAircraft = async (req, res, next) => {
  try {
    const activeAssignments = await ResourceReservation.countDocuments({
      resourceType: 'AIRCRAFT',
      resourceId: req.params.id,
      status: 'CONFIRMED',
      endTime: { $gt: new Date() },
    });

    if (activeAssignments > 0) {
      throw new ApiError(
        409,
        `Cannot retire aircraft with ${activeAssignments} active or upcoming confirmed flight reservation(s). Reassign or cancel flights first.`
      );
    }

    const aircraft = await Aircraft.findByIdAndUpdate(
      req.params.id,
      { operationalStatus: 'RETIRED' },
      { new: true }
    );
    if (!aircraft) throw new ApiError(404, 'Aircraft not found');

    await recordAudit({
      actorId: req.user._id,
      action: 'AIRCRAFT_RETIRED',
      entityType: 'Aircraft',
      entityId: aircraft._id,
      details: { registrationNumber: aircraft.registrationNumber },
    });

    ApiResponse.send(res, 200, 'Aircraft marked as RETIRED', aircraft);
  } catch (error) {
    next(error);
  }
};