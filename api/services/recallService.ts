import type { Recall, RecallOrder, CommLogEntry } from '../../shared/types';
import dataProvider from '../mockDataProvider';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const recallService = {
  async getAllRecalls(): Promise<Recall[]> {
    await delay(200);
    return dataProvider.getAllRecalls();
  },

  async getRecallById(id: string): Promise<Recall | undefined> {
    await delay(150);
    return dataProvider.getRecallById(id);
  },

  async searchRecallByBatchNo(batchNo: string): Promise<{
    batch: import('../../shared/types').DressBatch | undefined;
    recall: Recall | undefined;
    affectedOrders: RecallOrder[];
    affectedCustomers: number;
  }> {
    await delay(200);
    const batch = dataProvider.getBatchByNo(batchNo);
    const recall = dataProvider.getRecallByBatchNo(batchNo);

    let affectedOrders: RecallOrder[] = [];
    let affectedCustomers = 0;

    if (recall) {
      affectedOrders = recall.affectedOrders;
      const customerIds = new Set(affectedOrders.map((o) => o.customerId));
      affectedCustomers = customerIds.size;
    } else if (batch) {
      const appointments = dataProvider.getAllAppointments();
      const batchItemIds = batch.items.map((i) => i.id);
      const relatedAppointments = appointments.filter((a) =>
        a.dressItems.some((di) => batchItemIds.includes(di.itemId)),
      );

      const customers = dataProvider.getAllCustomers();
      affectedOrders = relatedAppointments.map((appt) => ({
        orderId: appt.id,
        customerId: appt.customerId,
        customerName: appt.customer.brideName,
        customerPhone: appt.customer.phone,
        weddingDate: appt.customer.weddingDate,
        rentalPeriod: {
          start: appt.startTime.split('T')[0],
          end: appt.endTime.split('T')[0],
        },
        items: appt.dressItems
          .filter((di) => batchItemIds.includes(di.itemId))
          .map((di) => ({
            itemId: di.itemId,
            rfid: di.rfid,
            size: di.size,
          })),
        recallStatus: 'not_notified' as const,
        communicationLog: [],
      }));

      const customerIds = new Set(affectedOrders.map((o) => o.customerId));
      affectedCustomers = customerIds.size;
    }

    return { batch, recall, affectedOrders, affectedCustomers };
  },

  async createRecall(data: {
    batchNo: string;
    reason: string;
    affectedOrders: RecallOrder[];
  }): Promise<Recall> {
    await delay(300);
    const now = new Date().toISOString();
    const total = data.affectedOrders.length;

    const newRecall: Omit<Recall, 'id'> = {
      batchNo: data.batchNo,
      reason: data.reason,
      createdAt: now,
      status: 'pending',
      affectedOrders: data.affectedOrders,
      progress: {
        notified: 0,
        confirmed: 0,
        returned: 0,
        processed: 0,
        total,
      },
    };

    const recall = dataProvider.createRecall(newRecall);

    const batch = dataProvider.getBatchByNo(data.batchNo);
    if (batch) {
      dataProvider.updateBatch(batch.id, { status: 'recalled' });
      batch.items.forEach((item) => {
        dataProvider.updateBatchItem(batch.id, item.id, { status: 'recalled' });
      });
    }

    return recall;
  },

  async updateRecall(id: string, updates: Partial<Recall>): Promise<Recall | undefined> {
    await delay(200);
    return dataProvider.updateRecall(id, updates);
  },

  async updateRecallOrderStatus(
    recallId: string,
    orderId: string,
    status: RecallOrder['recallStatus'],
  ): Promise<Recall | undefined> {
    await delay(200);
    return dataProvider.updateRecallOrderStatus(recallId, orderId, status);
  },

  async addCommunicationLog(
    recallId: string,
    orderId: string,
    log: Omit<CommLogEntry, 'id'>,
  ): Promise<Recall | undefined> {
    await delay(200);
    return dataProvider.addCommunicationLog(recallId, orderId, log);
  },

  async getRecallStats(): Promise<{
    total: number;
    pending: number;
    inProgress: number;
    completed: number;
    cancelled: number;
  }> {
    await delay(100);
    const recalls = dataProvider.getAllRecalls();
    const stats = {
      total: recalls.length,
      pending: 0,
      inProgress: 0,
      completed: 0,
      cancelled: 0,
    };

    recalls.forEach((r) => {
      if (r.status === 'pending') stats.pending++;
      else if (r.status === 'in_progress') stats.inProgress++;
      else if (r.status === 'completed') stats.completed++;
      else if (r.status === 'cancelled') stats.cancelled++;
    });

    return stats;
  },
};
