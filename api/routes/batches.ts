import { Router, type Request, type Response } from 'express';
import { batchService } from '../services/batchService.js';
import type { APIResponse, BatchCreateRequest, DressBatch } from '../../shared/types';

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
    const batches = await batchService.getAllBatches();
    sendResponse(res, { list: batches, total: batches.length });
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const batch = await batchService.getBatchById(id);
    if (!batch) {
      sendError(res, '批次不存在', 404, 404);
      return;
    }
    sendResponse(res, batch);
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/no/:batchNo', async (req: Request, res: Response): Promise<void> => {
  try {
    const { batchNo } = req.params;
    const batch = await batchService.getBatchByNo(batchNo);
    if (!batch) {
      sendError(res, '批次不存在', 404, 404);
      return;
    }
    sendResponse(res, batch);
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const data = req.body as BatchCreateRequest;
    const batch = await batchService.createBatch(data);
    sendResponse(res, batch, '批次创建成功', 0);
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const updates = req.body as Partial<DressBatch>;
    const batch = await batchService.updateBatch(id, updates);
    if (!batch) {
      sendError(res, '批次不存在', 404, 404);
      return;
    }
    sendResponse(res, batch, '批次更新成功');
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.patch('/:id/status', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status } = req.body as { status: DressBatch['status'] };
    const batch = await batchService.updateBatchStatus(id, status);
    if (!batch) {
      sendError(res, '批次不存在', 404, 404);
      return;
    }
    sendResponse(res, batch, '批次状态更新成功');
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const success = await batchService.deleteBatch(id);
    if (!success) {
      sendError(res, '批次不存在', 404, 404);
      return;
    }
    sendResponse(res, true, '批次删除成功');
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.patch('/:batchId/items/:itemId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { batchId, itemId } = req.params;
    const updates = req.body;
    const item = await batchService.updateBatchItem(batchId, itemId, updates);
    if (!item) {
      sendError(res, '单品不存在', 404, 404);
      return;
    }
    sendResponse(res, item, '单品更新成功');
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/:id/stats', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const stats = await batchService.getBatchItemsStats(id);
    if (!stats) {
      sendError(res, '批次不存在', 404, 404);
      return;
    }
    sendResponse(res, stats);
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

export default router;
