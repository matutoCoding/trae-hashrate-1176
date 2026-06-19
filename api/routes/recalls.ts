import { Router, type Request, type Response } from 'express';
import { recallService } from '../services/recallService.js';
import type { APIResponse, Recall, RecallOrder, CommLogEntry } from '../../shared/types';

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
    const recalls = await recallService.getAllRecalls();
    sendResponse(res, { list: recalls, total: recalls.length });
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/stats', async (req: Request, res: Response): Promise<void> => {
  try {
    const stats = await recallService.getRecallStats();
    sendResponse(res, stats);
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/search', async (req: Request, res: Response): Promise<void> => {
  try {
    const { batchNo } = req.query as { batchNo: string };
    if (!batchNo) {
      sendError(res, '请提供批号', 400, 400);
      return;
    }
    const result = await recallService.searchRecallByBatchNo(batchNo);
    sendResponse(res, result);
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const recall = await recallService.getRecallById(id);
    if (!recall) {
      sendError(res, '召回记录不存在', 404, 404);
      return;
    }
    sendResponse(res, recall);
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const data = req.body as {
      batchNo: string;
      reason: string;
      affectedOrders: RecallOrder[];
    };
    if (!data.batchNo || !data.reason) {
      sendError(res, '批号和召回原因不能为空', 400, 400);
      return;
    }
    const recall = await recallService.createRecall(data);
    sendResponse(res, recall, '召回流创建成功', 0);
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const updates = req.body as Partial<Recall>;
    const recall = await recallService.updateRecall(id, updates);
    if (!recall) {
      sendError(res, '召回记录不存在', 404, 404);
      return;
    }
    sendResponse(res, recall, '召回更新成功');
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.patch('/:id/orders/:orderId/status', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id, orderId } = req.params;
    const { status } = req.body as { status: RecallOrder['recallStatus'] };
    const recall = await recallService.updateRecallOrderStatus(id, orderId, status);
    if (!recall) {
      sendError(res, '召回记录不存在', 404, 404);
      return;
    }
    sendResponse(res, recall, '订单召回状态更新成功');
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.post('/:id/orders/:orderId/logs', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id, orderId } = req.params;
    const log = req.body as Omit<CommLogEntry, 'id'>;
    if (!log.method || !log.operator || !log.content) {
      sendError(res, '沟通记录信息不完整', 400, 400);
      return;
    }
    const recall = await recallService.addCommunicationLog(id, orderId, log);
    if (!recall) {
      sendError(res, '召回记录不存在', 404, 404);
      return;
    }
    sendResponse(res, recall, '沟通记录添加成功');
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

export default router;
