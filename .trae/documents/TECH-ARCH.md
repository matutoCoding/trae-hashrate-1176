## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        A["React 18 + TypeScript"]
        B["Zustand 状态管理"]
        C["React Router 路由"]
        D["TailwindCSS 样式"]
        E["Lucide React 图标"]
    end
    
    subgraph "后端层"
        F["Express.js 4 API服务"]
        G["批次 Controller"]
        H["召回 Controller"]
        I["排期 Controller"]
        J["占用 Controller"]
        K["Service 业务逻辑层"]
    end
    
    subgraph "数据层"
        L["Zustand Store (前端状态)"]
        M["Mock 数据服务 (本地JSON)"]
        N["内存数据持久化"]
    end
    
    A --> C
    A --> B
    A --> D
    A --> E
    B <--> L
    A -->|HTTP请求| F
    F --> G
    F --> H
    F --> I
    F --> J
    G --> K
    H --> K
    I --> K
    J --> K
    K <--> M
    M <--> N
```

## 2. 技术说明

- **前端框架**：React@18 + TypeScript@5
- **构建工具**：Vite@5
- **后端框架**：Express@4 + TypeScript
- **状态管理**：Zustand@4
- **路由管理**：React Router DOM@6
- **样式方案**：TailwindCSS@3
- **图标库**：Lucide React@0.344
- **日期处理**：Day.js@1.11
- **数据持久化**：本地内存 + JSON文件（Mock模式，后续可扩展SQLite/PostgreSQL）
- **初始化工具**：vite-init，使用 react-express-ts 模板

## 3. 路由定义

| 路由 | 页面组件 | 用途 |
|------|----------|------|
| / | Dashboard | 首页仪表盘，数据概览和快捷入口 |
| /batches | BatchList | 礼服批次列表页 |
| /batches/new | BatchCreate | 到货验收入库登记页 |
| /batches/:id | BatchDetail | 批次详情页 |
| /recalls | RecallList | 召回管理列表页 |
| /recalls/search | RecallSearch | 按批号反查召回页 |
| /recalls/:id | RecallDetail | 召回详情和进度跟踪页 |
| /schedule | ScheduleCalendar | 礼服排期日历页 |
| /schedule/appointments | AppointmentList | 预约登记列表页 |
| /schedule/appointments/new | AppointmentCreate | 新增预约登记页 |
| /occupancy | OccupancyOverview | 占用区间概览页 |
| /occupancy/history | OccupancyHistory | 合并拆分操作历史页 |

## 4. API 接口定义

### 4.1 批次相关接口

```typescript
// 类型定义
interface DressBatch {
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

interface BatchItem {
  id: string;
  rfid: string;
  size: string;
  status: 'available' | 'rented' | 'reserved' | 'repairing' | 'recalled';
  currentOrderId?: string;
}

// 请求/响应
type BatchListResponse = APIResponse<{ list: DressBatch[]; total: number }>;
type BatchCreateRequest = Omit<DressBatch, 'id' | 'status' | 'items'> & {
  qualityCheckItems: QualityCheckItem[];
};
type BatchDetailResponse = APIResponse<DressBatch>;
```

### 4.2 召回相关接口

```typescript
interface Recall {
  id: string;
  batchNo: string;
  reason: string;
  createdAt: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  affectedOrders: RecallOrder[];
  progress: { notified: number; confirmed: number; returned: number; processed: number; total: number };
}

interface RecallOrder {
  orderId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  weddingDate: string;
  rentalPeriod: { start: string; end: string };
  items: { itemId: string; rfid: string; size: string }[];
  recallStatus: 'not_notified' | 'notified' | 'confirmed' | 'returned' | 'processed';
  communicationLog: CommLogEntry[];
}

type RecallSearchRequest = { batchNo: string };
type RecallSearchResponse = APIResponse<{
  batch: DressBatch;
  affectedOrders: RecallOrder[];
  affectedCustomers: number;
}>;
```

### 4.3 排期相关接口

```typescript
interface Appointment {
  id: string;
  orderNo: string;
  type: 'fitting' | 'rental';
  customer: Customer;
  dressItems: { itemId: string; rfid: string; style: string; size: string }[];
  startTime: string;
  endTime: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  deposit: number;
  remark: string;
  occupancyId?: string;
}

interface Customer {
  id: string;
  groomName: string;
  brideName: string;
  phone: string;
  weddingDate: string;
  address: string;
}

type ScheduleQueryRequest = {
  startDate: string;
  endDate: string;
  itemIds?: string[];
};
type ScheduleQueryResponse = APIResponse<{
  occupancyBlocks: OccupancyBlock[];
  appointments: Appointment[];
}>;
```

### 4.4 占用合并拆分接口

```typescript
interface OccupancyBlock {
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

interface MergeRequest {
  itemId: string;
  occupancyIds: string[];
  customerId: string;
}
interface MergeResponse = APIResponse<{ mergedBlock: OccupancyBlock; mergedCount: number }>;

interface SplitRequest {
  occupancyId: string;
  splitDate: string;
  cancelAfterSplit: boolean;
  refundAmount: number;
  reason: string;
}
interface SplitResponse = APIResponse<{
  beforeBlock: OccupancyBlock;
  afterBlock: OccupancyBlock;
  refundProcessed: boolean;
}>;

type OccupancyHistoryResponse = APIResponse<{
  actions: OccupancyAction[];
}>;
interface OccupancyAction {
  id: string;
  type: 'merge' | 'split';
  operator: string;
  timestamp: string;
  beforeSnapshot: OccupancyBlock[];
  afterSnapshot: OccupancyBlock[];
  remark: string;
}
```

### 4.5 通用响应结构

```typescript
interface APIResponse<T> {
  code: 0 | number;
  message: string;
  data: T;
  timestamp: number;
}
```

## 5. 后端服务架构

```mermaid
graph LR
    subgraph "Client"
        REACT["React 前端"]
    end
    
