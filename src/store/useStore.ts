import { create } from 'zustand';
import type {
  DressBatch,
  Recall,
  Appointment,
  OccupancyBlock,
  OccupancyAction,
  Customer,
  DashboardStats,
  APIResponse,
  BatchCreateRequest,
  MergeRequest,
  SplitRequest,
} from '../../shared/types';

const API_BASE = '/api';

interface LoadingState {
  batches: boolean;
  recalls: boolean;
  appointments: boolean;
  occupancies: boolean;
  customers: boolean;
  dashboard: boolean;
}

interface AppStore {
  batches: DressBatch[];
  recalls: Recall[];
  appointments: Appointment[];
  occupancies: OccupancyBlock[];
  occupancyActions: OccupancyAction[];
  customers: Customer[];
  dashboard: DashboardStats | null;
  loading: LoadingState;
  error: string | null;

  setBatches: (batches: DressBatch[]) => void;
  setRecalls: (recalls: Recall[]) => void;
  setAppointments: (appointments: Appointment[]) => void;
  setOccupancies: (occupancies: OccupancyBlock[]) => void;
  setCustomers: (customers: Customer[]) => void;
  setDashboard: (dashboard: DashboardStats) => void;
  setError: (error: string | null) => void;
  setLoading: (key: keyof LoadingState, value: boolean) => void;

  loadBatches: () => Promise<void>;
  loadBatchById: (id: string) => Promise<DressBatch | undefined>;
  createBatch: (data: BatchCreateRequest) => Promise<DressBatch | undefined>;
  updateBatch: (id: string, updates: Partial<DressBatch>) => Promise<DressBatch | undefined>;
  deleteBatch: (id: string) => Promise<boolean>;

  loadRecalls: () => Promise<void>;
  loadRecallById: (id: string) => Promise<Recall | undefined>;
  searchRecallByBatchNo: (batchNo: string) => Promise<{
    batch: DressBatch | undefined;
    recall: Recall | undefined;
    affectedOrders: any[];
    affectedCustomers: number;
  } | null>;
  createRecall: (data: { batchNo: string; reason: string; affectedOrders: any[] }) => Promise<Recall | undefined>;
  updateRecall: (id: string, updates: Partial<Recall>) => Promise<Recall | undefined>;
  updateRecallOrderStatus: (recallId: string, orderId: string, status: any) => Promise<Recall | undefined>;

  loadAppointments: () => Promise<void>;
  loadSchedule: (startDate: string, endDate: string, itemIds?: string[]) => Promise<{
    occupancyBlocks: OccupancyBlock[];
    appointments: Appointment[];
  } | null>;
  createAppointment: (data: any) => Promise<Appointment | undefined>;
  updateAppointment: (id: string, updates: Partial<Appointment>) => Promise<Appointment | undefined>;
  cancelAppointment: (id: string) => Promise<Appointment | undefined>;
  deleteAppointment: (id: string) => Promise<boolean>;

  loadCustomers: () => Promise<void>;
  createCustomer: (data: Omit<Customer, 'id'>) => Promise<Customer | undefined>;
  updateCustomer: (id: string, updates: Partial<Customer>) => Promise<Customer | undefined>;

  loadOccupancies: (params?: { startDate?: string; endDate?: string; itemId?: string }) => Promise<void>;
  loadOccupancyHistory: () => Promise<void>;
  mergeOccupancies: (params: MergeRequest & { operator?: string; remark?: string }) => Promise<{
    mergedBlock: OccupancyBlock;
    mergedCount: number;
  } | null>;
  splitOccupancy: (params: SplitRequest & { operator?: string }) => Promise<{
    beforeBlock: OccupancyBlock;
    afterBlock: OccupancyBlock | null;
    refundProcessed: boolean;
  } | null>;
  findMergeCandidates: (itemId?: string, maxGapHours?: number) => Promise<OccupancyBlock[][]>;

  loadDashboard: () => Promise<void>;
}

