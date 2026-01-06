import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { errorHandler } from './middleware/errorHandler';
import { authRoutes } from './routes/auth';
import { taskRoutes } from './routes/tasks';
import { deadlineRoutes } from './routes/deadlines';
import { eventRoutes } from './routes/events';
import { classRoutes } from './routes/classes';
import { reminderRoutes } from './routes/reminders';
import { dashboardRoutes } from './routes/dashboard';
import { smartFeaturesRoutes } from './routes/smartFeatures';
import { startReminderScheduler } from './jobs/reminderScheduler';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/deadlines', deadlineRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/smart', smartFeaturesRoutes);

// Error handling
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  
  // Start background jobs
  startReminderScheduler();
  console.log('📅 Reminder scheduler started');
});

