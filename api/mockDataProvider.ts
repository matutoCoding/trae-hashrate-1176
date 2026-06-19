import type {
  DressBatch,
  BatchItem,
  Customer,
  Appointment,
  OccupancyBlock,
  OccupancyAction,
  Recall,
} from '../shared/types';
import {
  mockBatches,
  mockCustomers,
  mockAppointments,
  mockOccupancies,
  mockOccupancyActions,
  mockRecalls,
} from '../src/data/mockData';

const generateId = (prefix: string): string => {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
};

class MockDataProvider {
  private batches: DressBatch[];
  private customers: Customer[];
  private appointments: Appointment[];
  private occupancies: OccupancyBlock[];
  private occupancyActions: OccupancyAction[];
  private recalls: Recall[];

  constructor() {
    this.batches = JSON.parse(JSON.stringify(mockBatches));
    this.customers = JSON.parse(JSON.stringify(mockCustomers));
    this.appointments = JSON.parse(JSON.stringify(mockAppointments));
    this.occupancies = JSON.parse(JSON.stringify(mockOccupancies));
    this.occupancyActions = JSON.parse(JSON.stringify(mockOccupancyActions));
    this.recalls = JSON.parse(JSON.stringify(mockRecalls));
  }

  getAllBatches(): DressBatch[] {
    return this.batches;
  }

  getBatchById(id: string): DressBatch | undefined {
    return this.batches.find((b) => b.id === id);
  }

  getBatchByNo(batchNo: string): DressBatch | undefined {
    return this.batches.find((b) => b.batchNo === batchNo);
  }

  createBatch(data: Omit<DressBatch, 'id' | 'status' | 'items'> & { qualityCheckItems: { rfid: string; size: string; passed: boolean; defect?: string }[] }): DressBatch {
    const items: BatchItem[] = data.qualityCheckItems
      .filter((q) => q.passed)
      .map((q) => ({
        id: generateId('item'),
        rfid: q.rfid,
        size: q.size,
        status: 'available' as const,
        batchId: '',
      }));

    const newBatch: DressBatch = {
      id: generateId('batch'),
      batchNo: data.batchNo,
      style: data.style,
      styleCode: data.styleCode,
      supplier: data.supplier,
      sizes: data.sizes,
      quantity: data.qualityCheckItems.length,
      qualityPassed: items.length,
      qualityFailed: data.qualityCheckItems.length - items.length,
      expiryDate: data.expiryDate,
      receivedDate: data.receivedDate,
      status: 'in_stock',
      remark: data.remark,
      images: data.images,
      items,
    };

    items.forEach((item) => {
      item.batchId = newBatch.id;
    });

    this.batches.push(newBatch);
    return newBatch;
  }

  updateBatch(id: string, updates: Partial<DressBatch>): DressBatch | undefined {
    const index = this.batches.findIndex((b) => b.id === id);
    if (index === -1) return undefined;
    this.batches[index] = { ...this.batches[index], ...updates };
    return this.batches[index];
  }

  deleteBatch(id: string): boolean {
    const index = this.batches.findIndex((b) => b.id === id);
    if (index === -1) return false;
    this.batches.splice(index, 1);
    return true;
  }

  updateBatchItem(batchId: string, itemId: string, updates: Partial<BatchItem>): BatchItem | undefined {
    const batch = this.batches.find((b) => b.id === batchId);
    if (!batch) return undefined;
    const itemIndex = batch.items.findIndex((i) => i.id === itemId);
    if (itemIndex === -1) return undefined;
    batch.items[itemIndex] = { ...batch.items[itemIndex], ...updates };
    return batch.items[itemIndex];
  }

  getAllCustomers(): Customer[] {
    return this.customers;
  }

  getCustomerById(id: string): Customer | undefined {
    return this.customers.find((c) => c.id === id);
  }

  createCustomer(data: Omit<Customer, 'id'>): Customer {
    const newCustomer: Customer = {
      id: generateId('cust'),
      ...data,
    };
    this.customers.push(newCustomer);
    return newCustomer;
  }

  updateCustomer(id: string, updates: Partial<Customer>): Customer | undefined {
    const index = this.customers.findIndex((c) => c.id === id);
    if (index === -1) return undefined;
    this.customers[index] = { ...this.customers[index], ...updates };
    return this.customers[index];
  }

  getAllAppointments(): Appointment[] {
    return this.appointments;
  }

  getAppointmentById(id: string): Appointment | undefined {
    return this.appointments.find((a) => a.id === id);
  }

  getAppointmentsByDateRange(startDate: string, endDate: string): Appointment[] {
    return this.appointments.filter(
      (a) => a.startTime >= startDate && a.startTime <= endDate,
    );
  }

  createAppointment(data: Omit<Appointment, 'id'>): Appointment {
    const newAppointment: Appointment = {
      id: generateId('order'),
      ...data,
    };
    this.appointments.push(newAppointment);
    return newAppointment;
  }

