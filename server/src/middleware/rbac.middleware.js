import { ROLES, ROLE_PERMISSIONS } from '../constants/roles.js';
import { ApiError } from '../utils/ApiError.js';

export const authorizeRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }

  if (req.user.role === ROLES.SUPER_ADMIN || allowedRoles.includes(req.user.role)) {
    return next();
  }

  return next(
    new ApiError(
      403,
      `Access denied for role '${req.user.role}'. Required roles: ${allowedRoles.join(', ')}`
    )
  );
};

export const authorizePermission = (permission) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }

  const permissions = ROLE_PERMISSIONS[req.user.role] || [];
  if (permissions.includes('*') || permissions.includes(permission)) {
    return next();
  }

  return next(new ApiError(403, `Missing required permission: ${permission}`));
};