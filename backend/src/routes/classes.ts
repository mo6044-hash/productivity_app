import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { classService } from '../services/classService';
import { authenticate, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

export const classRoutes = Router();

classRoutes.use(authenticate);

classRoutes.post(
  '/',
  [
    body('name').notEmpty().trim(),
    body('instructor').optional().isString(),
    body('meetingTimes').optional().isArray(),
    body('term').optional().isString(),
    body('color').optional().isString(),
  ],
  async (req: AuthRequest, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new AppError(400, 'Validation failed', false);
      }

      const classItem = await classService.createClass(req.userId!, req.body);
      res.status(201).json(classItem);
    } catch (error) {
      next(error);
    }
  }
);

classRoutes.get('/', async (req: AuthRequest, res, next) => {
  try {
    const classes = await classService.getClassesByUser(req.userId!);
    res.json(classes);
  } catch (error) {
    next(error);
  }
});

classRoutes.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const classItem = await classService.getClassById(req.userId!, req.params.id);
    res.json(classItem);
  } catch (error) {
    next(error);
  }
});

classRoutes.patch(
  '/:id',
  [
    body('name').optional().notEmpty().trim(),
    body('instructor').optional().isString(),
    body('meetingTimes').optional().isArray(),
  ],
  async (req: AuthRequest, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new AppError(400, 'Validation failed', false);
      }

      const classItem = await classService.updateClass(req.userId!, req.params.id, req.body);
      res.json(classItem);
    } catch (error) {
      next(error);
    }
  }
);

classRoutes.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    await classService.deleteClass(req.userId!, req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

