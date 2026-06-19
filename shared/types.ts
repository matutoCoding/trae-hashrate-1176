export interface DressBatch {
  id: string;
  batchNo: string;
  style: string;
  styleCode: string;
  supplier: string;
  sizes: string[];
  quantity: number;
  qualityPassed: number;
  qualityFailed: number;
  expiryDate: string;
  receivedDate: string;
  status: 'in_stock' | 'rented_out' | 'partial_rented' | 'recalled' | 'disposed';
  remark: string;
  images: string[];
  items: BatchItem[];
}

export interface BatchItem {
  id: string;
  rfid: string;
  size: string;
  status: 'available' | 'rented' | 'reserved' | 'repairing' | 'recalled';
  currentOrderId?: string;
  batchId: string;
}

export interface QualityCheckItem {
  rfid: string;
  size: string;
  passed: boolean;
  defect?: string;
}

export interface CommLogEntry {
  id: string;
  timestamp: string;
  method: 'phone' | 'sms' | 'wechat' | 'email';
  operator: string;
  content: string;
}

export interface Recall {
  id: string;
  batchNo: string;
  reason: string;
  createdAt: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  affectedOrders: RecallOrder[];
  progress: {
    notified: number;
    confirmed: number;
    returned: number;
    processed: number;
    total: number;
  };
}

export interface RecallOrder {
  orderId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  weddingDate: string;
  rentalPeriod: {
    start: string;
    end: string;
  };
  items: {
    itemId: string;
    rfid: string;
    size: string;
  }[];
  recallStatus: 'not_notified' | 'notified' | 'confirmed' | 'returned' | 'processed';
  communicationLog: CommLogEntry[];
}

export interface Appointment {
  id: string;
  orderNo: string;
  type: 'fitting' | 'rental';
  customer: Customer;
  customerId: string;
  dressItems: {
    itemId: string;
    rfid: string;
    style: string;
    size: string;
  }[];
  startTime: string;
  endTime: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  deposit: number;
  remark: string;
  occupancyId?: string;
  occupancyIds?: string[];
}

export interface Customer {
  id: string;
  groomName: string;
  brideName: string;
  phone: string;
  weddingDate: string;
  address: string;
}

export interface OccupancyBlock {
  id: string;
  itemId: string;
  rfid: string;
  customerId: string;
  customerName: string;
  startTime: string;
  endTime: string;
  source: 'appointment' | 'merged' | 'split_part';
  mergedFrom?: string[];
  splitFrom?: string;
  status: 'active' | 'completed' | 'cancelled';
  orderIds: string[];
}

export interface OccupancyAction {
  id: string;
  type: 'merge' | 'split';
  operator: string;
  timestamp: string;
  beforeSnapshot: OccupancyBlock[];
  afterSnapshot: OccupancyBlock[];
  remark: string;
}

export interface APIResponse<T> {
  code: 0 | number;
  message: string;
  data: T;
  timestamp: number;
}

export interface DashboardStats {
  totalBatches: number;
  totalItems: number;
  availableItems: number;
  rentedItems: number;
  reservedItems: number;
  repairingItems: number;
  recalledItems: number;
  totalCustomers: number;
  todayAppointments: number;
  pendingAppointments: number;
  activeOccupancies: number;
  activeRecalls: number;
  completedRecalls: number;
  monthlyRevenue: number;
  occupancyRate: number;
  recentAppointments: Appointment[];
  lowStockWarnings: {
    batch: DressBatch;
    remaining: number;
  }[];
  expiringBatches: {
    batch: DressBatch;
    daysUntilExpiry: number;
  }[];
}

export interface MergeRequest {
  itemId: string;
  occupancyIds: string[];
  customerId: string;
}

export interface SplitRequest {
  occupancyId: string;
  splitDate: string;
  cancelAfterSplit: boolean;
  refundAmount: number;
  reason: string;
}

export interface ScheduleQueryRequest {
  startDate: string;
  endDate: string;
  itemIds?: string[];
}

export interface RecallSearchRequest {
  batchNo: string;
}

export interface BatchCreateRequest extends Omit<DressBatch, 'id' | 'status' | 'items'> {
  qualityCheckItems: QualityCheckItem[];
}
