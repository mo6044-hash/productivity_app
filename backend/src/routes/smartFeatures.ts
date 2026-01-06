import { Router } from 'express';
import { query } from 'express-validator';
import { smartFeaturesService } from '../services/smartFeaturesService';
import { authenticate, AuthRequest } from '../middleware/auth';

export const smartFeaturesRoutes = Router();

smartFeaturesRoutes.use(authenticate);

smartFeaturesRoutes.get('/deadlines/:id/suggestions', async (req: AuthRequest, res, next) => {
  try {
    const suggestions = await smartFeaturesService.suggestTasksForDeadline(
      req.userId!,
      req.params.id
    );
    res.json(suggestions);
  } catch (error) {
    next(error);
  }
});

smartFeaturesRoutes.get(
  '/conflicts',
  [query('date').optional().isISO8601()],
  async (req: AuthRequest, res, next) => {
    try {
      const date = req.query.date ? new Date(req.query.date as string) : new Date();
      const conflicts = await smartFeaturesService.detectTimeConflicts(req.userId!, date);
      res.json(conflicts);
    } catch (error) {
      next(error);
    }
  }
);

smartFeaturesRoutes.get('/deadlines/risk-warnings', async (req: AuthRequest, res, next) => {
  try {
    const warnings = await smartFeaturesService.getDeadlineRiskWarnings(req.userId!);
    res.json(warnings);
  } catch (error) {
    next(error);
  }
});

