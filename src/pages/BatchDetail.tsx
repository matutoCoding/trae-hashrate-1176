import { useState } from 'react';
import {
  ArrowLeft,
  Package,
  Calendar,
  Building2,
  Tag,
  Ruler,
  FileText as FileTextIcon,
  ListChecks,
  GitBranch,
  CalendarDays,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  User,
  MapPin,
  Copy,
  ChevronRight,
  Shirt,
  Radio,
  Link2,
  RefreshCcw,
} from 'lucide-react';
import dayjs from 'dayjs';
import { Link, useParams } from 'react-router-dom';

type BatchStatus = '待质检' | '在库' | '部分出库' | '已出库' | '已召回';
type ItemStatus = '在库' | '已预约' | '租赁中' | '保养中' | '维修中' | '已售' | '已召回';
type TabKey = 'items' | 'history' | 'appointments' | 'recalls';

interface BatchInfo {
  id: string;
  batchNo: string;
  style: string;
  styleNo: string;
  supplier: string;
  quantity: number;
  expiryDate: string;
  inboundDate: string;
  status: BatchStatus;
  remark: string;
  sizes: string[];
  passedCount: number;
  failedCount: number;
}

interface SingleItem {
  id: string;
  rfid: string;
  size: string;
  status: ItemStatus;
}

interface HistoryItem {
  id: string;
  time: string;
  action: string;
  operator: string;
  description: string;
  type: 'info' | 'success' | 'warning' | 'danger';
}

interface AppointmentItem {
  id: string;
  appointmentNo: string;
  customerName: string;
  phone: string;
  eventDate: string;
  itemsCount: number;
  status: '待确认' | '已确认' | '租赁中' | '已归还' | '已取消';
}

interface RecallItem {
  id: string;
  recallNo: string;
  reason: string;
  createdAt: string;
  itemsCount: number;
  status: '处理中' | '已完成' | '已撤销';
}

const mockBatch: BatchInfo = {
  id: '1',
  batchNo: 'B20260115001',
  style: '浪漫拖尾婚纱',
  styleNo: 'WS-0821',
  supplier: '苏州云锦婚纱有限公司',
  quantity: 12,
  expiryDate: '2027-06-15',
  inboundDate: '2026-01-15',
  status: '在库',
  remark: '春季新款到货，品质优良',
  sizes: ['S', 'M', 'L', 'XL'],
  passedCount: 11,
  failedCount: 1,
};

const mockItems: SingleItem[] = [
  { id: '1', rfid: 'RFID-8921-001', size: 'S', status: '在库' },
  { id: '2', rfid: 'RFID-8921-002', size: 'S', status: '已预约' },
  { id: '3', rfid: 'RFID-8921-003', size: 'M', status: '在库' },
  { id: '4', rfid: 'RFID-8921-004', size: 'M', status: '租赁中' },
  { id: '5', rfid: 'RFID-8921-005', size: 'M', status: '在库' },
  { id: '6', rfid: 'RFID-8921-006', size: 'M', status: '保养中' },
  { id: '7', rfid: 'RFID-8921-007', size: 'L', status: '在库' },
  { id: '8', rfid: 'RFID-8921-008', size: 'L', status: '在库' },
  { id: '9', rfid: 'RFID-8921-009', size: 'L', status: '维修中' },
  { id: '10', rfid: 'RFID-8921-010', size: 'XL', status: '在库' },
  { id: '11', rfid: 'RFID-8921-011', size: 'XL', status: '已召回' },
  { id: '12', rfid: 'RFID-8921-012', size: 'XL', status: '在库' },
];

