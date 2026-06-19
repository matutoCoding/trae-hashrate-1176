import { useState, useEffect, useMemo } from 'react';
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
  ChevronDown,
  ChevronUp,
  PackagePlus,
  CalendarCheck,
  CalendarX,
  AlertOctagon,
  Undo2,
  CheckCheck,
  ExternalLink,
} from 'lucide-react';
import dayjs from 'dayjs';
import { Link, useNavigate, useParams } from 'react-router-dom';
import useStore from '@/store/useStore';
import { cn } from '@/lib/utils';
import EmptyState from '@/components/ui/EmptyState';
import type { DressBatch, BatchItem, Appointment, Recall, OccupancyBlock } from '../../shared/types';

type BatchStatus = '待质检' | '在库' | '部分出库' | '已出库' | '已召回';
type ItemStatus = '在库' | '已预约' | '租赁中' | '保养中' | '维修中' | '已售' | '已召回';
type TabKey = 'items' | 'history' | 'appointments' | 'recalls';

function mapBatchStatus(status: DressBatch['status']): BatchStatus {
  switch (status) {
    case 'in_stock':
      return '在库';
    case 'partial_rented':
      return '部分出库';
    case 'rented_out':
      return '已出库';
    case 'recalled':
      return '已召回';
    case 'disposed':
      return '已召回';
    default:
      return '在库';
  }
}

function mapItemStatus(status: BatchItem['status']): ItemStatus {
  switch (status) {
    case 'available':
      return '在库';
    case 'reserved':
      return '已预约';
    case 'rented':
      return '租赁中';
    case 'repairing':
      return '维修中';
    case 'recalled':
      return '已召回';
    default:
      return '在库';
  }
}

function mapAppointmentStatus(status: Appointment['status']) {
  switch (status) {
    case 'pending':
      return '待确认';
    case 'confirmed':
      return '已确认';
    case 'completed':
      return '已归还';
    case 'cancelled':
      return '已取消';
    default:
      return '待确认';
  }
}

function mapRecallStatus(status: Recall['status']) {
  switch (status) {
    case 'pending':
      return '处理中';
    case 'in_progress':
      return '处理中';
    case 'completed':
      return '已完成';
    case 'cancelled':
      return '已撤销';
    default:
      return '处理中';
  }
}

interface HistoryItem {
  id: string;
  time: string;
  action: string;
  operator: string;
  description: string;
  type: 'info' | 'success' | 'warning' | 'danger';
}

interface AppointmentItemView {
  id: string;
  appointmentNo: string;
  customerName: string;
  phone: string;
  eventDate: string;
  itemsCount: number;
  status: '待确认' | '已确认' | '租赁中' | '已归还' | '已取消';
}

interface RecallItemView {
  id: string;
  recallNo: string;
  reason: string;
  createdAt: string;
  itemsCount: number;
  status: '处理中' | '已完成' | '已撤销';
}

type ItemTimelineNodeType =
  | 'inbound'
  | 'reserve'
  | 'rent'
  | 'cancel'
  | 'recall'
  | 'return'
  | 'repair';

interface ItemTimelineNode {
  id: string;
  type: ItemTimelineNodeType;
  time: string;
  title: string;
  description: string;
  appointmentId?: string;
  appointmentNo?: string;
  occupancyId?: string;
}

const ITEM_TIMELINE_META: Record<ItemTimelineNodeType, {
  label: string;
  icon: typeof PackagePlus;
  color: string;
  bg: string;
}> = {
  inbound: { label: '入库', icon: PackagePlus, color: 'text-green-600 bg-green-100 border-green-200', bg: 'bg-green-500' },
  reserve: { label: '预约', icon: CalendarCheck, color: 'text-blue-600 bg-blue-100 border-blue-200', bg: 'bg-blue-500' },
  rent: { label: '出租', icon: Shirt, color: 'text-gold-600 bg-gold-100 border-gold-200', bg: 'bg-gold-500' },
  cancel: { label: '取消', icon: CalendarX, color: 'text-rose-600 bg-rose-100 border-rose-200', bg: 'bg-rose-500' },
  recall: { label: '召回', icon: AlertOctagon, color: 'text-amber-600 bg-amber-100 border-amber-200', bg: 'bg-amber-500' },
  return: { label: '归还', icon: CheckCheck, color: 'text-emerald-600 bg-emerald-100 border-emerald-200', bg: 'bg-emerald-500' },
  repair: { label: '维修', icon: Undo2, color: 'text-purple-600 bg-purple-100 border-purple-200', bg: 'bg-purple-500' },
};