const fetchApi = async <T>(
  url: string,
  options?: RequestInit,
): Promise<T | null> => {
  try {
    const res = await fetch(`${API_BASE}${url}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
      ...options,
    });
    const json = (await res.json()) as APIResponse<T>;
    if (json.code === 0) {
      return json.data;
    }
    throw new Error(json.message || '请求失败');
  } catch (error) {
    throw error;
  }
};

export const useStore = create<AppStore>((set, get) => ({
  batches: [],
  recalls: [],
  appointments: [],
  occupancies: [],
  occupancyActions: [],
  customers: [],
  dashboard: null,
  loading: {
    batches: false,
    recalls: false,
    appointments: false,
    occupancies: false,
    customers: false,
    dashboard: false,
  },
  error: null,

  setBatches: (batches) => set({ batches }),
  setRecalls: (recalls) => set({ recalls }),
  setAppointments: (appointments) => set({ appointments }),
  setOccupancies: (occupancies) => set({ occupancies }),
  setCustomers: (customers) => set({ customers }),
  setDashboard: (dashboard) => set({ dashboard }),
  setError: (error) => set({ error }),
  setLoading: (key, value) =>
    set((state) => ({ loading: { ...state.loading, [key]: value } })),

  loadBatches: async () => {
    try {
      get().setLoading('batches', true);
      const data = await fetchApi<{ list: DressBatch[]; total: number }>('/batches');
      if (data) {
        set({ batches: data.list });
      }
    } catch (error) {
      set({ error: (error as Error).message });
    } finally {
      get().setLoading('batches', false);
    }
  },

  loadBatchById: async (id) => {
    try {
      const data = await fetchApi<DressBatch>(`/batches/${id}`);
      return data || undefined;
    } catch (error) {
      set({ error: (error as Error).message });
      return undefined;
    }
  },

  createBatch: async (batchData) => {
    try {
      const data = await fetchApi<DressBatch>('/batches', {
        method: 'POST',
        body: JSON.stringify(batchData),
      });
      if (data) {
        set((state) => ({ batches: [...state.batches, data] }));
      }
      return data || undefined;
    } catch (error) {
      set({ error: (error as Error).message });
      return undefined;
    }
  },

  updateBatch: async (id, updates) => {
    try {
      const data = await fetchApi<DressBatch>(`/batches/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
      if (data) {
        set((state) => ({
          batches: state.batches.map((b) => (b.id === id ? data : b)),
        }));
      }
      return data || undefined;
    } catch (error) {
      set({ error: (error as Error).message });
      return undefined;
    }
  },

  deleteBatch: async (id) => {
    try {
      const data = await fetchApi<boolean>(`/batches/${id}`, {
        method: 'DELETE',
      });
      if (data) {
        set((state) => ({
          batches: state.batches.filter((b) => b.id !== id),
        }));
      }
      return data || false;
    } catch (error) {
      set({ error: (error as Error).message });
      return false;
    }
  },

  loadRecalls: async () => {
    try {
      get().setLoading('recalls', true);
      const data = await fetchApi<{ list: Recall[]; total: number }>('/recalls');
      if (data) {
        set({ recalls: data.list });
      }
    } catch (error) {
      set({ error: (error as Error).message });
    } finally {
      get().setLoading('recalls', false);
    }
  },

  loadRecallById: async (id) => {
    try {
      const data = await fetchApi<Recall>(`/recalls/${id}`);
      return data || undefined;
    } catch (error) {
      set({ error: (error as Error).message });
      return undefined;
    }
  },

  searchRecallByBatchNo: async (batchNo) => {
    try {
      const data = await fetchApi<{
        batch: DressBatch | undefined;
        recall: Recall | undefined;
        affectedOrders: any[];
        affectedCustomers: number;
      }>(`/recalls/search?batchNo=${encodeURIComponent(batchNo)}`);
      return data;
    } catch (error) {
      set({ error: (error as Error).message });
      return null;
    }
  },

  createRecall: async (recallData) => {
    try {
      const data = await fetchApi<Recall>('/recalls', {
        method: 'POST',
        body: JSON.stringify(recallData),
      });
      if (data) {
        set((state) => ({ recalls: [...state.recalls, data] }));
      }
      return data || undefined;
    } catch (error) {
      set({ error: (error as Error).message });
      return undefined;
    }
  },

  updateRecall: async (id, updates) => {
    try {
      const data = await fetchApi<Recall>(`/recalls/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
      if (data) {
        set((state) => ({
          recalls: state.recalls.map((r) => (r.id === id ? data : r)),
        }));
      }
      return data || undefined;
    } catch (error) {
      set({ error: (error as Error).message });
      return undefined;
    }
  },

  updateRecallOrderStatus: async (recallId, orderId, status) => {
    try {
      const data = await fetchApi<Recall>(
        `/recalls/${recallId}/orders/${orderId}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        },
      );
      if (data) {
        set((state) => ({
          recalls: state.recalls.map((r) => (r.id === recallId ? data : r)),
        }));
      }
      return data || undefined;
    } catch (error) {
      set({ error: (error as Error).message });
      return undefined;
    }
  },

  loadAppointments: async () => {
    try {
      get().setLoading('appointments', true);
      const data = await fetchApi<{ list: Appointment[]; total: number }>(
        '/schedule/appointments',
      );
      if (data) {
        set({ appointments: data.list });
      }
    } catch (error) {
      set({ error: (error as Error).message });
    } finally {
      get().setLoading('appointments', false);
    }
  },

  loadSchedule: async (startDate, endDate, itemIds) => {
    try {
      const params = new URLSearchParams({ startDate, endDate });
      if (itemIds && itemIds.length > 0) {
        params.set('itemIds', itemIds.join(','));
      }
      const data = await fetchApi<{
        occupancyBlocks: OccupancyBlock[];
        appointments: Appointment[];
      }>(`/schedule/schedule?${params.toString()}`);
      return data;
    } catch (error) {
      set({ error: (error as Error).message });
      return null;
    }
  },

  createAppointment: async (apptData) => {
    try {
      const data = await fetchApi<Appointment>('/schedule/appointments', {
        method: 'POST',
        body: JSON.stringify(apptData),
      });
      if (data) {
        set((state) => ({ appointments: [...state.appointments, data] }));
      }
      return data || undefined;
    } catch (error) {
      set({ error: (error as Error).message });
      return undefined;
    }
  },

  updateAppointment: async (id, updates) => {
    try {
      const data = await fetchApi<Appointment>(
        `/schedule/appointments/${id}`,
        {
          method: 'PUT',
          body: JSON.stringify(updates),
        },
      );
      if (data) {
        set((state) => ({
          appointments: state.appointments.map((a) =>
            a.id === id ? data : a,
          ),
        }));
      }
      return data || undefined;
    } catch (error) {
      set({ error: (error as Error).message });
      return undefined;
    }
  },

  cancelAppointment: async (id) => {
    try {
      const data = await fetchApi<Appointment>(
        `/schedule/appointments/${id}/cancel`,
        {
          method: 'POST',
        },
      );
      if (data) {
        set((state) => ({
          appointments: state.appointments.map((a) =>
            a.id === id ? data : a,
          ),
        }));
        await get().loadOccupancies();
        await get().loadBatches();
      }
      return data || undefined;
    } catch (error) {
      set({ error: (error as Error).message });
      return undefined;
    }
  },

  deleteAppointment: async (id) => {
    try {
      const data = await fetchApi<boolean>(
        `/schedule/appointments/${id}`,
        {
          method: 'DELETE',
        },
      );
      if (data) {
        set((state) => ({
          appointments: state.appointments.filter((a) => a.id !== id),
        }));
      }
      return data || false;
    } catch (error) {
      set({ error: (error as Error).message });
      return false;
    }
  },

  loadCustomers: async () => {
    try {
      get().setLoading('customers', true);
      const data = await fetchApi<{ list: Customer[]; total: number }>(
        '/schedule/customers',
      );
      if (data) {
        set({ customers: data.list });
      }
    } catch (error) {
      set({ error: (error as Error).message });
    } finally {
      get().setLoading('customers', false);
    }
  },

  createCustomer: async (custData) => {
    try {
      const data = await fetchApi<Customer>('/schedule/customers', {
        method: 'POST',
        body: JSON.stringify(custData),
      });
      if (data) {
        set((state) => ({ customers: [...state.customers, data] }));
      }
      return data || undefined;
    } catch (error) {
      set({ error: (error as Error).message });
      return undefined;
    }
  },

  updateCustomer: async (id, updates) => {
    try {
      const data = await fetchApi<Customer>(`/schedule/customers/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
      if (data) {
        set((state) => ({
          customers: state.customers.map((c) => (c.id === id ? data : c)),
        }));
      }
      return data || undefined;
    } catch (error) {
      set({ error: (error as Error).message });
      return undefined;
    }
  },

  loadOccupancies: async (params) => {
    try {
      get().setLoading('occupancies', true);
      const query = new URLSearchParams();
      if (params?.startDate) query.set('startDate', params.startDate);
      if (params?.endDate) query.set('endDate', params.endDate);
      if (params?.itemId) query.set('itemId', params.itemId);
      const qs = query.toString() ? `?${query.toString()}` : '';
      const data = await fetchApi<{ list: OccupancyBlock[]; total: number }>(
        `/occupancy${qs}`,
      );
      if (data) {
        set({ occupancies: data.list });
      }
    } catch (error) {
      set({ error: (error as Error).message });
    } finally {
      get().setLoading('occupancies', false);
    }
  },

  loadOccupancyHistory: async () => {
    try {
      const data = await fetchApi<{
        actions: OccupancyAction[];
        total: number;
      }>('/occupancy/history');
      if (data) {
        set({ occupancyActions: data.actions });
      }
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  mergeOccupancies: async (params) => {
    try {
      const data = await fetchApi<{
        mergedBlock: OccupancyBlock;
        mergedCount: number;
      }>('/occupancy/merge', {
        method: 'POST',
        body: JSON.stringify(params),
      });
      if (data) {
        await get().loadOccupancies();
        await get().loadOccupancyHistory();
      }
      return data;
    } catch (error) {
      set({ error: (error as Error).message });
      return null;
    }
  },

  splitOccupancy: async (params) => {
    try {
      const data = await fetchApi<{
        beforeBlock: OccupancyBlock;
        afterBlock: OccupancyBlock | null;
        refundProcessed: boolean;
      }>('/occupancy/split', {
        method: 'POST',
        body: JSON.stringify(params),
      });
      if (data) {
        await get().loadOccupancies();
        await get().loadOccupancyHistory();
      }
      return data;
    } catch (error) {
      set({ error: (error as Error).message });
      return null;
    }
  },

  findMergeCandidates: async (itemId, maxGapHours = 24) => {
    try {
      const query = new URLSearchParams();
      if (itemId) query.set('itemId', itemId);
      query.set('maxGapHours', String(maxGapHours));
      const data = await fetchApi<{
        groups: OccupancyBlock[][];
        totalGroups: number;
      }>(`/occupancy/merge/candidates?${query.toString()}`);
      return data?.groups || [];
    } catch (error) {
      set({ error: (error as Error).message });
      return [];
    }
  },

  loadDashboard: async () => {
    try {
      get().setLoading('dashboard', true);
      const data = await fetchApi<DashboardStats>('/dashboard/stats');
      if (data) {
        set({ dashboard: data });
      }
    } catch (error) {
      set({ error: (error as Error).message });
    } finally {
      get().setLoading('dashboard', false);
    }
  },
}));

export default useStore;
