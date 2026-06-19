import { Router, type Request, type Response } from 'express';
import { dashboardService } from '../services/dashboardService.js';
import type { APIResponse } from '../../shared/types';

const router = Router();

const sendResponse = <T>(res: Response, data: T, message: string = 'success', code: number = 0): void => {
  const response: APIResponse<T> = {
    code,
    message,
    data,
    timestamp: Date.now(),
  };
  res.json(response);
};

const sendError = (res: Response, message: string, code: number = 500, status: number = 500): void => {
  res.status(status).json({
    code,
    message,
    data: null,
    timestamp: Date.now(),
  });
};

router.get('/stats', async (req: Request, res: Response): Promise<void> => {
  try {
    const stats = await dashboardService.getDashboardStats();
    sendResponse(res, stats);
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/recent-appointments', async (req: Request, res: Response): Promise<void> => {
  try {
    const { limit } = req.query as { limit?: string };
    const limitNum = limit ? parseInt(limit, 10) : 10;
    const appointments = await dashboardService.getRecentAppointments(limitNum);
    sendResponse(res, { list: appointments, total: appointments.length });
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/low-stock', async (req: Request, res: Response): Promise<void> => {
  try {
    const warnings = await dashboardService.getLowStockWarning();
    sendResponse(res, { list: warnings, total: warnings.length });
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/expiring-batches', async (req: Request, res: Response): Promise<void> => {
  try {
    const { days } = req.query as { days?: string };
    const daysNum = days ? parseInt(days, 10) : 180;
    const batches = await dashboardService.getExpiringBatches(daysNum);
    sendResponse(res, { list: batches, total: batches.length });
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/monthly-trend', async (req: Request, res: Response): Promise<void> => {
  try {
    const { months } = req.query as { months?: string };
    const monthsNum = months ? parseInt(months, 10) : 6;
    const trend = await dashboardService.getMonthlyTrend(monthsNum);
    sendResponse(res, { list: trend, total: trend.length });
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

export default router;