  updateAppointment(id: string, updates: Partial<Appointment>): Appointment | undefined {
    const index = this.appointments.findIndex((a) => a.id === id);
    if (index === -1) return undefined;
    this.appointments[index] = { ...this.appointments[index], ...updates };
    return this.appointments[index];
  }

  deleteAppointment(id: string): boolean {
    const index = this.appointments.findIndex((a) => a.id === id);
    if (index === -1) return false;
    this.appointments.splice(index, 1);
    return true;
  }

  getAllOccupancies(): OccupancyBlock[] {
    return this.occupancies;
  }

  getOccupancyById(id: string): OccupancyBlock | undefined {
    return this.occupancies.find((o) => o.id === id);
  }

  getOccupanciesByItemId(itemId: string): OccupancyBlock[] {
    return this.occupancies.filter((o) => o.itemId === itemId && o.status === 'active');
  }

  getOccupanciesByDateRange(startDate: string, endDate: string): OccupancyBlock[] {
    return this.occupancies.filter(
      (o) => o.endTime >= startDate && o.startTime <= endDate && o.status === 'active',
    );
  }

  createOccupancy(data: Omit<OccupancyBlock, 'id'>): OccupancyBlock {
    const newOccupancy: OccupancyBlock = {
      id: generateId('occ'),
      ...data,
    };
    this.occupancies.push(newOccupancy);
    return newOccupancy;
  }

  updateOccupancy(id: string, updates: Partial<OccupancyBlock>): OccupancyBlock | undefined {
    const index = this.occupancies.findIndex((o) => o.id === id);
    if (index === -1) return undefined;
    this.occupancies[index] = { ...this.occupancies[index], ...updates };
    return this.occupancies[index];
  }

  deleteOccupancy(id: string): boolean {
    const index = this.occupancies.findIndex((o) => o.id === id);
    if (index === -1) return false;
    this.occupancies.splice(index, 1);
    return true;
  }

  bulkDeleteOccupancies(ids: string[]): number {
    let deleted = 0;
    ids.forEach((id) => {
      if (this.deleteOccupancy(id)) deleted++;
    });
    return deleted;
  }

  getAllOccupancyActions(): OccupancyAction[] {
    return this.occupancyActions;
  }

  createOccupancyAction(data: Omit<OccupancyAction, 'id'>): OccupancyAction {
    const newAction: OccupancyAction = {
      id: generateId('action'),
      ...data,
    };
    this.occupancyActions.push(newAction);
    return newAction;
  }

  getAllRecalls(): Recall[] {
    return this.recalls;
  }

  getRecallById(id: string): Recall | undefined {
    return this.recalls.find((r) => r.id === id);
  }

  getRecallByBatchNo(batchNo: string): Recall | undefined {
    return this.recalls.find((r) => r.batchNo === batchNo);
  }

  createRecall(data: Omit<Recall, 'id'>): Recall {
    const newRecall: Recall = {
      id: generateId('recall'),
      ...data,
    };
    this.recalls.push(newRecall);
    return newRecall;
  }

  updateRecall(id: string, updates: Partial<Recall>): Recall | undefined {
    const index = this.recalls.findIndex((r) => r.id === id);
    if (index === -1) return undefined;
    this.recalls[index] = { ...this.recalls[index], ...updates };
    return this.recalls[index];
  }

  updateRecallOrderStatus(
    recallId: string,
    orderId: string,
    status: 'not_notified' | 'notified' | 'confirmed' | 'returned' | 'processed',
  ): Recall | undefined {
    const recall = this.recalls.find((r) => r.id === recallId);
    if (!recall) return undefined;
    const order = recall.affectedOrders.find((o) => o.orderId === orderId);
    if (!order) return recall;
    order.recallStatus = status;

    const statuses = recall.affectedOrders.map((o) => o.recallStatus);
    recall.progress = {
      notified: statuses.filter((s) => s !== 'not_notified').length,
      confirmed: statuses.filter((s) => ['confirmed', 'returned', 'processed'].includes(s)).length,
      returned: statuses.filter((s) => ['returned', 'processed'].includes(s)).length,
      processed: statuses.filter((s) => s === 'processed').length,
      total: recall.affectedOrders.length,
    };

    if (recall.progress.processed === recall.progress.total) {
      recall.status = 'completed';
    } else if (recall.progress.notified > 0) {
      recall.status = 'in_progress';
    }

    return recall;
  }

  addCommunicationLog(
    recallId: string,
    orderId: string,
    log: Omit<import('../shared/types').CommLogEntry, 'id'>,
  ): Recall | undefined {
    const recall = this.recalls.find((r) => r.id === recallId);
    if (!recall) return undefined;
    const order = recall.affectedOrders.find((o) => o.orderId === orderId);
    if (!order) return recall;
    order.communicationLog.push({
      id: generateId('log'),
      ...log,
    });
    return recall;
  }
}

const dataProvider = new MockDataProvider();

export default dataProvider;
export { MockDataProvider };
