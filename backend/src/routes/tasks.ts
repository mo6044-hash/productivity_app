import { Router } from 'express';
import { body, query, validationResult } from 'express-validator';
import { taskService } from '../services/taskService';
import { authenticate, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

export const taskRoutes = Router();

taskRoutes.use(authenticate);

taskRoutes.post(
  '/',
  [
    body('title').notEmpty().trim(),
    body('status').optional().isIn(['TODO', 'IN_PROGRESS', 'DONE', 'DEFERRED']),
    body('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
    body('estimatedDuration').optional().isInt({ min: 0 }),
    body('dueDate').optional().isISO8601(),
    body('startTime').optional().isISO8601(),
    body('hardDeadline').optional().isBoolean(),
    body('classId').optional().isString(),
    body('tags').optional().isArray(),
  ],
  async (req: AuthRequest, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new AppError(400, 'Validation failed', false);
      }

      const task = await taskService.createTask(req.userId!, req.body);
      res.status(201).json(task);
    } catch (error) {
      next(error);
    }
  }
);

taskRoutes.get(
  '/',
  [
    query('status').optional().isIn(['TODO', 'IN_PROGRESS', 'DONE', 'DEFERRED']),
    query('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
    query('classId').optional().isString(),
  ],
  async (req: AuthRequest, res, next) => {
    try {
      const filters: any = {};
      if (req.query.status) filters.status = req.query.status;
      if (req.query.priority) filters.priority = req.query.priority;
      if (req.query.classId) filters.classId = req.query.classId as string;

      const tasks = await taskService.getTasksByUser(req.userId!, filters);
      res.json(tasks);
    } catch (error) {
      next(error);
    }
  }
);

taskRoutes.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const task = await taskService.getTaskById(req.userId!, req.params.id);
    res.json(task);
  } catch (error) {
    next(error);
  }
});

taskRoutes.patch(
  '/:id',
  [
    body('title').optional().notEmpty().trim(),
    body('status').optional().isIn(['TODO', 'IN_PROGRESS', 'DONE', 'DEFERRED']),
    body('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  ],
  async (req: AuthRequest, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new AppError(400, 'Validation failed', false);
      }

      const task = await taskService.updateTask(req.userId!, req.params.id, req.body);
      res.json(task);
    } catch (error) {
      next(error);
    }
  }
);

taskRoutes.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    await taskService.deleteTask(req.userId!, req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

taskRoutes.post(
  '/bulk-update',
  [
    body('taskIds').isArray({ min: 1 }),
    body('updates').isObject(),
  ],
  async (req: AuthRequest, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new AppError(400, 'Validation failed', false);
      }

      const result = await taskService.bulkUpdateTasks(
        req.userId!,
        req.body.taskIds,
        req.body.updates
      );
      res.json(result);
    } catch (error) {
      next(error);
    }
  }
);

