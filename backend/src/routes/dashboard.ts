import { Router } from 'express';
import { query } from 'express-validator';
import { dashboardService } from '../services/dashboardService';
import { authenticate, AuthRequest } from '../middleware/auth';

export const dashboardRoutes = Router();

dashboardRoutes.use(authenticate);

dashboardRoutes.get('/today', async (req: AuthRequest, res, next) => {
  try {
    const todayView = await dashboardService.getTodayView(req.userId!);
    res.json(todayView);
  } catch (error) {
    next(error);
  }
});

dashboardRoutes.get(
  '/deadlines/upcoming',
  [query('days').optional().isInt({ min: 1 })],
  async (req: AuthRequest, res, next) => {
    try {
      const days = req.query.days ? parseInt(req.query.days as string) : 30;
      const deadlines = await dashboardService.getUpcomingDeadlines(req.userId!, days);
      res.json(deadlines);
    } catch (error) {
      next(error);
    }
  }
);

dashboardRoutes.get(
  '/conflicts',
  [query('date').optional().isISO8601()],
  async (req: AuthRequest, res, next) => {
    try {
      const date = req.query.date ? new Date(req.query.date as string) : new Date();
      const warnings = await dashboardService.getTimeConflictWarnings(req.userId!, date);
      res.json(warnings);
    } catch (error) {
      next(error);
    }
  }
);

