import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { recordAudit } from '../utils/auditLogger.js';

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user || !user.isActive) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signToken(user);

    await recordAudit({
      actorId: user._id,
      action: 'USER_LOGIN',
      entityType: 'User',
      entityId: user._id,
    });

    ApiResponse.send(res, 200, 'Authenticated successfully', {
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        organizationId: user.organizationId,
        assignedAirports: user.assignedAirports,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('organizationId', 'name code type')
      .populate('assignedAirports', 'name iataCode icaoCode city');

    ApiResponse.send(res, 200, 'User profile retrieved', user);
  } catch (error) {
    next(error);
  }
};

export const createUser = async (req, res, next) => {
  try {
    const { fullName, email, password, role, organizationId, assignedAirports } = req.body;

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      throw new ApiError(409, 'A user with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const createdUser = await User.create({
      fullName,
      email: email.toLowerCase(),
      passwordHash,
      role,
      organizationId: organizationId || null,
      assignedAirports: assignedAirports || [],
    });

    await recordAudit({
      actorId: req.user._id,
      action: 'USER_CREATED',
      entityType: 'User',
      entityId: createdUser._id,
      details: { role, email: createdUser.email },
    });

    ApiResponse.send(res, 201, 'Operational user created', {
      id: createdUser._id,
      fullName: createdUser.fullName,
      email: createdUser.email,
      role: createdUser.role,
    });
  } catch (error) {
    next(error);
  }
};

export const listUsers = async (_req, res, next) => {
  try {
    const users = await User.find()
      .populate('organizationId', 'name code')
      .populate('assignedAirports', 'iataCode name')
      .sort({ createdAt: -1 });

    ApiResponse.send(res, 200, 'Users retrieved', users);
  } catch (error) {
    next(error);
  }
};