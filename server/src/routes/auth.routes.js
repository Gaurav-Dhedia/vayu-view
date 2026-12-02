import { Router } from 'express';
import {
  registerUser,
  loginUser,
  getCurrentUser,
  listUsers,
  updateUserRole,
} from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/rbac.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  registerSchema,
  loginSchema,
  updateUserRoleSchema,
} from '../validators/auth.validator.js';
import { ROLES } from '../constants/roles.js';

const router = Router();

router.post('/login', validate(loginSchema), loginUser);
router.post(
  '/register',
  protect,
  authorizeRoles(ROLES.SUPER_ADMIN, ROLES.AIRPORT_ADMIN),
  validate(registerSchema),
  registerUser
);
router.get('/me', protect, getCurrentUser);
router.get(
  '/users',
  protect,
  authorizeRoles(ROLES.SUPER_ADMIN, ROLES.AIRPORT_ADMIN),
  listUsers
);
router.patch(
  '/users/:id/role',
  protect,
  authorizeRoles(ROLES.SUPER_ADMIN),
  validate(updateUserRoleSchema),
  updateUserRole
);

export default router;