import { Airport } from '../models/Airport.js';
import { Runway } from '../models/Runway.js';
import { Gate } from '../models/Gate.js';
import { ParkingStand } from '../models/ParkingStand.js';
import { Flight } from '../models/Flight.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { recordAudit } from '../utils/auditLogger.js';

export const listAirports = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = {};

    if (status) filter.operationalStatus = status;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { iataCode: { $regex: search, $options: 'i' } },
        { icaoCode: { $regex: search, $options: 'i' } },
        { city: { $regex: search, $options: 'i' } },
      ];
    }

    const airports = await Airport.find(filter).sort({ iataCode: 1 }).lean();

    // Attach infrastructure counts per airport
    const enriched = await Promise.all(
      airports.map(async (airport) => {
        const [runwayCount, gateCount, standCount] = await Promise.all([
          Runway.countDocuments({ airportId: airport._id }),
          Gate.countDocuments({ airportId: airport._id }),
          ParkingStand.countDocuments({ airportId: airport._id }),
        ]);
        return {
          ...airport,
          infrastructureSummary: { runwayCount, gateCount, standCount },
        };
      })
    );

    ApiResponse.send(res, 200, 'Airports retrieved', enriched);
  } catch (error) {
    next(error);
  }
};

export const getAirportDetails = async (req, res, next) => {
  try {
    const airport = await Airport.findById(req.params.id).lean();
    if (!airport) throw new ApiError(404, 'Airport not found');

    const [runways, gates, stands, activeFlights] = await Promise.all([
      Runway.find({ airportId: airport._id }).sort({ designation: 1 }).lean(),
      Gate.find({ airportId: airport._id }).sort({ gateNumber: 1 }).lean(),
      ParkingStand.find({ airportId: airport._id }).sort({ standNumber: 1 }).lean(),
      Flight.find({
        $or: [{ originAirportId: airport._id }, { destinationAirportId: airport._id }],
        status: { $nin: ['ARRIVED', 'CANCELLED'] },
      })
        .populate('aircraftId', 'registrationNumber aircraftType')
        .limit(25)
        .lean(),
    ]);

    ApiResponse.send(res, 200, 'Airport details retrieved', {
      ...airport,
      runways,
      gates,
      parkingStands: stands,
      activeFlights,
    });
  } catch (error) {
    next(error);
  }
};

export const createAirport = async (req, res, next) => {
  try {
    const { longitude, latitude, ...rest } = req.body;
    const airport = await Airport.create({
      ...rest,
      location: { type: 'Point', coordinates: [longitude, latitude] },
    });

    await recordAudit({
      actorId: req.user._id,
      action: 'AIRPORT_CREATED',
      entityType: 'Airport',
      entityId: airport._id,
      details: { iataCode: airport.iataCode, icaoCode: airport.icaoCode },
    });

    ApiResponse.send(res, 201, 'Airport registered successfully', airport);
  } catch (error) {
    next(error);
  }
};

export const updateAirport = async (req, res, next) => {
  try {
    const { longitude, latitude, ...rest } = req.body;
    const updatePayload = { ...rest };

    if (typeof longitude === 'number' && typeof latitude === 'number') {
      updatePayload.location = { type: 'Point', coordinates: [longitude, latitude] };
    }

    const airport = await Airport.findByIdAndUpdate(req.params.id, updatePayload, {
      new: true,
      runValidators: true,
    });
    if (!airport) throw new ApiError(404, 'Airport not found');

    await recordAudit({
      actorId: req.user._id,
      action: 'AIRPORT_UPDATED',
      entityType: 'Airport',
      entityId: airport._id,
      details: updatePayload,
    });

    ApiResponse.send(res, 200, 'Airport updated successfully', airport);
  } catch (error) {
    next(error);
  }
};