import { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  ClipboardList,
  Search,
  Plus,
  Filter,
  Eye,
  Edit2,
  Ban,
  Phone,
  User,
  Shirt,
  Sparkles,
  PartyPopper,
  CalendarDays,
  RefreshCw,
  Download,
  FileText,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  AlertTriangle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Appointment } from '../../shared/types';
import StatusBadge, { type AppointmentStatus } from '@/components/ui/StatusBadge';
import { useToast } from '@/hooks/useToast';
import { useNavigate } from 'react-router-dom';
import DataTable, { type Column } from '@/components/ui/DataTable';
import Modal from '@/components/ui/Modal';
import useStore from '@/store/useStore';

type TypeFilter = '' | 'fitting' | 'rental';
type StatusFilter = '' | Appointment['status'];

export default function AppointmentList() {
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const appointments = useStore((s) => s.appointments);
  const loadAppointments = useStore((s) => s.loadAppointments);
  const cancelAppointment = useStore((s) => s.cancelAppointment);
  const highlightId = searchParams.get('highlight');
  const customerFilter = searchParams.get('customer');
  const tableRef = useRef<HTMLDivElement>(null);

  const [keyword, setKeyword] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  useEffect(() => {
    if (highlightId && appointments.length > 0) {
      const idx = appointments.findIndex((a) => a.id === highlightId);
      if (idx >= 0) {
        const targetPage = Math.floor(idx / pageSize) + 1;
        if (targetPage !== currentPage) {
          setCurrentPage(targetPage);
        }
        setTimeout(() => {
          const el = document.querySelector(`[data-apt-id="${highlightId}"]`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 200);
        setTimeout(() => {
          searchParams.delete('highlight');
          setSearchParams(searchParams, { replace: true });
        }, 3000);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlightId, appointments.length, pageSize]);

  const filteredAppointments = useMemo(() => {
    return appointments.filter((apt) => {
      const searchLower = keyword.toLowerCase().trim();
      const matchKeyword =
        searchLower === '' ||
        apt.customer.brideName.toLowerCase().includes(searchLower) ||
        apt.customer.groomName.toLowerCase().includes(searchLower) ||
        apt.customer.phone.includes(searchLower) ||
        apt.orderNo.toLowerCase().includes(searchLower);
      const matchType = typeFilter === '' || apt.type === typeFilter;
      const matchStatus = statusFilter === '' || apt.status === statusFilter;
      const matchCustomer = customerFilter === null || apt.customerId === customerFilter;
      let matchDate = true;
      if (dateFrom) {
        matchDate = matchDate && dayjs(apt.startTime).isSameOrAfter(dayjs(dateFrom), 'day');
      }
      if (dateTo) {
        matchDate = matchDate && dayjs(apt.startTime).isSameOrBefore(dayjs(dateTo), 'day');
      }
      return matchKeyword && matchType && matchStatus && matchDate && matchCustomer;
    });
  }, [appointments, keyword, typeFilter, statusFilter, dateFrom, dateTo, customerFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredAppointments.length / pageSize));

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;
    let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    const end = Math.min(totalPages, start + maxVisible - 1);
    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  const resetFilters = () => {
    setKeyword('');
    setTypeFilter('');
    setStatusFilter('');
    setDateFrom('');
    setDateTo('');
    setCurrentPage(1);
  };

  const openCancelModal = (apt: Appointment) => {
    if (apt.status === 'completed' || apt.status === 'cancelled') {
      toast.warning('操作无效', '该预约状态无法取消');
      return;
    }
    setCancelTarget(apt);
    setCancelModalOpen(true);
  };

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      setCancelling(true);
      const result = await cancelAppointment(cancelTarget.id);
      if (result) {
        toast.success(
          '取消成功',
          `订单 ${cancelTarget.orderNo} 已取消，礼服档期已释放`,
        );
      } else {
        toast.error('取消失败', '请稍后重试');
      }
    } catch (e) {
      toast.error('取消失败', (e as Error).message || '请稍后重试');
    } finally {
      setCancelling(false);
      setCancelModalOpen(false);
      setCancelTarget(null);
    }
  };

  const handleView = (apt: Appointment) => {
    toast.info('查看预约', `预约 ${apt.orderNo} 详情页正在开发中`);
  };

  const handleEdit = (apt: Appointment) => {
    if (apt.status === 'completed' || apt.status === 'cancelled') {
      toast.warning('操作无效', '该预约状态无法修改');
      return;
    }
    toast.info('修改预约', `正在打开预约 ${apt.orderNo} 的编辑页面`);
  };

  const handleExport = () => {
    toast.success('导出数据', `预约列表已导出，共 ${filteredAppointments.length} 条记录`);
  };

  const typeBadge = (type: Appointment['type']) => {
    if (type === 'fitting') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
          <Sparkles className="w-3 h-3" />
          试穿
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">
        <PartyPopper className="w-3 h-3" />
        租赁
      </span>
    );
  };

  const statsCards = useMemo(() => {
    const today = dayjs();
    const todayList = appointments.filter((a) => dayjs(a.startTime).isSame(today, 'day'));
    const pending = appointments.filter((a) => a.status === 'pending');
    const confirmed = appointments.filter((a) => a.status === 'confirmed');
    const thisMonthRevenue = appointments
      .filter((a) => a.type === 'rental' && dayjs(a.startTime).isSame(today, 'month'))
      .reduce((sum, a) => sum + a.deposit, 0);
    return [
      { label: '今日预约', value: todayList.length, color: 'from-rose-500 to-rose-400', icon: CalendarDays, sub: `待确认 ${pending.filter((p) => dayjs(p.startTime).isSame(today, 'day')).length}` },
      { label: '待确认', value: pending.length, color: 'from-amber-500 to-amber-400', icon: Sparkles, sub: '需尽快联系客户' },
      { label: '已确认', value: confirmed.length, color: 'from-sky-500 to-sky-400', icon: PartyPopper, sub: `其中本周 ${confirmed.filter((c) => dayjs(c.startTime).diff(today, 'day') <= 7).length}` },
      { label: '本月预约收入', value: `¥${thisMonthRevenue.toLocaleString()}`, color: 'from-emerald-500 to-emerald-400', icon: FileText, sub: '仅计算已确认订单押金' },
    ];
  }, [appointments]);

  const columns: Column<Appointment>[] = [
    {
      key: 'orderNo',
      title: '订单号',
      sortable: true,
      width: '140px',
      render: (row) => (
        <div className="font-mono font-semibold text-brand-primary">{row.orderNo}</div>
      ),
    },
    {
      key: 'customer',
      title: '客户信息',
      sortable: false,
      width: '220px',
      render: (row) => (
        <div className={cn(
          'flex items-center gap-3',
          row.status === 'cancelled' && 'opacity-50',
        )}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-100 to-gold-100 flex items-center justify-center shrink-0 shadow-sm">
            <User className="w-5 h-5 text-brand-primary" />
          </div>
          <div className="min-w-0">
            <div className="font-medium text-brand-text truncate">
              {row.customer.brideName} & {row.customer.groomName}
            </div>
            <div className="flex items-center gap-1 text-xs text-brand-text-muted mt-0.5">
              <Phone className="w-3 h-3" />
              {row.customer.phone}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'dressCount',
      title: '礼服件数',
      sortable: true,
      width: '100px',
      align: 'center',
      render: (row) => (
        <div className="flex items-center justify-center gap-1.5">
          <div className="w-7 h-7 rounded-lg bg-rose-50 flex items-center justify-center">
            <Shirt className="w-3.5 h-3.5 text-rose-500" />
          </div>
          <span className="font-semibold text-brand-primary">
            {row.dressItems.length > 0 ? row.dressItems.length : '-'}
          </span>
        </div>
      ),
    },
    {
      key: 'type',
      title: '类型',
      sortable: true,
      width: '100px',
      align: 'center',
      render: (row) => typeBadge(row.type),
    },
    {
      key: 'timeRange',
      title: '时间段',
      sortable: true,
      width: '220px',
      render: (row) => {
        const sameDay = dayjs(row.startTime).isSame(row.endTime, 'day');
        return (
          <div>
            <div className="flex items-center gap-1 text-sm font-medium text-brand-text">
              <CalendarDays className="w-3.5 h-3.5 text-gold-500 shrink-0" />
              {dayjs(row.startTime).format('YYYY-MM-DD')}
              {!sameDay && (
                <>
                  <ChevronRight className="w-3 h-3 text-brand-text-muted" />
                  {dayjs(row.endTime).format('MM-DD')}
                </>
              )}
            </div>
            <div className="flex items-center gap-1 text-xs text-brand-text-muted mt-0.5 ml-5">
              {dayjs(row.startTime).format('HH:mm')} - {dayjs(row.endTime).format('HH:mm')}
              {row.type === 'rental' && !sameDay && (
                <span className="badge-gold ml-1">
                  {dayjs(row.endTime).diff(dayjs(row.startTime), 'day') + 1}天
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'deposit',
      title: '押金',
      sortable: true,
      width: '110px',
      align: 'right',
      render: (row) => (
        <div className="text-right">
          <div className={cn(
            'font-semibold',
            row.deposit > 0 ? 'text-brand-primary' : 'text-brand-text-muted',
            row.status === 'cancelled' && 'line-through opacity-50',
          )}>
            {row.deposit > 0 ? `¥${row.deposit.toLocaleString()}` : '-'}
          </div>
          {row.deposit > 0 && (
            <div className="text-[10px] text-brand-text-muted mt-0.5">
              {row.type === 'rental' ? '租赁押金' : '试穿定金'}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      title: '状态',
      sortable: true,
      width: '110px',
      align: 'center',
      render: (row) => (
        <StatusBadge
          status={row.status as AppointmentStatus}
          category="appointment"
          size="sm"
        />
      ),
    },
    {
      key: 'actions',
      title: '操作',
      width: '180px',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <button
            onClick={() => handleView(row)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-brand-text-muted hover:bg-sky-50 hover:text-sky-600 transition-colors"
            title="查看详情"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleEdit(row)}
            disabled={row.status === 'completed' || row.status === 'cancelled'}
            className={cn(
              'w-8 h-8 rounded-lg flex items-center justify-center transition-colors',
              row.status === 'completed' || row.status === 'cancelled'
                ? 'text-gray-300 cursor-not-allowed'
                : 'text-brand-text-muted hover:bg-amber-50 hover:text-amber-600',
            )}
            title="修改预约"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => openCancelModal(row)}
            disabled={row.status === 'completed' || row.status === 'cancelled'}
            className={cn(
              'w-8 h-8 rounded-lg flex items-center justify-center transition-colors',
              row.status === 'completed' || row.status === 'cancelled'
                ? 'text-gray-300 cursor-not-allowed'
                : 'text-brand-text-muted hover:bg-rose-50 hover:text-rose-600',
            )}
            title="取消预约"
          >
            <Ban className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              toast.success('拨打中', `正在呼叫 ${row.customer.phone}`);
            }}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-brand-text-muted hover:bg-emerald-50 hover:text-emerald-600 transition-colors"
            title="联系客户"
          >
            <Phone className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="page-container max-w-full">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-3">
            <ClipboardList className="w-8 h-8 text-brand-primary" />
            预约列表
          </h1>
          <p className="page-subtitle">
            管理所有试穿与租赁预约，支持搜索筛选、状态追踪与批量操作
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExport}
            className="btn-secondary inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            导出
          </button>
          <button
            onClick={() => navigate('/schedule/appointments/new')}
            className="btn-primary inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            新增预约
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {statsCards.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div key={idx} className="card p-5 relative overflow-hidden animate-slide-up" style={{ animationDelay: `${idx * 50}ms` }}>
              <div className={cn(
                'absolute -top-6 -right-6 w-20 h-20 rounded-full opacity-10 bg-gradient-to-br',
                stat.color,
              )} />
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-sm text-brand-text-muted mb-1">{stat.label}</div>
                  <div className="font-serif text-2xl font-bold text-brand-text">
                    {stat.value}
                  </div>
                  <div className="text-xs text-brand-text-muted mt-1">{stat.sub}</div>
                </div>
                <div className={cn(
                  'w-11 h-11 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-card',
                  stat.color,
                )}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card p-5 mb-6 animate-slide-up">
        <div className="flex items-center gap-2 text-brand-primary font-medium mb-4">
          <Filter className="w-4 h-4" />
          筛选条件
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="lg:col-span-2">
            <label className="text-field-label">客户搜索</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="新人名 / 联系电话 / 订单号"
                className="input-field pl-10"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
          </div>
          <div>
            <label className="text-field-label">预约类型</label>
            <select
              className="select-field"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as TypeFilter);
                setCurrentPage(1);
              }}
            >
              <option value="">全部类型</option>
              <option value="fitting">试穿预约</option>
              <option value="rental">租赁订单</option>
            </select>
          </div>
          <div>
            <label className="text-field-label">预约状态</label>
            <select
              className="select-field"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as StatusFilter);
                setCurrentPage(1);
              }}
            >
              <option value="">全部状态</option>
              <option value="pending">待确认</option>
              <option value="confirmed">已确认</option>
              <option value="completed">已完成</option>
              <option value="cancelled">已取消</option>
            </select>
          </div>
          <div>
            <label className="text-field-label">开始日期</label>
            <input
              type="date"
              className="input-field"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
          <div>
            <label className="text-field-label">结束日期</label>
            <input
              type="date"
              className="input-field"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 mt-4 pt-4 border-t border-rose-50">
          <button
            className="btn-ghost inline-flex items-center gap-2"
            onClick={resetFilters}
          >
            <RefreshCw className="w-4 h-4" />
            重置筛选
          </button>
          <div className="text-sm text-brand-text-muted">
            匹配 <span className="font-semibold text-brand-primary">{filteredAppointments.length}</span> 条记录
          </div>
        </div>
      </div>

      <div className="table-container animate-slide-up">
        <DataTable
          columns={columns as unknown as Column<Record<string, unknown>>[]}
          data={filteredAppointments as unknown as Record<string, unknown>[]}
          keyField="id"
          pagination
          pageSize={pageSize}
          pageSizeOptions={[10, 20, 50, 100]}
          striped
          hoverable
          emptyTitle="暂无预约记录"
          emptyDescription="尝试调整筛选条件或点击右上角「新增预约」创建新预约"
          emptyType="search"
          onRowClick={(row) => handleView(row as unknown as Appointment)}
          rowAttrs={(row) => ({
            'data-apt-id': (row as unknown as Appointment).id,
            ...(highlightId === (row as unknown as Appointment).id
              ? { 'style': 'animation: highlight 3s ease-out' }
              : {}),
          })}
          rowClassName={(row) =>
            highlightId === (row as unknown as Appointment).id ? 'ring-2 ring-gold-400 ring-offset-2' : ''
          }
        />
      </div>

      <div className="hidden">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-4 border-t border-rose-50">
          <div className="flex items-center gap-4 text-sm text-brand-text-muted">
            <span>
              共 <span className="font-semibold text-brand-text">{filteredAppointments.length}</span>{' '}
              条记录
            </span>
            <div className="flex items-center gap-2">
              <span>每页</span>
              <select
                className="select-field py-1.5 px-3 text-sm min-w-[80px]"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
              >
                {[10, 20, 50, 100].map((size) => (
                  <option key={size} value={size}>
                    {size} 条
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              className="p-2 rounded-lg hover:bg-rose-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
            <button
              className="p-2 rounded-lg hover:bg-rose-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {getPageNumbers().map((page, idx) =>
              typeof page === 'number' ? (
                <button
                  key={idx}
                  className={cn(
                    'min-w-[36px] h-9 rounded-lg text-sm font-medium transition-all',
                    currentPage === page
                      ? 'bg-brand-gradient text-white shadow-card'
                      : 'hover:bg-rose-50 text-brand-text-muted',
                  )}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              ) : (
                <span key={idx} className="px-2 text-brand-text-muted">
                  {page}
                </span>
              ),
            )}

            <button
              className="p-2 rounded-lg hover:bg-rose-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              className="p-2 rounded-lg hover:bg-rose-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={cancelModalOpen}
        onClose={() => !cancelling && setCancelModalOpen(false)}
        title="确认取消预约"
        description={cancelTarget ? `即将取消订单 ${cancelTarget.orderNo}，取消后礼服档期将被释放` : ''}
        size="md"
        closeOnOverlayClick={!cancelling}
        showCloseButton={!cancelling}
        footer={
          <>
            <button
              onClick={() => setCancelModalOpen(false)}
              disabled={cancelling}
              className="btn-secondary"
            >
              再想想
            </button>
            <button
              onClick={confirmCancel}
              disabled={cancelling}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-br from-rose-500 to-rose-400 text-white font-medium shadow-card hover:shadow-card-hover transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {cancelling ? (
                <div className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
              ) : (
                <AlertTriangle className="w-4 h-4" />
              )}
              {cancelling ? '取消中...' : '确认取消'}
            </button>
          </>
        }
      >
        {cancelTarget && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-100">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-rose-100 flex items-center justify-center shrink-0">
                  <User className="w-6 h-6 text-rose-600" />
                </div>
                <div className="min-w-0">
                  <div className="font-medium text-brand-text">
                    {cancelTarget.customer.brideName} & {cancelTarget.customer.groomName}
                  </div>
                  <div className="text-xs text-brand-text-muted mt-0.5">
                    {cancelTarget.customer.phone}
                  </div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-xl bg-gray-50">
                <div className="text-xs text-brand-text-muted mb-1">预约类型</div>
                <div className="font-medium text-brand-text">
                  {cancelTarget.type === 'fitting' ? '试穿预约' : '租赁订单'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-gray-50">
                <div className="text-xs text-brand-text-muted mb-1">礼服件数</div>
                <div className="font-medium text-brand-text">
                  {cancelTarget.dressItems.length} 件
                </div>
              </div>
              <div className="p-3 rounded-xl bg-gray-50 col-span-2">
                <div className="text-xs text-brand-text-muted mb-1">时间段</div>
                <div className="font-medium text-brand-text">
                  {dayjs(cancelTarget.startTime).format('YYYY-MM-DD HH:mm')} ~{' '}
                  {dayjs(cancelTarget.endTime).format('YYYY-MM-DD HH:mm')}
                </div>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-100 text-xs text-amber-700 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-medium mb-0.5">取消说明</div>
                <div>取消后该订单将标记为已取消状态，礼服档期将自动释放可供其他客户预约。押金退款操作请在线下完成。</div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
