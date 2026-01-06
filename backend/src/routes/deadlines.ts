import { Router } from 'express';
import { body, query, validationResult } from 'express-validator';
import { deadlineService } from '../services/deadlineService';
import { authenticate, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

export const deadlineRoutes = Router();

deadlineRoutes.use(authenticate);

deadlineRoutes.post(
  '/',
  [
    body('title').notEmpty().trim(),
    body('dueDatetime').isISO8601(),
    body('type').isIn(['ASSIGNMENT', 'EXAM', 'APPLICATION', 'PAYMENT', 'PERSONAL']),
    body('severity').optional().isIn(['SOFT', 'HARD']),
    body('reminderOffsets').optional().isArray(),
  ],
  async (req: AuthRequest, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new AppError(400, 'Validation failed', false);
      }

      const deadline = await deadlineService.createDeadline(req.userId!, req.body);
      res.status(201).json(deadline);
    } catch (error) {
      next(error);
    }
  }
);

deadlineRoutes.get(
  '/',
  [
    query('type').optional().isIn(['ASSIGNMENT', 'EXAM', 'APPLICATION', 'PAYMENT', 'PERSONAL']),
    query('daysAhead').optional().isInt({ min: 1 }),
  ],
  async (req: AuthRequest, res, next) => {
    try {
      const filters: any = {};
      if (req.query.type) filters.type = req.query.type;
      if (req.query.daysAhead) {
        filters.daysAhead = parseInt(req.query.daysAhead as string);
      } else {
        filters.upcoming = true;
      }

      const deadlines = await deadlineService.getDeadlinesByUser(req.userId!, filters);
      res.json(deadlines);
    } catch (error) {
      next(error);
    }
  }
);

deadlineRoutes.get('/upcoming', async (req: AuthRequest, res, next) => {
  try {
    const daysAhead = req.query.days ? parseInt(req.query.days as string) : 7;
    const deadlines = await deadlineService.getDeadlinesByUser(req.userId!, {
      daysAhead,
    });
    res.json(deadlines);
  } catch (error) {
    next(error);
  }
});

deadlineRoutes.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const deadline = await deadlineService.getDeadlineById(req.userId!, req.params.id);
    res.json(deadline);
  } catch (error) {
    next(error);
  }
});

deadlineRoutes.get('/:id/risk', async (req: AuthRequest, res, next) => {
  try {
    const analysis = await deadlineService.getDeadlineRiskAnalysis(req.userId!, req.params.id);
    res.json(analysis);
  } catch (error) {
    next(error);
  }
});

deadlineRoutes.patch(
  '/:id',
  [
    body('title').optional().notEmpty().trim(),
    body('dueDatetime').optional().isISO8601(),
    body('type').optional().isIn(['ASSIGNMENT', 'EXAM', 'APPLICATION', 'PAYMENT', 'PERSONAL']),
  ],
  async (req: AuthRequest, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new AppError(400, 'Validation failed', false);
      }

      const deadline = await deadlineService.updateDeadline(req.userId!, req.params.id, req.body);
      res.json(deadline);
    } catch (error) {
      next(error);
    }
  }
);

deadlineRoutes.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    await deadlineService.deleteDeadline(req.userId!, req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

deadlineRoutes.post('/:id/link-task', async (req: AuthRequest, res, next) => {
  try {
    const { taskId } = req.body;
    if (!taskId) {
      throw new AppError(400, 'taskId is required');
    }

    const deadline = await deadlineService.linkTaskToDeadline(
      req.userId!,
      req.params.id,
      taskId
    );
    res.json(deadline);
  } catch (error) {
    next(error);
  }
});

