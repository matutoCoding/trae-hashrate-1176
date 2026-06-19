import type { DressBatch, BatchCreateRequest } from '../../shared/types';
import dataProvider from '../mockDataProvider';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const batchService = {
  async getAllBatches(): Promise<DressBatch[]> {
    await delay(200);
    return dataProvider.getAllBatches();
  },

  async getBatchById(id: string): Promise<DressBatch | undefined> {
    await delay(150);
    return dataProvider.getBatchById(id);
  },

  async getBatchByNo(batchNo: string): Promise<DressBatch | undefined> {
    await delay(150);
    return dataProvider.getBatchByNo(batchNo);
  },

  async createBatch(data: BatchCreateRequest): Promise<DressBatch> {
    await delay(300);
    return dataProvider.createBatch(data);
  },

  async updateBatch(id: string, updates: Partial<DressBatch>): Promise<DressBatch | undefined> {
    await delay(200);
    return dataProvider.updateBatch(id, updates);
  },

  async deleteBatch(id: string): Promise<boolean> {
    await delay(200);
    return dataProvider.deleteBatch(id);
  },

  async updateBatchItem(
    batchId: string,
    itemId: string,
    updates: Partial<import('../../shared/types').BatchItem>,
  ): Promise<import('../../shared/types').BatchItem | undefined> {
    await delay(200);
    return dataProvider.updateBatchItem(batchId, itemId, updates);
  },

  async updateBatchStatus(batchId: string, status: DressBatch['status']): Promise<DressBatch | undefined> {
    await delay(200);
    const batch = dataProvider.getBatchById(batchId);
    if (!batch) return undefined;

    batch.status = status;
    if (status === 'recalled') {
      batch.items.forEach((item) => {
        item.status = 'recalled';
      });
    }

    return dataProvider.updateBatch(batchId, batch);
  },

  async getBatchItemsStats(batchId: string): Promise<{
    total: number;
    available: number;
    rented: number;
    reserved: number;
    repairing: number;
    recalled: number;
  } | undefined> {
    await delay(100);
    const batch = dataProvider.getBatchById(batchId);
    if (!batch) return undefined;

    const stats = {
      total: batch.items.length,
      available: 0,
      rented: 0,
      reserved: 0,
      repairing: 0,
      recalled: 0,
    };

    batch.items.forEach((item) => {
      if (stats[item.status] !== undefined) {
        stats[item.status]++;
      }
    });

    return stats;
  },
};
