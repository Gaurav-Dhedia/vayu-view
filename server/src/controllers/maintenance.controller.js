import { MaintenanceRecord } from '../models/MaintenanceRecord.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { scheduleMaintenanceWindow, updateMaintenanceStatus } from '../services/maintenance.service.js';

export const listMaintenance = async (req, res, next) => {
  try {
    const { airportId, targetType, status } = req.query;
    const filter = {};
    if (airportId) filter.airportId = airportId;
    if (targetType) filter.targetType = targetType;
    if (status) filter.status = status;

    const records = await MaintenanceRecord.find(filter)
      .populate('airportId', 'iataCode name')
      .sort({ startTime: -1 });

    ApiResponse.send(res, 200, 'Maintenance & closure records retrieved', records);
  } catch (error) {
    next(error);
  }
};

export const createMaintenance = async (req, res, next) => {
  try {
    const result = await scheduleMaintenanceWindow({
      payload: req.body,
      userId: req.user._id,
      io: req.app.get('io'),
    });
    ApiResponse.send(res, 201, 'Maintenance/closure window scheduled', result);
  } catch (error) {
    next(error);
  }
};

export const patchMaintenanceStatus = async (req, res, next) => {
  try {
    const record = await updateMaintenanceStatus({
      maintenanceId: req.params.id,
      status: req.body.status,
      userId: req.user._id,
      io: req.app.get('io'),
    });
    ApiResponse.send(res, 200, 'Maintenance status updated', record);
  } catch (error) {
    next(error);
  }
};