function getStatusBadge(status: BatchStatus | ItemStatus | AppointmentItemView['status'] | RecallItemView['status']) {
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
  const navigate = useNavigate();
  const {
    batches,
    loadBatches,
    loadBatchById,
    appointments,
    loadAppointments,
    recalls,
    loadRecalls,
    occupancies,
    loadOccupancies,
    loading,
  } = useStore();

  const [batch, setBatch] = useState<DressBatch | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('items');
  const [itemStatusFilter, setItemStatusFilter] = useState<'' | ItemStatus>('');
  const [itemSearch, setItemSearch] = useState('');
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      if (!id) {
        setNotFound(true);
        return;
      }
      if (batches.length === 0) {
        await loadBatches();
      }
      if (appointments.length === 0) {
        loadAppointments();
      }
      if (recalls.length === 0) {
        loadRecalls();
      }
      if (occupancies.length === 0) {
        loadOccupancies();
      }
      const found = batches.find((b) => b.id === id);
      if (found) {
        setBatch(found);
        setNotFound(false);
      } else {
        const loaded = await loadBatchById(id);
        if (loaded) {
          setBatch(loaded);
          setNotFound(false);
        } else {
          setNotFound(true);
        }
      }
    };
    loadData();
  }, [id, batches, loadBatches, loadBatchById, appointments, loadAppointments, recalls, loadRecalls, occupancies, loadOccupancies]);

  const items = useMemo(() => batch?.items ?? [], [batch]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const itemStatus = mapItemStatus(item.status);
      const matchStatus = itemStatusFilter === '' || itemStatus === itemStatusFilter;
      const matchSearch =
        item.rfid.toLowerCase().includes(itemSearch.toLowerCase()) ||
        item.size.toLowerCase().includes(itemSearch.toLowerCase());
      return matchStatus && matchSearch;
    });
  }, [items, itemStatusFilter, itemSearch]);

  const itemStatusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    items.forEach((item) => {
      const status = mapItemStatus(item.status);
      counts[status] = (counts[status] || 0) + 1;
    });
    return counts;
  }, [items]);

  const historyItems = useMemo((): HistoryItem[] => {
    if (!batch) return [];
    const history: HistoryItem[] = [];

    history.push({
      id: `inbound-${batch.id}`,
      time: batch.receivedDate,
      action: '批次入库',
      operator: '系统自动记录',
      description: `批次 ${batch.batchNo} 创建，数量 ${batch.quantity} 件，质量合格 ${batch.qualityPassed} 件，不合格 ${batch.qualityFailed} 件`,
      type: 'info',
    });

    if (batch.remark) {
      history.push({
        id: `remark-${batch.id}`,
        time: batch.receivedDate,
        action: '入库备注',
        operator: '系统自动记录',
        description: batch.remark,
        type: 'info',
      });
    }

    appointments.forEach((apt) => {
      const itemIds = items.map((i) => i.id);
      const matchedItems = apt.dressItems.filter((d) => itemIds.includes(d.itemId));
      if (matchedItems.length === 0) return;

      const rfids = matchedItems.map((m) => m.rfid).join(', ');

      history.push({
        id: `apt-${apt.id}-${apt.status}`,
        time: apt.startTime,
        action: apt.status === 'completed' ? '归还入库' : apt.status === 'confirmed' ? '发起租赁' : apt.status === 'pending' ? '创建预约' : '取消预约',
        operator: `${apt.customer.brideName || apt.customer.groomName}`,
        description: `${rfids} ${apt.status === 'cancelled' ? '预约已取消' : `关联预约单 ${apt.orderNo}，客户：${apt.customer.brideName || apt.customer.groomName}`}`,
        type: apt.status === 'completed' ? 'info' : apt.status === 'confirmed' ? 'success' : apt.status === 'cancelled' ? 'danger' : 'info',
      });
    });

    recalls.forEach((recall) => {
      if (recall.batchNo !== batch.batchNo) return;
      history.push({
        id: `recall-${recall.id}`,
        time: recall.createdAt,
        action: '召回操作',
        operator: '系统自动记录',
        description: `批次 ${recall.batchNo} 召回：${recall.reason}`,
        type: 'warning',
      });
    });

    history.sort((a, b) => dayjs(b.time).valueOf() - dayjs(a.time).valueOf());
    return history;
  }, [batch, appointments, recalls, items]);

  const relatedAppointments = useMemo((): AppointmentItemView[] => {
    if (!batch) return [];
    const itemIds = items.map((i) => i.id);
    const result = new Map<string, AppointmentItemView>();

    appointments.forEach((apt) => {
      const matchedItems = apt.dressItems.filter((d) => itemIds.includes(d.itemId));
      if (matchedItems.length === 0) return;
      const phone = apt.customer.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
      const eventDate = apt.customer.weddingDate;
      result.set(apt.id, {
        id: apt.id,
        appointmentNo: apt.orderNo,
        customerName: apt.customer.brideName || apt.customer.groomName,
        phone,
        eventDate,
        itemsCount: matchedItems.length,
        status: mapAppointmentStatus(apt.status),
      });
    });

    return Array.from(result.values());
  }, [batch, items, appointments]);

  const relatedRecalls = useMemo((): RecallItemView[] => {
    if (!batch) return [];
    return recalls
      .filter((r) => r.batchNo === batch.batchNo)
      .map((r) => ({
        id: r.id,
        recallNo: r.id,
        reason: r.reason,
        createdAt: r.createdAt,
        itemsCount: r.affectedOrders.reduce((sum, o) => sum + o.items.length, 0),
        status: mapRecallStatus(r.status),
      }));
  }, [batch, recalls]);

  const getItemTimeline = useMemo(() => {
    return (itemId: string): ItemTimelineNode[] => {
      if (!batch) return [];
      const nodes: ItemTimelineNode[] = [];
      const item = items.find((i) => i.id === itemId);
      if (!item) return [];

      nodes.push({
        id: `inbound-${itemId}`,
        type: 'inbound',
        time: batch.receivedDate,
        title: '入库验收',
        description: `批次 ${batch.batchNo}（${batch.style} ${item.size}）入库，RFID: ${item.rfid}`,
      });

      const itemAppointments = appointments.filter((apt) =>
        apt.dressItems.some((d) => d.itemId === itemId)
      );
      const itemOccupancies = occupancies.filter((o) => o.itemId === itemId);

      itemAppointments.forEach((apt) => {
        const di = apt.dressItems.find((d) => d.itemId === itemId);
        if (apt.status === 'cancelled') {
          nodes.push({
            id: `reserve-${apt.id}-${itemId}`,
            type: 'reserve',
            time: apt.createdAt ?? apt.startTime,
            title: '创建预约',
            description: `新人 ${apt.customer.brideName} & ${apt.customer.groomName} 预约，取 ${dayjs(apt.startTime).format('YYYY-MM-DD HH:mm')}，还 ${dayjs(apt.endTime).format('YYYY-MM-DD HH:mm')}`,
            appointmentId: apt.id,
            appointmentNo: apt.orderNo,
          });
          nodes.push({
            id: `cancel-${apt.id}-${itemId}`,
            type: 'cancel',
            time: apt.cancelledAt ?? apt.endTime,
            title: '预约取消',
            description: `预约 ${apt.orderNo} 已取消，该单品档期释放`,
            appointmentId: apt.id,
            appointmentNo: apt.orderNo,
          });
        } else if (apt.status === 'completed') {
          nodes.push({
            id: `reserve-${apt.id}-${itemId}`,
            type: 'reserve',
            time: apt.createdAt ?? apt.startTime,
            title: '创建预约',
            description: `新人 ${apt.customer.brideName} & ${apt.customer.groomName} 预约成功`,
            appointmentId: apt.id,
            appointmentNo: apt.orderNo,
          });
          nodes.push({
            id: `rent-${apt.id}-${itemId}`,
            type: 'rent',
            time: apt.startTime,
            title: '礼服出租',
            description: `交付新人 ${apt.customer.brideName} & ${apt.customer.groomName}，预约号 ${apt.orderNo}`,
            appointmentId: apt.id,
            appointmentNo: apt.orderNo,
          });
          nodes.push({
            id: `return-${apt.id}-${itemId}`,
            type: 'return',
            time: apt.endTime,
            title: '归还入库',
            description: `从预约 ${apt.orderNo} 归还，已完成质检并重新入库`,
            appointmentId: apt.id,
            appointmentNo: apt.orderNo,
          });
        } else {
          nodes.push({
            id: `reserve-${apt.id}-${itemId}`,
            type: 'reserve',
            time: apt.createdAt ?? apt.startTime,
            title: apt.status === 'confirmed' ? '已确认预约' : '创建预约',
            description: `新人 ${apt.customer.brideName} & ${apt.customer.groomName}，取 ${dayjs(apt.startTime).format('YYYY-MM-DD HH:mm')}，还 ${dayjs(apt.endTime).format('YYYY-MM-DD HH:mm')}`,
            appointmentId: apt.id,
            appointmentNo: apt.orderNo,
          });
          if (dayjs().isSameOrAfter(apt.startTime) && apt.status === 'confirmed') {
            nodes.push({
              id: `rent-${apt.id}-${itemId}`,
              type: 'rent',
              time: apt.startTime,
              title: '礼服出租中',
              description: `当前正在 ${apt.customer.brideName} & ${apt.customer.groomName} 处使用中`,
              appointmentId: apt.id,
              appointmentNo: apt.orderNo,
            });
          }
        }
      });

      itemOccupancies.forEach((occ) => {
        if (occ.status !== 'active' && occ.status !== 'merged') return;
        if (nodes.some((n) => n.occupancyId === occ.id)) return;
      });

      recalls.forEach((recall) => {
        if (recall.batchNo !== batch.batchNo) return;
        const hit = recall.affectedOrders.some((o) =>
          o.items.some((i) => i.itemId === itemId)
        );
        if (!hit) return;
        nodes.push({
          id: `recall-${recall.id}-${itemId}`,
          type: 'recall',
          time: recall.createdAt,
          title: '批次召回',
          description: `召回原因：${recall.reason}，当前状态：${mapRecallStatus(recall.status)}`,
        });
      });

      nodes.sort((a, b) => dayjs(a.time).valueOf() - dayjs(b.time).valueOf());
      return nodes;
    };
  }, [batch, items, appointments, occupancies, recalls]);

  if (notFound) {
    return (
      <div className="page-container">
        <div className="page-header">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Link to="/batches" className="btn-ghost p-2 -ml-2">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <h1 className="page-title flex items-center gap-3">
                <Package className="w-8 h-8 text-brand-primary" />
                批次详情
              </h1>
            </div>
          </div>
        </div>
        <EmptyState
          type="data"
          title="批次不存在"
          description="找不到该批次记录，可能已被删除或编号有误"
          action={{
            label: '返回批次列表',
            onClick: () => (window.location.href = '/batches'),
            icon: Package,
          }}
        />
      </div>
    );
  }

  if (!batch || loading.batches) {
    return (
      <div className="page-container">
        <div className="page-header">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Link to="/batches" className="btn-ghost p-2 -ml-2">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <h1 className="page-title flex items-center gap-3">
                <Package className="w-8 h-8 text-brand-primary" />
                批次详情
              </h1>
            </div>
            <div className="h-5 w-80 bg-rose-50 rounded animate-pulse ml-11 mt-2" />
          </div>
        </div>
        <div className="card p-6 mb-6 animate-slide-up">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="space-y-2">
                <div className="h-4 w-24 bg-rose-50 rounded animate-pulse" />
                <div className="h-6 w-full bg-rose-50 rounded animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const batchStatus = mapBatchStatus(batch.status);
  const isExpiringSoon = dayjs(batch.expiryDate).diff(dayjs(), 'month') <= 3;
  const isExpired = dayjs(batch.expiryDate).isBefore(dayjs());
  const availableCount = itemStatusCounts['在库'] || 0;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Link to="/batches" className="btn-ghost p-2 -ml-2">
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
                  {getStatusBadge(batchStatus)}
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
                    款号 <span className="font-mono text-brand-text">{batch.styleCode}</span>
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
                  <span className="text-2xl font-bold text-green-600">{batch.qualityPassed}</span>
                  <span className="text-xs text-brand-text-muted">件</span>
                </div>
              </div>
              <div className="rounded-xl p-4 bg-gradient-to-br from-rose-50 to-white border border-rose-100">
                <div className="text-xs text-brand-text-muted mb-1.5">不合格数</div>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-rose-600">{batch.qualityFailed}</span>
                  <span className="text-xs text-brand-text-muted">件</span>
                </div>
              </div>
              <div className="rounded-xl p-4 bg-gradient-to-br from-gold-50 to-white border border-gold-100">
                <div className="text-xs text-brand-text-muted mb-1.5">在库可用</div>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-gold-600">{availableCount}</span>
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
                <div className="text-brand-text">{dayjs(batch.receivedDate).format('YYYY年MM月DD日')}</div>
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
                      {items.length}
                    </span>
                  )}
                  {tab.key === 'appointments' && (
                    <span
                      className={`ml-0.5 text-xs px-1.5 py-0.5 rounded-full ${
                        isActive ? 'bg-brand-primary/10' : 'bg-gray-100'
                      }`}
                    >
                      {relatedAppointments.length}
                    </span>
                  )}
                  {tab.key === 'recalls' && relatedRecalls.length > 0 && (
                    <span
                      className={`ml-0.5 text-xs px-1.5 py-0.5 rounded-full ${
                        isActive ? 'bg-brand-primary/10' : 'bg-gray-100'
                      }`}
                    >
                      {relatedRecalls.length}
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
                      <th className="table-th w-10"></th>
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
                        <td colSpan={6} className="table-td text-center py-12">
                          <div className="flex flex-col items-center gap-2 text-brand-text-muted">
                            <Shirt className="w-10 h-10 opacity-30" />
                            <p>暂无匹配的单品</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredItems.map((item, idx) => {
                        const isExpanded = expandedItemId === item.id;
                        const timeline = getItemTimeline(item.id);
                        return (
                          <>
                            <tr key={item.id} className={cn('table-tr', isExpanded && 'bg-rose-50/50')}>
                              <td className="table-td w-10">
                                <button
                                  className="p-1 rounded-lg hover:bg-rose-100 text-brand-text-muted hover:text-brand-primary transition-colors"
                                  onClick={() => setExpandedItemId(isExpanded ? null : item.id)}
                                >
                                  {isExpanded
                                    ? <ChevronUp className="w-4 h-4" />
                                    : <ChevronDown className="w-4 h-4" />}
                                </button>
                              </td>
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
                              <td className="table-td">{getStatusBadge(mapItemStatus(item.status))}</td>
                              <td className="table-td text-right">
                                <button
                                  className="btn-ghost py-1.5 px-3 text-xs inline-flex items-center gap-1"
                                  onClick={() => setExpandedItemId(isExpanded ? null : item.id)}
                                >
                                  {isExpanded ? '收起流向' : '查看流向'}
                                  {isExpanded
                                    ? <ChevronUp className="w-3 h-3" />
                                    : <ChevronRight className="w-3 h-3" />}
                                </button>
                              </td>
                            </tr>
                            {isExpanded && (
                              <tr key={`${item.id}-expanded`} className="table-tr bg-rose-50/30">
                                <td colSpan={6} className="table-td py-4 pl-10 pr-6">
                                  <div className="relative pl-6">
                                    <div className="absolute left-[7px] top-1.5 bottom-1.5 w-px bg-gradient-to-b from-rose-200 via-gold-200 to-transparent" />
                                    {timeline.length === 0 ? (
                                      <div className="text-sm text-brand-text-muted py-2">暂无流向记录</div>
                                    ) : (
                                      <div className="space-y-4">
                                        {timeline.map((node) => {
                                          const meta = ITEM_TIMELINE_META[node.type];
                                          const Icon = meta.icon;
                                          return (
                                            <div key={node.id} className="relative">
                                              <div className={`timeline-dot border-2 ${meta.color}`}>
                                                <div className="w-full h-full flex items-center justify-center">
                                                  <Icon className="w-3.5 h-3.5" />
                                                </div>
                                              </div>
                                              <div className="card p-4 ml-4 hover:shadow-card-hover transition-shadow">
                                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2 flex-wrap">
                                                  <div className="flex items-center gap-2 flex-wrap">
                                                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${meta.color}`}>
                                                      <Icon className="w-3 h-3" />
                                                      {meta.label}
                                                    </span>
                                                    <span className="font-medium text-brand-text">{node.title}</span>
                                                    {node.appointmentNo && (
                                                      <span className="inline-flex items-center gap-1 text-[11px] text-brand-text-muted font-mono">
                                                        <FileTextIcon className="w-3 h-3" />
                                                        {node.appointmentNo}
                                                      </span>
                                                    )}
                                                  </div>
                                                  <div className="flex items-center gap-1.5 text-xs text-brand-text-muted">
                                                    <Clock className="w-3 h-3" />
                                                    {dayjs(node.time).format('YYYY-MM-DD HH:mm:ss')}
                                                  </div>
                                                </div>
                                                <p className="text-sm text-brand-text-muted mb-3">{node.description}</p>
                                                {node.appointmentId && (
                                                  <div className="flex items-center gap-2 flex-wrap">
                                                    <button
                                                      onClick={() => navigate(`/schedule/appointments?highlight=${node.appointmentId}`)}
                                                      className="btn-secondary py-1 px-3 text-[11px] inline-flex items-center gap-1"
                                                    >
                                                      <FileTextIcon className="w-3 h-3" />
                                                      跳转到预约单
                                                      <ExternalLink className="w-2.5 h-2.5" />
                                                    </button>
                                                    <button
                                                      onClick={() => navigate(`/occupancy?customer=${encodeURIComponent(
                                                        appointments.find((a) => a.id === node.appointmentId)?.customerId ?? ''
                                                      )}`)}
                                                      className="btn-ghost py-1 px-3 text-[11px] inline-flex items-center gap-1"
                                                    >
                                                      <CalendarDays className="w-3 h-3" />
                                                      查看占用段
                                                    </button>
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="animate-fade-in">
              {historyItems.length === 0 ? (
                <EmptyState
                  type="data"
                  title="暂无流向历史"
                  description="该批次目前还没有任何操作记录"
                />
              ) : (
                <div className="relative pl-6">
                  <div className="absolute left-[7px] top-1.5 bottom-1.5 w-px bg-gradient-to-b from-rose-200 via-gold-200 to-transparent" />
                  <div className="space-y-6">
                    {historyItems.map((item) => {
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
              )}
            </div>
          )}

          {activeTab === 'appointments' && (
            <div className="animate-fade-in">
              {relatedAppointments.length === 0 ? (
                <EmptyState
                  type="data"
                  title="暂无关联预约单"
                  description="该批次的单品目前还没有关联任何预约"
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {relatedAppointments.map((apt) => (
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
              {relatedRecalls.length === 0 ? (
                <EmptyState
                  type="data"
                  title="暂无关联召回记录"
                  description="该批次目前还没有任何召回记录"
                />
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
                      {relatedRecalls.map((recall) => (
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
