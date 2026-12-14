import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { seedDatabaseIfEmpty } from './seed/seedData.js';
import { createApp } from './app.js';

const startServer = async () => {
  const httpServer = http.createServer();

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    },
  });

  io.on('connection', (socket) => {
    console.log(`⚡ Socket client connected: ${socket.id}`);
    socket.on('disconnect', () => {
      console.log(`🔌 Socket client disconnected: ${socket.id}`);
    });
  });

  const app = createApp(io);
  httpServer.on('request', app);

  const dbResult = await connectDatabase();
  if (dbResult.connected) {
    try {
      await seedDatabaseIfEmpty();
    } catch (seedErr) {
      console.warn('⚠️  Database seed warning:', seedErr.message);
    }
  }

  httpServer.listen(env.port, () => {
    console.log(`🚀 Rescue AI Backend listening on http://localhost:${env.port}`);
  });
};

startServer();
