import { Router, type Request, type Response } from 'express';
import { scheduleService } from '../services/scheduleService.js';
import type { APIResponse, Appointment, Customer } from '../../shared/types';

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

router.get('/schedule', async (req: Request, res: Response): Promise<void> => {
  try {
    const { startDate, endDate, itemIds } = req.query as {
      startDate: string;
      endDate: string;
      itemIds?: string;
    };
    if (!startDate || !endDate) {
      sendError(res, '请提供开始日期和结束日期', 400, 400);
      return;
    }
    const parsedItemIds = itemIds ? itemIds.split(',') : undefined;
    const result = await scheduleService.getScheduleByDateRange(startDate, endDate, parsedItemIds);
    sendResponse(res, result);
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/appointments', async (req: Request, res: Response): Promise<void> => {
  try {
    const appointments = await scheduleService.getAllAppointments();
    sendResponse(res, { list: appointments, total: appointments.length });
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/appointments/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const appointment = await scheduleService.getAppointmentById(id);
    if (!appointment) {
      sendError(res, '预约不存在', 404, 404);
      return;
    }
    sendResponse(res, appointment);
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.post('/appointments', async (req: Request, res: Response): Promise<void> => {
  try {
    const data = req.body as (Omit<Appointment, 'id'> & { createOccupancy?: boolean });
    if (!data.customerId || !data.startTime || !data.endTime) {
      sendError(res, '客户信息和时间不能为空', 400, 400);
      return;
    }
    const appointment = await scheduleService.createAppointment(data);
    sendResponse(res, appointment, '预约创建成功', 0);
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.put('/appointments/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const updates = req.body as Partial<Appointment>;
    const appointment = await scheduleService.updateAppointment(id, updates);
    if (!appointment) {
      sendError(res, '预约不存在', 404, 404);
      return;
    }
    sendResponse(res, appointment, '预约更新成功');
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.post('/appointments/:id/cancel', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const appointment = await scheduleService.cancelAppointment(id);
    if (!appointment) {
      sendError(res, '预约不存在', 404, 404);
      return;
    }
    sendResponse(res, appointment, '预约取消成功');
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.delete('/appointments/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const success = await scheduleService.deleteAppointment(id);
    if (!success) {
      sendError(res, '预约不存在', 404, 404);
      return;
    }
    sendResponse(res, true, '预约删除成功');
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/customers', async (req: Request, res: Response): Promise<void> => {
  try {
    const customers = await scheduleService.getAllCustomers();
    sendResponse(res, { list: customers, total: customers.length });
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/customers/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const customer = await scheduleService.getCustomerById(id);
    if (!customer) {
      sendError(res, '客户不存在', 404, 404);
      return;
    }
    sendResponse(res, customer);
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/customers/:id/appointments', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const appointments = await scheduleService.getAppointmentsByCustomer(id);
    sendResponse(res, { list: appointments, total: appointments.length });
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.post('/customers', async (req: Request, res: Response): Promise<void> => {
  try {
    const data = req.body as Omit<Customer, 'id'>;
    if (!data.brideName || !data.phone) {
      sendError(res, '新娘姓名和电话不能为空', 400, 400);
      return;
    }
    const customer = await scheduleService.createCustomer(data);
    sendResponse(res, customer, '客户创建成功', 0);
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.put('/customers/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const updates = req.body as Partial<Customer>;
    const customer = await scheduleService.updateCustomer(id, updates);
    if (!customer) {
      sendError(res, '客户不存在', 404, 404);
      return;
    }
    sendResponse(res, customer, '客户更新成功');
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

router.get('/check-availability', async (req: Request, res: Response): Promise<void> => {
  try {
    const { itemId, startTime, endTime, excludeOccupancyId } = req.query as {
      itemId: string;
      startTime: string;
      endTime: string;
      excludeOccupancyId?: string;
    };
    if (!itemId || !startTime || !endTime) {
      sendError(res, '请提供单品ID和时间范围', 400, 400);
      return;
    }
    const available = await scheduleService.checkItemAvailability(itemId, startTime, endTime, excludeOccupancyId);
    sendResponse(res, { available });
  } catch (error) {
    sendError(res, (error as Error).message);
  }
});

export default router;
