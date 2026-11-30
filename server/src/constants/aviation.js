export const AIRCRAFT_CATEGORIES = ['LIGHT', 'MEDIUM', 'HEAVY', 'SUPER'];

export const AIRCRAFT_STATUSES = [
  'AVAILABLE',
  'IN_FLIGHT',
  'ON_GROUND',
  'UNDER_MAINTENANCE',
  'GROUNDED',
  'RETIRED',
];

export const AIRPORT_STATUSES = ['OPERATIONAL', 'RESTRICTED', 'CLOSED'];

export const RESOURCE_STATUSES = ['AVAILABLE', 'OCCUPIED', 'CLOSED', 'MAINTENANCE'];

export const FLIGHT_STATUSES = [
  'SCHEDULED',
  'BOARDING',
  'READY_FOR_DEPARTURE',
  'DEPARTED',
  'IN_FLIGHT',
  'LANDED',
  'ARRIVED',
  'DELAYED',
  'CANCELLED',
  'DIVERTED',
];

export const RESERVATION_RESOURCE_TYPES = [
  'RUNWAY',
  'GATE',
  'PARKING_STAND',
  'AIRCRAFT',
  'MAINTENANCE_BAY',
];

export const RESERVATION_PURPOSES = [
  'DEPARTURE_RUNWAY',
  'ARRIVAL_RUNWAY',
  'DEPARTURE_GATE',
  'ARRIVAL_GATE',
  'PARKING_STAND',
  'AIRCRAFT_LEG',
  'MAINTENANCE_BLOCK',
  'CLOSURE',
];

export const RESERVATION_STATUSES = ['CONFIRMED', 'TENTATIVE', 'RELEASED', 'CONFLICTED'];

export const CONFLICT_TYPES = [
  'RUNWAY_OVERLAP',
  'AIRCRAFT_OVERLAP',
  'GATE_OVERLAP',
  'STAND_OVERLAP',
  'MAINTENANCE_VIOLATION',
  'RESOURCE_CLOSED',
  'INCOMPATIBLE_RESOURCE',
  'CAPACITY_EXCEEDED',
  'TURNAROUND_SHORTFALL',
];

export const CONFLICT_SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export const CONFLICT_STATUSES = ['OPEN', 'ACKNOWLEDGED', 'RESOLVED', 'DISMISSED'];

export const TURNAROUND_MILESTONES = [
  { code: 'ARRIVAL', label: 'Aircraft Arrival (On-Blocks)', offsetMinutes: 0 },
  { code: 'STAND_ASSIGNED', label: 'Parking Stand Secured', offsetMinutes: 3 },
  { code: 'DISEMBARKATION', label: 'Passenger Disembarkation', offsetMinutes: 12 },
  { code: 'BAGGAGE_UNLOAD', label: 'Baggage Unloading', offsetMinutes: 18 },
  { code: 'CLEANING', label: 'Cabin Cleaning', offsetMinutes: 25 },
  { code: 'REFUELING', label: 'Refueling & Fluid Checks', offsetMinutes: 30 },
  { code: 'CATERING', label: 'Catering & Cabin Provisioning', offsetMinutes: 32 },
  { code: 'MAINTENANCE_CHECK', label: 'Transit Walkaround & Safety Check', offsetMinutes: 35 },
  { code: 'BOARDING', label: 'Passenger Boarding', offsetMinutes: 48 },
  { code: 'READY', label: 'Aircraft Ready & Doors Closed', offsetMinutes: 55 },
  { code: 'PUSHBACK', label: 'Pushback & Engine Start', offsetMinutes: 58 },
  { code: 'DEPARTURE', label: 'Off-Blocks Departure', offsetMinutes: 60 },
];