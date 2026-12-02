import { Conflict } from '../models/Conflict.js';
import { Notification } from '../models/Notification.js';
import { Airport } from '../models/Airport.js';
import { Runway } from '../models/Runway.js';
import { Gate } from '../models/Gate.js';
import { ParkingStand } from '../models/ParkingStand.js';
import { ResourceReservation } from '../models/ResourceReservation.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { recordAudit } from '../utils/auditLogger.js';

// --- CONFLICT CENTER ---
export const listConflicts = async (req, res, next) => {
  try {
    const { airportId, status, severity, conflictType } = req.query;
    const filter = {};
    if (airportId) filter.airportId = airportId;
    if (status) filter.status = status;
    if (severity) filter.severity = severity;
    if (conflictType) filter.conflictType = conflictType;

    const conflicts = await Conflict.find(filter)
      .populate('airportId', 'iataCode name')
      .populate('primaryFlightId', 'flightNumber status')
      .populate('conflictingFlightId', 'flightNumber status')
      .populate('resolvedBy', 'fullName email')
      .sort({ createdAt: -1 });

    ApiResponse.send(res, 200, 'Conflicts retrieved', conflicts);
  } catch (error) {
    next(error);
  }
};

export const updateConflictStatus = async (req, res, next) => {
  try {
    const { status, resolutionNotes = '' } = req.body;
    const conflict = await Conflict.findById(req.params.id);
    if (!conflict) throw new ApiError(404, 'Conflict not found.');

    conflict.status = status;
    if (status === 'ACKNOWLEDGED') {
      conflict.acknowledgedBy = req.user._id;
    }
    if (['RESOLVED', 'DISMISSED'].includes(status)) {
      conflict.resolvedBy = req.user._id;
      conflict.resolvedAt = new Date();
      conflict.resolutionNotes = resolutionNotes;
    }

    await conflict.save();

    await recordAudit({
      actorId: req.user._id,
      action: `CONFLICT_${status}`,
      entityType: 'Conflict',
      entityId: conflict._id,
      details: { conflictCode: conflict.conflictCode, resolutionNotes },
    });

    const io = req.app.get('io');
    if (io) io.emit('conflict:updated', conflict);

    ApiResponse.send(res, 200, `Conflict marked as ${status}`, conflict);
  } catch (error) {
    next(error);
  }
};

// --- AIRPORT CAPACITY MONITOR ---
export const getAirportCapacityReport = async (req, res, next) => {
  try {
    const { airportId } = req.params;
    const dateStr = req.query.date || new Date().toISOString().slice(0, 10);

    const airport = await Airport.findById(airportId).lean();
    if (!airport) throw new ApiError(404, 'Airport not found.');

    const dayStart = new Date(`${dateStr}T00:00:00.000Z`);
    const dayEnd = new Date(`${dateStr}T23:59:59.999Z`);

    const [runwayCount, gateCount, standCount, reservations] = await Promise.all([
      Runway.countDocuments({ airportId, status: { $ne: 'CLOSED' } }),
      Gate.countDocuments({ airportId, status: { $ne: 'CLOSED' } }),
      ParkingStand.countDocuments({ airportId, status: { $ne: 'CLOSED' } }),
      ResourceReservation.find({
        airportId,
        status: { $in: ['CONFIRMED', 'CONFLICTED'] },
        effectiveStartTime: { $lt: dayEnd },
        effectiveEndTime: { $gt: dayStart },
      }).lean(),
    ]);

    const maxHourly = airport.capacityConfig?.maxMovementsPerHour || 40;
    const hourlyBreakdown = [];

    for (let hour = 0; hour < 24; hour++) {
      const slotStart = new Date(dayStart.getTime() + hour * 3600000);
      const slotEnd = new Date(slotStart.getTime() + 3600000);

      const overlapping = reservations.filter(
        (r) => new Date(r.effectiveStartTime) < slotEnd && new Date(r.effectiveEndTime) > slotStart
      );

      const runwayMovements = overlapping.filter((r) => r.resourceType === 'RUNWAY').length;
      const gatesOccupied = new Set(overlapping.filter((r) => r.resourceType === 'GATE').map((r) => String(r.resourceId))).size;
      const standsOccupied = new Set(overlapping.filter((r) => r.resourceType === 'PARKING_STAND').map((r) => String(r.resourceId))).size;
      const utilizationPct = Math.round((runwayMovements / maxHourly) * 100);

      hourlyBreakdown.push({
        hourUtc: `${String(hour).padStart(2, '0')}:00`,
        runwayMovements,
        maxRunwayMovements: maxHourly,
        utilizationPct,
        isCongested: utilizationPct >= 80,
        gatesOccupied,
        totalGates: gateCount,
        standsOccupied,
        totalStands: standCount,
      });
    }

    ApiResponse.send(res, 200, 'Airport capacity report generated', {
      airport: { id: airport._id, iataCode: airport.iataCode, name: airport.name, timezone: airport.timezone },
      date: dateStr,
      infrastructureTotals: { runways: runwayCount, gates: gateCount, stands: standCount },
      hourlyBreakdown,
    });
  } catch (error) {
    next(error);
  }
};

// --- NOTIFICATIONS ---
export const listNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({
      $or: [{ targetRoles: { $size: 0 } }, { targetRoles: req.user.role }],
    })
      .populate('airportId', 'iataCode')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const enriched = notifications.map((n) => ({
      ...n,
      isRead: (n.readBy || []).some((id) => String(id) === String(req.user._id)),
    }));

    ApiResponse.send(res, 200, 'Notifications retrieved', enriched);
  } catch (error) {
    next(error);
  }
};

export const markNotificationRead = async (req, res, next) => {
  try {
    await Notification.findByIdAndUpdate(req.params.id, {
      $addToSet: { readBy: req.user._id },
    });
    ApiResponse.send(res, 200, 'Notification marked as read');
  } catch (error) {
    next(error);
  }
};