const mockHistory: HistoryItem[] = [
  {
    id: '1',
    time: '2026-02-10 14:30:00',
    action: '召回操作',
    operator: '质检主管 - 王工',
    description: 'RFID-8921-011 因拉链质量问题被召回，已送返供应商',
    type: 'warning',
  },
  {
    id: '2',
    time: '2026-02-08 09:15:00',
    action: '归还入库',
    operator: '仓管 - 小李',
    description: 'RFID-8921-004 完成租赁归还，状态更新为保养中',
    type: 'info',
  },
  {
    id: '3',
    time: '2026-02-05 10:00:00',
    action: '发起租赁',
    operator: '前台 - 张小姐',
    description: 'RFID-8921-004 关联预约单 AP20260205003，客户：陈女士',
    type: 'success',
  },
  {
    id: '4',
    time: '2026-02-03 16:20:00',
    action: '创建预约',
    operator: '前台 - 张小姐',
    description: 'RFID-8921-002 被预约单 AP20260210001 锁定，婚礼日期：2026-02-28',
    type: 'info',
  },
  {
    id: '5',
    time: '2026-01-28 11:00:00',
    action: '维修送修',
    operator: '质检主管 - 王工',
    description: 'RFID-8921-009 蕾丝破损送修，预计 3 天完成',
    type: 'danger',
  },
  {
    id: '6',
    time: '2026-01-16 14:00:00',
    action: '质量验收通过',
    operator: '质检员 - 小陈',
    description: '批次抽检 12 件，合格 11 件，不合格 1 件（尺寸偏差）已标记处理',
    type: 'success',
  },
  {
    id: '7',
    time: '2026-01-15 09:30:00',
    action: '批次入库',
    operator: '仓管 - 小李',
    description: '批次 B20260115001 创建，数量 12 件，绑定 RFID 标签完成',
    type: 'info',
  },
];

const mockAppointments: AppointmentItem[] = [
  {
    id: '1',
    appointmentNo: 'AP20260210001',
    customerName: '李女士',
    phone: '138****8821',
    eventDate: '2026-02-28',
    itemsCount: 1,
    status: '已确认',
  },
  {
    id: '2',
    appointmentNo: 'AP20260205003',
    customerName: '陈女士',
    phone: '139****6672',
    eventDate: '2026-02-20',
    itemsCount: 1,
    status: '租赁中',
  },
  {
    id: '3',
    appointmentNo: 'AP20260120007',
    customerName: '王女士',
    phone: '137****3345',
    eventDate: '2026-01-25',
    itemsCount: 1,
    status: '已归还',
  },
];

const mockRecalls: RecallItem[] = [
  {
    id: '1',
    recallNo: 'RC20260210001',
    reason: '拉链质量问题 - 供应商同款批次已报告多起故障',
    createdAt: '2026-02-10 14:30:00',
    itemsCount: 1,
    status: '处理中',
  },
];

function getStatusBadge(status: BatchStatus | ItemStatus | AppointmentItem['status'] | RecallItem['status']) {
  const styles: Record<string, string> = {
    待质检: 'badge-warning',
    在库: 'badge-success',
    部分出库: 'badge-gold',
    已出库: 'badge-info',
    已召回: 'badge-danger',
    已预约: 'badge-info',
    租赁中: 'badge-gold',
    保养中: 'badge-warning',
    维修中: 'badge-danger',
    已售: 'badge-default',
    待确认: 'badge-warning',
    已确认: 'badge-success',
    已归还: 'badge-default',
    已取消: 'badge-danger',
    处理中: 'badge-warning',
    已完成: 'badge-success',
    已撤销: 'badge-default',
  };
  return <span className={styles[status] || 'badge-default'}>{status}</span>;
}

function getTimelineIcon(type: HistoryItem['type']) {
  const icons = {
    success: <CheckCircle2 className="w-3.5 h-3.5" />,
    warning: <AlertTriangle className="w-3.5 h-3.5" />,
    danger: <XCircle className="w-3.5 h-3.5" />,
    info: <Clock className="w-3.5 h-3.5" />,
  };
  const colors = {
    success: 'bg-green-100 text-green-600 border-green-200',
    warning: 'bg-amber-100 text-amber-600 border-amber-200',
    danger: 'bg-rose-100 text-rose-600 border-rose-200',
    info: 'bg-indigo-100 text-indigo-600 border-indigo-200',
  };
  return { Icon: icons[type], color: colors[type] };
}

const tabs: { key: TabKey; label: string; icon: typeof ListChecks }[] = [
  { key: 'items', label: '单品列表', icon: ListChecks },
  { key: 'history', label: '流向历史', icon: GitBranch },
  { key: 'appointments', label: '关联预约单', icon: CalendarDays },
  { key: 'recalls', label: '关联召回记录', icon: AlertTriangle },
];

