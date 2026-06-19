import { Router, type Request, type Response } from 'express';
import { occupancyService, areAdjacent } from '../services/occupancyService.js';
import type { APIResponse, OccupancyBlock, MergeRequest, SplitRequest } from '../../shared/types';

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

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { startDate, endDate, itemId } = req.query as {
      startDate?: string;
      endDate?: string;
      itemId?: string;
    };

    let occupancies: OccupancyBlock[];
    if (startDate && endDate) {
      occupancies = await occupancyService.getOccupanciesByDateRange(startDate, endDate);
    } else if (itemId) {
      occupancies = await occupancyService.getOccupanciesByItemId(itemId);
    } else {
      occupancies = await occupancyService.getAllOccupancies();
    }

    sendResponse(res, { list: occupancies, total: occupancies.length });
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/stats', async (req: Request, res: Response): Promise<void> => {
  try {
    const stats = await occupancyService.getOccupancyStats();
    sendResponse(res, stats);
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/history', async (req: Request, res: Response): Promise<void> => {
  try {
    const actions = await occupancyService.getOccupancyHistory();
    sendResponse(res, { actions, total: actions.length });
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const occupancy = await occupancyService.getOccupancyById(id);
    if (!occupancy) {
      sendError(res, '占用记录不存在', 404, 404);
      return;
    }
    sendResponse(res, occupancy);
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const data = req.body as Omit<OccupancyBlock, 'id'>;
    if (!data.itemId || !data.startTime || !data.endTime) {
      sendError(res, '单品ID和时间不能为空', 400, 400);
      return;
    }
    const occupancy = await occupancyService.createOccupancy(data);
    sendResponse(res, occupancy, '占用创建成功', 0);
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const updates = req.body as Partial<OccupancyBlock>;
    const occupancy = await occupancyService.updateOccupancy(id, updates);
    if (!occupancy) {
      sendError(res, '占用记录不存在', 404, 404);
      return;
    }
    sendResponse(res, occupancy, '占用更新成功');
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const success = await occupancyService.deleteOccupancy(id);
    if (!success) {
      sendError(res, '占用记录不存在', 404, 404);
      return;
    }
    sendResponse(res, true, '占用删除成功');
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.post('/check-adjacent', async (req: Request, res: Response): Promise<void> => {
  try {
    const { block1, block2, maxGapHours = 24 } = req.body as {
      block1: OccupancyBlock;
      block2: OccupancyBlock;
      maxGapHours?: number;
    };
    if (!block1 || !block2) {
      sendError(res, '请提供两个占用块', 400, 400);
      return;
    }
    const isAdjacent = await occupancyService.checkAdjacent(block1, block2, maxGapHours);
    sendResponse(res, { adjacent: isAdjacent });
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/merge/candidates', async (req: Request, res: Response): Promise<void> => {
  try {
    const { itemId, maxGapHours } = req.query as {
      itemId?: string;
      maxGapHours?: string;
    };
    const gap = maxGapHours ? parseInt(maxGapHours, 10) : 24;
    const candidates = await occupancyService.findAutoMergeCandidates(itemId, gap);
    sendResponse(res, { groups: candidates, totalGroups: candidates.length });
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.post('/merge', async (req: Request, res: Response): Promise<void> => {
  try {
    const data = req.body as MergeRequest & { operator?: string; remark?: string };
    if (!data.itemId || !data.occupancyIds || !data.customerId) {
      sendError(res, '单品ID、占用ID列表和客户ID不能为空', 400, 400);
      return;
    }
    if (data.occupancyIds.length < 2) {
      sendError(res, '至少需要2个占用块才能合并', 400, 400);
      return;
    }
    const result = await occupancyService.merge(data);
    sendResponse(res, result, '合并成功');
  } catch (error) {
    sendError(res, (error as Error).message, 400, 400);
  }
});

router.post('/split', async (req: Request, res: Response): Promise<void> => {
  try {
    const data = req.body as SplitRequest & { operator?: string };
    if (!data.occupancyId || !data.splitDate) {
      sendError(res, '占用ID和拆分日期不能为空', 400, 400);
      return;
    }
    const result = await occupancyService.split(data);
    sendResponse(res, result, '拆分成功');
  } catch (error) {
    sendError(res, (error as Error).message, 400, 400);
  }
});

export default router;
