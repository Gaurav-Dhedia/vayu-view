// Register all Mongoose schemas upfront so .populate() never throws MissingSchemaError
import './models/Organization.js';
import './models/User.js';
import './models/Airport.js';
import './models/Runway.js';
import './models/Gate.js';
import './models/ParkingStand.js';
import './models/Aircraft.js';
import './models/Flight.js';
import './models/ResourceReservation.js';
import './models/Turnaround.js';
import './models/MaintenanceRecord.js';
import './models/Conflict.js';
import './models/Notification.js';
import './models/AuditLog.js';

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { ApiResponse } from './utils/ApiResponse.js';
import { notFoundHandler, errorHandler } from './middleware/error.middleware.js';
import authRoutes from './routes/auth.routes.js';
import airportRoutes from './routes/airport.routes.js';
import infrastructureRoutes from './routes/infrastructure.routes.js';
import aircraftRoutes from './routes/aircraft.routes.js';
import flightRoutes from './routes/flight.routes.js';
import turnaroundRoutes from './routes/turnaround.routes.js';
import maintenanceRoutes from './routes/maintenance.routes.js';
import operationsRoutes from './routes/operations.routes.js';
import intelligenceRoutes from './routes/intelligence.routes.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// System Health & Operational Readiness Endpoint
app.get('/api/v1/health', (_req, res) => {
  ApiResponse.send(res, 200, 'VayuView Aviation Operations API is operational', {
    system: 'VayuView',
    version: '1.0.0',
    utcTime: new Date().toISOString(),
    environment: env.NODE_ENV,
  });
});

// API v1 Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/airports', airportRoutes);
app.use('/api/v1/infrastructure', infrastructureRoutes);
app.use('/api/v1/aircraft', aircraftRoutes);
app.use('/api/v1/flights', flightRoutes);
app.use('/api/v1/turnarounds', turnaroundRoutes);
app.use('/api/v1/maintenance', maintenanceRoutes);
app.use('/api/v1/operations', operationsRoutes);
app.use('/api/v1/intelligence', intelligenceRoutes);

// 404 & Centralized Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;