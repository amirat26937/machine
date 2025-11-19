import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import http from 'http';

// Load environment variables
dotenv.config();

// Fix __dirname for ES6 modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create Express app
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// Configuration
const PORT = process.env.PORT || 10000;

// Middleware
app.use(helmet());
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// MongoDB Connection
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.DATABASE_URL || 'mongodb://localhost:27017/alibaba');
    console.log(? MongoDB Connected: );
  } catch (error) {
    console.error('? MongoDB connection failed:', error.message);
    // Don't exit - let Render show the error in logs
  }
};

connectDB();

// Socket.IO
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
  
  socket.on('message', (data) => {
    io.emit('message', data);
  });
});

// Routes
try {
  // Try to load routes if they exist
  app.get('/health', (req, res) => {
    res.status(200).json({ 
      status: 'OK', 
      timestamp: new Date().toISOString(),
      db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
    });
  });

  console.log('? Health check route loaded');
} catch (err) {
  console.log('??  No routes found, using basic setup');
}

// Root endpoint
app.get('/', (req, res) => {
  res.json({ 
    message: 'Alibaba Marketplace API',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      socket: 'WebSocket server active'
    },
    status: 'running'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('? Server error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong' : err.message
  });
});

// Start server
const startServer = () => {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(?? Server running on http://0.0.0.0:);
    console.log(?? Socket.IO server active);
    console.log(?? Static files served from: );
  });
};

startServer();