export default function BatchDetail() {
  const { id } = useParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState<TabKey>('items');
  const [itemStatusFilter, setItemStatusFilter] = useState<'' | ItemStatus>('');
  const [itemSearch, setItemSearch] = useState('');
  const batch = mockBatch;

  const filteredItems = mockItems.filter((item) => {
    const matchStatus = itemStatusFilter === '' || item.status === itemStatusFilter;
    const matchSearch =
      item.rfid.toLowerCase().includes(itemSearch.toLowerCase()) ||
      item.size.toLowerCase().includes(itemSearch.toLowerCase());
    return matchStatus && matchSearch;
  });

  const isExpiringSoon = dayjs(batch.expiryDate).diff(dayjs(), 'month') <= 3;
  const isExpired = dayjs(batch.expiryDate).isBefore(dayjs());

  const itemStatusCounts = mockItems.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Link to="/batch" className="btn-ghost p-2 -ml-2">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="page-title flex items-center gap-3">
              <Package className="w-8 h-8 text-brand-primary" />
              批次详情
            </h1>
          </div>
          <p className="page-subtitle ml-11">
            批号 <span className="font-mono text-brand-primary">{batch.batchNo}</span> · 款式 {batch.style}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn-secondary flex items-center gap-2">
            <RefreshCcw className="w-4 h-4" />
            刷新
          </button>
          <button className="btn-primary flex items-center gap-2">
            <FileTextIcon className="w-4 h-4" />
            导出明细
          </button>
        </div>
      </div>

      <div className="card p-6 mb-6 animate-slide-up">
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="flex-1">
            <div className="flex items-start gap-4 mb-5">
              <div className="w-16 h-16 rounded-2xl bg-brand-gradient/10 flex items-center justify-center shrink-0">
                <Shirt className="w-8 h-8 text-brand-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 flex-wrap mb-2">
                  <h2 className="font-serif text-xl font-semibold text-brand-text">
                    {batch.style}
                  </h2>
                  {getStatusBadge(batch.status)}
                  <button
                    className="btn-ghost p-1.5 -m-1.5"
                    onClick={() => {
                      navigator.clipboard?.writeText(batch.batchNo);
                    }}
                    title="复制批号"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center gap-4 text-sm text-brand-text-muted flex-wrap">
                  <span className="flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" />
                    款号 <span className="font-mono text-brand-text">{batch.styleNo}</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5" />
                    <span className="font-mono text-brand-primary">{batch.batchNo}</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="rounded-xl p-4 bg-gradient-to-br from-rose-50 to-white border border-rose-100">
                <div className="text-xs text-brand-text-muted mb-1.5">总数量</div>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-brand-primary">{batch.quantity}</span>
                  <span className="text-xs text-brand-text-muted">件</span>
                </div>
              </div>
              <div className="rounded-xl p-4 bg-gradient-to-br from-green-50 to-white border border-green-100">
                <div className="text-xs text-brand-text-muted mb-1.5">合格数</div>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-green-600">{batch.passedCount}</span>
                  <span className="text-xs text-brand-text-muted">件</span>
                </div>
              </div>
              <div className="rounded-xl p-4 bg-gradient-to-br from-rose-50 to-white border border-rose-100">
                <div className="text-xs text-brand-text-muted mb-1.5">不合格数</div>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-rose-600">{batch.failedCount}</span>
                  <span className="text-xs text-brand-text-muted">件</span>
                </div>
              </div>
              <div className="rounded-xl p-4 bg-gradient-to-br from-gold-50 to-white border border-gold-100">
                <div className="text-xs text-brand-text-muted mb-1.5">在库可用</div>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-gold-600">{itemStatusCounts['在库'] || 0}</span>
                  <span className="text-xs text-brand-text-muted">件</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:w-80 lg:border-l lg:border-rose-100 lg:pl-6 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Building2 className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
              <div>
                <div className="text-xs text-brand-text-muted mb-0.5">供应商</div>
                <div className="text-brand-text font-medium">{batch.supplier}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Ruler className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
              <div>
                <div className="text-xs text-brand-text-muted mb-0.5">包含尺码</div>
                <div className="flex flex-wrap gap-1">
                  {batch.sizes.map((s) => (
                    <span key={s} className="badge-gold">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Calendar className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
              <div>
                <div className="text-xs text-brand-text-muted mb-0.5">入库日期</div>
                <div className="text-brand-text">{dayjs(batch.inboundDate).format('YYYY年MM月DD日')}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
              <div>
                <div className="text-xs text-brand-text-muted mb-0.5">效期</div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={
                      isExpired
                        ? 'text-rose-600 font-medium'
                        : isExpiringSoon
                          ? 'text-amber-600 font-medium'
                          : 'text-brand-text'
                    }
                  >
                    {dayjs(batch.expiryDate).format('YYYY年MM月DD日')}
                  </span>
                  {isExpired && <span className="badge-danger">已过期</span>}
                  {!isExpired && isExpiringSoon && <span className="badge-warning">临期</span>}
                </div>
              </div>
            </div>
            {batch.remark && (
              <div className="flex items-start gap-3">
                <FileTextIcon className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs text-brand-text-muted mb-0.5">备注</div>
                  <div className="text-brand-text">{batch.remark}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card animate-slide-up overflow-hidden">
        <div className="border-b border-rose-50 px-4 sm:px-6">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-thin -mb-px">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  className={`flex items-center gap-2 px-4 py-3.5 text-sm font-medium whitespace-nowrap border-b-2 transition-all ${
                    isActive
                      ? 'border-brand-primary text-brand-primary'
                      : 'border-transparent text-brand-text-muted hover:text-brand-text hover:border-rose-200'
                  }`}
                  onClick={() => setActiveTab(tab.key)}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                  {tab.key === 'items' && (
                    <span
                      className={`ml-0.5 text-xs px-1.5 py-0.5 rounded-full ${
                        isActive ? 'bg-brand-primary/10' : 'bg-gray-100'
                      }`}
                    >
                      {mockItems.length}
                    </span>
                  )}
                  {tab.key === 'appointments' && (
                    <span
                      className={`ml-0.5 text-xs px-1.5 py-0.5 rounded-full ${
                        isActive ? 'bg-brand-primary/10' : 'bg-gray-100'
                      }`}
                    >
                      {mockAppointments.length}
                    </span>
                  )}
                  {tab.key === 'recalls' && mockRecalls.length > 0 && (
                    <span
                      className={`ml-0.5 text-xs px-1.5 py-0.5 rounded-full ${
                        isActive ? 'bg-brand-primary/10' : 'bg-gray-100'
                      }`}
                    >
                      {mockRecalls.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 sm:p-6">
          {activeTab === 'items' && (
            <div className="animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5 pb-5 border-b border-rose-50">
                <div className="flex flex-wrap gap-2">
                  {Object.entries(itemStatusCounts).map(([status, count]) => (
                    <button
                      key={status}
                      className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-all ${
                        itemStatusFilter === status
                          ? 'bg-brand-gradient text-white shadow-card'
                          : 'bg-rose-50 text-brand-text-muted hover:bg-rose-100'
                      }`}
                      onClick={() =>
                        setItemStatusFilter(itemStatusFilter === status ? '' : (status as ItemStatus))
                      }
                    >
                      {status} {count}
                    </button>
                  ))}
                  {itemStatusFilter && (
                    <button
                      className="btn-ghost py-1.5 text-xs"
                      onClick={() => setItemStatusFilter('')}
                    >
                      清除筛选
                    </button>
                  )}
                </div>
                <div className="sm:ml-auto relative sm:w-64">
                  <Radio className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="搜索 RFID 或尺码"
                    className="input-field pl-10 py-2"
                    value={itemSearch}
                    onChange={(e) => setItemSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-rose-50">
                <table className="w-full">
                  <thead className="table-header">
                    <tr>
                      <th className="table-th">#</th>
                      <th className="table-th">RFID 标签</th>
                      <th className="table-th">尺码</th>
                      <th className="table-th">状态</th>
                      <th className="table-th text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItems.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="table-td text-center py-12">
                          <div className="flex flex-col items-center gap-2 text-brand-text-muted">
                            <Shirt className="w-10 h-10 opacity-30" />
                            <p>暂无匹配的单品</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredItems.map((item, idx) => (
                        <tr key={item.id} className="table-tr">
                          <td className="table-td text-brand-text-muted">{idx + 1}</td>
                          <td className="table-td">
                            <div className="flex items-center gap-2">
                              <Radio className="w-3.5 h-3.5 text-brand-accent" />
                              <span className="font-mono text-sm">{item.rfid}</span>
                              <button
                                className="p-1 -m-1 text-gray-400 hover:text-brand-primary transition-colors"
                                onClick={() => navigator.clipboard?.writeText(item.rfid)}
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                          <td className="table-td">
                            <span className="badge-gold">{item.size}</span>
                          </td>
                          <td className="table-td">{getStatusBadge(item.status)}</td>
                          <td className="table-td text-right">
                            <button className="btn-ghost py-1.5 px-3 text-xs inline-flex items-center gap-1">
                              查看详情
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="animate-fade-in">
              <div className="relative pl-6">
                <div className="absolute left-[7px] top-1.5 bottom-1.5 w-px bg-gradient-to-b from-rose-200 via-gold-200 to-transparent" />
                <div className="space-y-6">
                  {mockHistory.map((item) => {
                    const { Icon, color } = getTimelineIcon(item.type);
                    return (
                      <div key={item.id} className="relative">
                        <div className={`timeline-dot border-2 ${color}`}>
                          <div className="w-full h-full flex items-center justify-center">
                            {Icon}
                          </div>
                        </div>
                        <div className="card p-4 ml-4 hover:shadow-card-hover transition-shadow">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-brand-text">{item.action}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-brand-text-muted">
                              <Clock className="w-3 h-3" />
                              {dayjs(item.time).format('YYYY-MM-DD HH:mm:ss')}
                            </div>
                          </div>
                          <p className="text-sm text-brand-text-muted mb-2">{item.description}</p>
                          <div className="flex items-center gap-1.5 text-xs text-brand-text-muted">
                            <User className="w-3 h-3" />
                            操作人：{item.operator}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'appointments' && (
            <div className="animate-fade-in">
              {mockAppointments.length === 0 ? (
                <div className="text-center py-16 text-brand-text-muted">
                  <CalendarDays className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p>暂无关联预约单</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {mockAppointments.map((apt) => (
                    <div
                      key={apt.id}
                      className="card-hover p-5 flex flex-col gap-3 cursor-pointer"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <Link2 className="w-4 h-4 text-brand-accent" />
                          <span className="font-mono font-medium text-brand-primary text-sm">
                            {apt.appointmentNo}
                          </span>
                        </div>
                        {getStatusBadge(apt.status)}
                      </div>
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2">
                          <User className="w-3.5 h-3.5 text-brand-text-muted shrink-0" />
                          <span className="text-brand-text-muted">客户：</span>
                          <span className="text-brand-text font-medium">{apt.customerName}</span>
                          <span className="text-brand-text-muted ml-auto">{apt.phone}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CalendarDays className="w-3.5 h-3.5 text-brand-text-muted shrink-0" />
                          <span className="text-brand-text-muted">婚期：</span>
                          <span className="text-brand-text">
                            {dayjs(apt.eventDate).format('YYYY-MM-DD')}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Shirt className="w-3.5 h-3.5 text-brand-text-muted shrink-0" />
                          <span className="text-brand-text-muted">关联单品：</span>
                          <span className="text-brand-primary font-medium">{apt.itemsCount} 件</span>
                        </div>
                      </div>
                      <div className="pt-3 mt-auto border-t border-rose-50 flex justify-end">
                        <button className="btn-ghost py-1.5 px-3 text-xs inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          查看预约
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'recalls' && (
            <div className="animate-fade-in">
              {mockRecalls.length === 0 ? (
                <div className="text-center py-16 text-brand-text-muted">
                  <AlertTriangle className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p>暂无关联召回记录</p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-rose-50">
                  <table className="w-full">
                    <thead className="table-header">
                      <tr>
                        <th className="table-th">召回单号</th>
                        <th className="table-th">召回原因</th>
                        <th className="table-th">关联单品</th>
                        <th className="table-th">创建时间</th>
                        <th className="table-th">状态</th>
                        <th className="table-th text-right">操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mockRecalls.map((recall) => (
                        <tr key={recall.id} className="table-tr">
                          <td className="table-td">
                            <div className="flex items-center gap-2">
                              <RefreshCcw className="w-3.5 h-3.5 text-rose-500" />
                              <span className="font-mono text-sm font-medium text-brand-primary">
                                {recall.recallNo}
                              </span>
                            </div>
                          </td>
                          <td className="table-td max-w-xs truncate" title={recall.reason}>
                            {recall.reason}
                          </td>
                          <td className="table-td">
                            <span className="badge-danger">{recall.itemsCount} 件</span>
                          </td>
                          <td className="table-td text-brand-text-muted">
                            {dayjs(recall.createdAt).format('YYYY-MM-DD HH:mm')}
                          </td>
                          <td className="table-td">{getStatusBadge(recall.status)}</td>
                          <td className="table-td text-right">
                            <button className="btn-ghost py-1.5 px-3 text-xs inline-flex items-center gap-1">
                              查看详情
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
