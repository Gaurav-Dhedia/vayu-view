import { Flight } from '../models/Flight.js';
import { ResourceReservation } from '../models/ResourceReservation.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import {
  scheduleNewFlight,
  rescheduleExistingFlight,
  applyFlightDelay,
  cancelExistingFlight,
} from '../services/scheduling.service.js';

export const listFlights = async (req, res, next) => {
  try {
    const { airportId, airlineId, aircraftId, status, date, search } = req.query;
    const filter = {};

    if (airportId) {
      filter.$or = [{ originAirportId: airportId }, { destinationAirportId: airportId }];
    }
    if (airlineId) filter.airlineId = airlineId;
    if (aircraftId) filter.aircraftId = aircraftId;
    if (status) filter.status = status;
    if (search) {
      filter.flightNumber = { $regex: search, $options: 'i' };
    }
    if (date) {
      const startOfDay = new Date(`${date}T00:00:00.000Z`);
      const endOfDay = new Date(`${date}T23:59:59.999Z`);
      filter['schedule.scheduledDeparture'] = { $gte: startOfDay, $lte: endOfDay };
    }

    const flights = await Flight.find(filter)
      .populate('airlineId', 'name code')
      .populate('aircraftId', 'registrationNumber model aircraftType category')
      .populate('originAirportId', 'iataCode icaoCode city timezone')
      .populate('destinationAirportId', 'iataCode icaoCode city timezone')
      .populate('assignedResources.departureRunwayId', 'designation')
      .populate('assignedResources.arrivalRunwayId', 'designation')
      .populate('assignedResources.departureGateId', 'gateNumber terminal')
      .populate('assignedResources.arrivalGateId', 'gateNumber terminal')
      .populate('assignedResources.parkingStandId', 'standNumber')
      .sort({ 'schedule.scheduledDeparture': 1 });

    ApiResponse.send(res, 200, 'Flights retrieved', flights);
  } catch (error) {
    next(error);
  }
};

export const getFlightDetails = async (req, res, next) => {
  try {
    const flight = await Flight.findById(req.params.id)
      .populate('airlineId', 'name code')
      .populate('aircraftId', 'registrationNumber manufacturer model aircraftType category')
      .populate('originAirportId', 'iataCode icaoCode name city timezone')
      .populate('destinationAirportId', 'iataCode icaoCode name city timezone')
      .populate('assignedResources.departureRunwayId', 'designation lengthMeters')
      .populate('assignedResources.arrivalRunwayId', 'designation lengthMeters')
      .populate('assignedResources.departureGateId', 'gateNumber terminal')
      .populate('assignedResources.arrivalGateId', 'gateNumber terminal')
      .populate('assignedResources.parkingStandId', 'standNumber standType');

    if (!flight) throw new ApiError(404, 'Flight not found.');

    const reservations = await ResourceReservation.find({ flightId: flight._id }).sort({ startTime: 1 });

    ApiResponse.send(res, 200, 'Flight details retrieved', { flight, reservations });
  } catch (error) {
    next(error);
  }
};

export const createFlight = async (req, res, next) => {
  try {
    const flight = await scheduleNewFlight({
      payload: req.body,
      userId: req.user._id,
      io: req.app.get('io'),
    });
    ApiResponse.send(res, 201, 'Flight scheduled and all resources reserved', flight);
  } catch (error) {
    next(error);
  }
};

export const rescheduleFlight = async (req, res, next) => {
  try {
    const flight = await rescheduleExistingFlight({
      flightId: req.params.id,
      updates: req.body,
      userId: req.user._id,
      io: req.app.get('io'),
    });
    ApiResponse.send(res, 200, 'Flight rescheduled and reservations updated', flight);
  } catch (error) {
    next(error);
  }
};

export const delayFlight = async (req, res, next) => {
  try {
    const result = await applyFlightDelay({
      flightId: req.params.id,
      delayMinutes: req.body.delayMinutes,
      reason: req.body.reason,
      userId: req.user._id,
      io: req.app.get('io'),
    });
    ApiResponse.send(res, 200, 'Flight delay recorded', result);
  } catch (error) {
    next(error);
  }
};

export const cancelFlight = async (req, res, next) => {
  try {
    const flight = await cancelExistingFlight({
      flightId: req.params.id,
      cancellationReason: req.body.cancellationReason,
      userId: req.user._id,
      io: req.app.get('io'),
    });
    ApiResponse.send(res, 200, 'Flight cancelled and resources released', flight);
  } catch (error) {
    next(error);
  }
};

export const updateFlightStatus = async (req, res, next) => {
  try {
    const flight = await Flight.findById(req.params.id);
    if (!flight) throw new ApiError(404, 'Flight not found.');

    flight.status = req.body.status;
    if (req.body.actualDeparture) flight.schedule.actualDeparture = new Date(req.body.actualDeparture);
    if (req.body.actualArrival) {
      flight.schedule.actualArrival = new Date(req.body.actualArrival);
      if (flight.schedule.actualDeparture) {
        flight.schedule.actualDurationMinutes = Math.round(
          (flight.schedule.actualArrival.getTime() - flight.schedule.actualDeparture.getTime()) / 60000
        );
      }
    }

    await flight.save();
    const io = req.app.get('io');
    if (io) io.emit('flight:status', flight);

    ApiResponse.send(res, 200, 'Flight operational status updated', flight);
  } catch (error) {
    next(error);
  }
};