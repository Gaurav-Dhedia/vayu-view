import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { recordAudit } from '../utils/auditLogger.js';

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN || '12h',
  });

export const registerUser = async (req, res, next) => {
  try {
    const { fullName, email, password, role, organizationId, assignedAirportId } = req.body;

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      throw new ApiError(409, 'A user with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      fullName,
      email: email.toLowerCase(),
      passwordHash,
      role,
      organizationId: organizationId || null,
      assignedAirportId: assignedAirportId || null,
    });

    await recordAudit({
      actorId: req.user?._id || user._id,
      action: 'USER_REGISTERED',
      entityType: 'User',
      entityId: user._id,
      details: { email: user.email, role: user.role },
    });

    ApiResponse.send(res, 201, 'User registered successfully', {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
    });
  } catch (error) {
    next(error);
  }
};

export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user || !user.isActive) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    user.lastLoginAt = new Date();
    await user.save();

    const accessToken = signToken(user);

    await recordAudit({
      actorId: user._id,
      action: 'USER_LOGIN',
      entityType: 'User',
      entityId: user._id,
      details: { email: user.email },
    });

    ApiResponse.send(res, 200, 'Authentication successful', {
      accessToken,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        organizationId: user.organizationId,
        assignedAirportId: user.assignedAirportId,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getCurrentUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('organizationId', 'name code type')
      .populate('assignedAirportId', 'iataCode icaoCode name timezone');
    if (!user) throw new ApiError(404, 'User not found.');

    ApiResponse.send(res, 200, 'Current user profile retrieved', user);
  } catch (error) {
    next(error);
  }
};

export const listUsers = async (_req, res, next) => {
  try {
    const users = await User.find()
      .populate('organizationId', 'name code')
      .populate('assignedAirportId', 'iataCode name')
      .sort({ createdAt: -1 });
    ApiResponse.send(res, 200, 'Users retrieved', users);
  } catch (error) {
    next(error);
  }
};

export const updateUserRole = async (req, res, next) => {
  try {
    const { role, isActive } = req.body;
    const updateData = {};
    if (role) updateData.role = role;
    if (typeof isActive === 'boolean') updateData.isActive = isActive;

    const user = await User.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });
    if (!user) throw new ApiError(404, 'User not found.');

    await recordAudit({
      actorId: req.user._id,
      action: 'USER_ROLE_UPDATED',
      entityType: 'User',
      entityId: user._id,
      details: updateData,
    });

    ApiResponse.send(res, 200, 'User role/status updated', user);
  } catch (error) {
    next(error);
  }
};