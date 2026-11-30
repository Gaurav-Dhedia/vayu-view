import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import app from './src/app.js';
import { env } from './src/config/env.js';
import { connectDB } from './src/config/db.js';

const startServer = async () => {
  await connectDB();

  const httpServer = http.createServer(app);

  // Initialize Socket.IO for real-time AOCC alerts & telemetry
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.CLIENT_URL,
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
      credentials: true,
    },
  });

  app.set('io', io);

  io.on('connection', (socket) => {
    console.log(`📡 [VayuOps Socket] Client connected: ${socket.id}`);

    socket.on('join:airport', (airportCode) => {
      if (airportCode) {
        socket.join(`airport:${airportCode.toUpperCase()}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`📴 [VayuOps Socket] Client disconnected: ${socket.id}`);
    });
  });

  httpServer.listen(env.PORT, () => {
    console.log(`🚀 [VayuOps Server] Running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });
};

startServer();