    subgraph "API Layer"
        APP["Express App (api/index.ts)"]
        MW["中间件 (CORS/日志/错误处理)"]
    end
    
    subgraph "Controllers"
        C1["BatchController"]
        C2["RecallController"]
        C3["ScheduleController"]
        C4["OccupancyController"]
        C5["DashboardController"]
    end
    
    subgraph "Services"
        S1["BatchService"]
        S2["RecallService"]
        S3["ScheduleService"]
        S4["OccupancyService (合并/拆分核心算法)"]
        S5["NotificationService"]
    end
    
    subgraph "Data Access"
        D1["MockDataProvider"]
        D2["FileStorage (JSON)"]
    end
    
    REACT --> APP
    APP --> MW
    MW --> C1 & C2 & C3 & C4 & C5
    C1 --> S1
    C2 --> S2
    C3 --> S3
    C4 --> S4
    C5 --> S1 & S2 & S3 & S4
    S2 --> S5
    S1 & S2 & S3 & S4 --> D1
    D1 --> D2
```

## 6. 数据模型

### 6.1 实体关系图

```mermaid
erDiagram
    DRESS_BATCH ||--o{ BATCH_ITEM : contains
    DRESS_BATCH {
        string id PK
        string batchNo UK
        string style
        string styleCode
        string supplier
        int quantity
        date expiryDate
        date receivedDate
        string status
    }
    
    BATCH_ITEM {
        string id PK
        string rfid UK
        string size
        string status
        string batchId FK
    }
    
    CUSTOMER ||--o{ APPOINTMENT : makes
    CUSTOMER {
        string id PK
        string groomName
        string brideName
        string phone
        date weddingDate
    }
    
    APPOINTMENT ||--o{ APPOINTMENT_ITEM : includes
    APPOINTMENT {
        string id PK
        string orderNo UK
        string type
        string customerId FK
        datetime startTime
        datetime endTime
        string status
        decimal deposit
    }
    
    APPOINTMENT_ITEM }o--|| BATCH_ITEM : references
    APPOINTMENT_ITEM {
        string id PK
        string appointmentId FK
        string itemId FK
    }
    
    OCCUPANCY_BLOCK ||--o{ APPOINTMENT : links
    OCCUPANCY_BLOCK {
        string id PK
        string itemId FK
        string customerId FK
        datetime startTime
        datetime endTime
        string source
        string mergedFrom
        string splitFrom
        string status
    }
    
    RECALL ||--o{ RECALL_ORDER : tracks
    RECALL {
        string id PK
        string batchNo FK
        string reason
        string status
        datetime createdAt
    }
    
    RECALL_ORDER }o--|| CUSTOMER : involves
    RECALL_ORDER {
        string id PK
        string recallId FK
        string orderId FK
        string customerId FK
        string recallStatus
    }
```

### 6.2 核心Mock数据

初始化时将注入以下测试数据：
- 5个礼服批次（含20+件具体礼服单品），覆盖不同款式、尺码、效期
- 15个客户档案（含新人姓名、联系方式、婚期）
- 30+条预约记录，覆盖试穿和租赁两种类型
- 若干相邻档期案例，用于演示自动合并功能
- 若干整段占用案例，用于演示拆分功能
- 2个召回案例，一个进行中一个已完成
