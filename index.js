import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Create Express app
const app = express();
const PORT = process.env.PORT || 10000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Database connection
mongoose.connect(process.env.DATABASE_URL || 'mongodb://localhost:27017/alibaba')
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// Routes
import machineRoutes from './routes/machines.js';
import userRoutes from './routes/users.js';

app.use('/api/machines', machineRoutes);
app.use('/api/users', userRoutes);

// Default route
app.get('/', (req, res) => {
  res.json({ message: 'Alibaba Marketplace API is running' });
});

// Start server
app.listen(PORT, () => {
  console.log(Server running on port );
  console.log(Environment: );
});
