import { ApiError } from '../utils/ApiError.js';

export const authorizeRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new ApiError(403, `Access denied. Role '${req.user.role}' is not authorized for this operation.`)
    );
  }
  next();
};