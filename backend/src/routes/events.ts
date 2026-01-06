import { Router } from 'express';
import { body, query, validationResult } from 'express-validator';
import { eventService } from '../services/eventService';
import { authenticate, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

export const eventRoutes = Router();

eventRoutes.use(authenticate);

eventRoutes.post(
  '/',
  [
    body('title').notEmpty().trim(),
    body('startDatetime').isISO8601(),
    body('endDatetime').isISO8601(),
    body('category').isIn(['CLASS', 'MEETING', 'SOCIAL', 'PERSONAL']),
    body('location').optional().isString(),
    body('recurring').optional().isBoolean(),
  ],
  async (req: AuthRequest, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new AppError(400, 'Validation failed', false);
      }

      // Check for conflicts
      const conflicts = await eventService.detectConflicts(
        req.userId!,
        new Date(req.body.startDatetime),
        new Date(req.body.endDatetime)
      );

      const event = await eventService.createEvent(req.userId!, req.body);
      
      res.status(201).json({
        event,
        warnings: conflicts.length > 0 ? { conflicts } : undefined,
      });
    } catch (error) {
      next(error);
    }
  }
);

eventRoutes.get(
  '/',
  [
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
    query('category').optional().isIn(['CLASS', 'MEETING', 'SOCIAL', 'PERSONAL']),
  ],
  async (req: AuthRequest, res, next) => {
    try {
      const filters: any = {};
      if (req.query.startDate) filters.startDate = new Date(req.query.startDate as string);
      if (req.query.endDate) filters.endDate = new Date(req.query.endDate as string);
      if (req.query.category) filters.category = req.query.category;

      const events = await eventService.getEventsByUser(req.userId!, filters);
      res.json(events);
    } catch (error) {
      next(error);
    }
  }
);

eventRoutes.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const event = await eventService.getEventById(req.userId!, req.params.id);
    res.json(event);
  } catch (error) {
    next(error);
  }
});

eventRoutes.patch(
  '/:id',
  [
    body('title').optional().notEmpty().trim(),
    body('startDatetime').optional().isISO8601(),
    body('endDatetime').optional().isISO8601(),
    body('category').optional().isIn(['CLASS', 'MEETING', 'SOCIAL', 'PERSONAL']),
  ],
  async (req: AuthRequest, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new AppError(400, 'Validation failed', false);
      }

      // Check for conflicts if time is being changed
      if (req.body.startDatetime || req.body.endDatetime) {
        const event = await eventService.getEventById(req.userId!, req.params.id);
        const startDate = req.body.startDatetime ? new Date(req.body.startDatetime) : event.startDatetime;
        const endDate = req.body.endDatetime ? new Date(req.body.endDatetime) : event.endDatetime;
        
        const conflicts = await eventService.detectConflicts(
          req.userId!,
          startDate,
          endDate,
          req.params.id
        );

        if (conflicts.length > 0) {
          return res.status(200).json({
            warnings: { conflicts },
          });
        }
      }

      const event = await eventService.updateEvent(req.userId!, req.params.id, req.body);
      res.json(event);
    } catch (error) {
      next(error);
    }
  }
);

eventRoutes.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    await eventService.deleteEvent(req.userId!, req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

eventRoutes.post('/:id/link-task', async (req: AuthRequest, res, next) => {
  try {
    const { taskId } = req.body;
    if (!taskId) {
      throw new AppError(400, 'taskId is required');
    }

    const event = await eventService.linkTaskToEvent(req.userId!, req.params.id, taskId);
    res.json(event);
  } catch (error) {
    next(error);
  }
});

