export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  AIRPORT_ADMIN: 'AIRPORT_ADMIN',
  AIRLINE_OPERATOR: 'AIRLINE_OPERATOR',
  FLIGHT_OPS_MANAGER: 'FLIGHT_OPS_MANAGER',
  MAINTENANCE_MANAGER: 'MAINTENANCE_MANAGER',
  ANALYST: 'ANALYST',
};

export const ROLE_VALUES = Object.values(ROLES);

export const ROLE_PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: ['*'],
  [ROLES.AIRPORT_ADMIN]: [
    'airport:manage',
    'infrastructure:manage',
    'flight:read',
    'flight:manage',
    'conflict:manage',
    'capacity:manage',
    'analytics:read',
  ],
  [ROLES.AIRLINE_OPERATOR]: [
    'aircraft:manage',
    'flight:create',
    'flight:update',
    'flight:read',
    'turnaround:read',
    'analytics:read',
  ],
  [ROLES.FLIGHT_OPS_MANAGER]: [
    'flight:manage',
    'schedule:manage',
    'resource:allocate',
    'turnaround:manage',
    'conflict:manage',
    'simulation:run',
    'analytics:read',
  ],
  [ROLES.MAINTENANCE_MANAGER]: [
    'maintenance:manage',
    'aircraft:status',
    'infrastructure:status',
    'analytics:read',
  ],
  [ROLES.ANALYST]: [
    'flight:read',
    'aircraft:read',
    'airport:read',
    'simulation:run',
    'analytics:read',
  ],
};