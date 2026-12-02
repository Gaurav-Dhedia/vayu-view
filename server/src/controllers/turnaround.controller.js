import { Turnaround } from '../models/Turnaround.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { createTurnaroundWorkflow, updateTurnaroundMilestone } from '../services/turnaround.service.js';

export const listTurnarounds = async (req, res, next) => {
  try {
    const { airportId, status } = req.query;
    const filter = {};
    if (airportId) filter.airportId = airportId;
    if (status) filter.status = status;

    const turnarounds = await Turnaround.find(filter)
      .populate('airportId', 'iataCode name timezone')
      .populate('aircraftId', 'registrationNumber model aircraftType')
      .populate('arrivalFlightId', 'flightNumber schedule status')
      .populate('departureFlightId', 'flightNumber schedule status')
      .populate('parkingStandId', 'standNumber')
      .populate('gateId', 'gateNumber terminal')
      .sort({ createdAt: -1 });

    ApiResponse.send(res, 200, 'Turnarounds retrieved', turnarounds);
  } catch (error) {
    next(error);
  }
};

export const getTurnaroundById = async (req, res, next) => {
  try {
    const turnaround = await Turnaround.findById(req.params.id)
      .populate('airportId', 'iataCode name timezone')
      .populate('aircraftId', 'registrationNumber model')
      .populate('arrivalFlightId', 'flightNumber schedule')
      .populate('departureFlightId', 'flightNumber schedule');
    if (!turnaround) throw new ApiError(404, 'Turnaround not found.');

    ApiResponse.send(res, 200, 'Turnaround details retrieved', turnaround);
  } catch (error) {
    next(error);
  }
};

export const createTurnaround = async (req, res, next) => {
  try {
    const turnaround = await createTurnaroundWorkflow({
      ...req.body,
      userId: req.user._id,
    });
    ApiResponse.send(res, 201, 'Turnaround workflow initialized', turnaround);
  } catch (error) {
    next(error);
  }
};

export const patchMilestone = async (req, res, next) => {
  try {
    const turnaround = await updateTurnaroundMilestone({
      turnaroundId: req.params.id,
      milestoneCode: req.params.code,
      actualTime: req.body.actualTime,
      status: req.body.status,
      userId: req.user._id,
      io: req.app.get('io'),
    });
    ApiResponse.send(res, 200, 'Turnaround milestone updated', turnaround);
  } catch (error) {
    next(error);
  }
};