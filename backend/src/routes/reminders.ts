import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { prisma } from '../utils/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

export const reminderRoutes = Router();

reminderRoutes.use(authenticate);

reminderRoutes.get('/', async (req: AuthRequest, res, next) => {
  try {
    const reminders = await prisma.reminder.findMany({
      where: {
        userId: req.userId!,
        delivered: false,
      },
      orderBy: {
        triggerDatetime: 'asc',
      },
    });
    res.json(reminders);
  } catch (error) {
    next(error);
  }
});

reminderRoutes.post(
  '/',
  [
    body('triggerDatetime').optional().isISO8601(),
    body('message').notEmpty().trim(),
    body('linkedType').isIn(['TASK', 'DEADLINE', 'EVENT']),
    body('linkedId').optional().isString(),
    body('deliveryMethod').optional().isIn(['PUSH', 'EMAIL', 'IN_APP']),
  ],
  async (req: AuthRequest, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new AppError(400, 'Validation failed', false);
      }

      const reminder = await prisma.reminder.create({
        data: {
          userId: req.userId!,
          triggerDatetime: req.body.triggerDatetime ? new Date(req.body.triggerDatetime) : null,
          triggerCondition: req.body.triggerCondition || null,
          message: req.body.message,
          linkedType: req.body.linkedType,
          linkedId: req.body.linkedId || null,
          deliveryMethod: req.body.deliveryMethod || 'IN_APP',
        },
      });
      res.status(201).json(reminder);
    } catch (error) {
      next(error);
    }
  }
);

reminderRoutes.patch('/:id/mark-delivered', async (req: AuthRequest, res, next) => {
  try {
    const reminder = await prisma.reminder.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId!,
      },
    });

    if (!reminder) {
      throw new AppError(404, 'Reminder not found');
    }

    const updated = await prisma.reminder.update({
      where: { id: req.params.id },
      data: { delivered: true },
    });

    res.json(updated);
  } catch (error) {
    next(error);
  }
});

