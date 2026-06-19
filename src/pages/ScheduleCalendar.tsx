import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import dayjs, { Dayjs } from 'dayjs';
import {
  Calendar,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Filter,
  Search,
  Plus,
  Shirt,
  Check,
  Sparkles,
  PartyPopper,
  AlertTriangle,
  Clock,
  User,
  Tag,
  GripVertical,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { BatchItem, OccupancyBlock, DressBatch, Appointment } from '../../shared/types';
import { useToast } from '@/hooks/useToast';
import { useNavigate } from 'react-router-dom';
import useStore from '@/store/useStore';

type ViewMode = 'month' | 'week' | 'day';
type CellStatus = 'available' | 'fitting' | 'rental' | 'recall';

interface FilterState {
  styleKeyword: string;
  batchId: string;
  itemStatus: string;
}

interface TooltipData {
  visible: boolean;
  x: number;
  y: number;
  item?: BatchItem;
  batch?: DressBatch;
  date?: Dayjs;
  occupancies: OccupancyBlock[];
  appointments: Appointment[];
}

interface DragState {
  active: boolean;
  itemId: string | null;
  startDate: Dayjs | null;
  endDate: Dayjs | null;
}

const CELL_COLORS: Record<CellStatus, { bg: string; border: string; label: string; text: string }> = {
  available: { bg: 'bg-emerald-50', border: 'border-emerald-200', label: '空闲', text: 'text-emerald-700' },
  fitting: { bg: 'bg-amber-50', border: 'border-amber-300', label: '试穿', text: 'text-amber-700' },
  rental: { bg: 'bg-rose-100', border: 'border-rose-300', label: '出租', text: 'text-rose-700' },
  recall: { bg: 'bg-red-100', border: 'border-red-300', label: '召回', text: 'text-red-700' },
};

export default function ScheduleCalendar() {
  const navigate = useNavigate();
  const toast = useToast();
  const batches = useStore((s) => s.batches);
  const occupancies = useStore((s) => s.occupancies);
  const appointments = useStore((s) => s.appointments);
  const customers = useStore((s) => s.customers);
  const loadBatches = useStore((s) => s.loadBatches);
  const loadSchedule = useStore((s) => s.loadSchedule);
  const loadCustomers = useStore((s) => s.loadCustomers);
  const setOccupancies = useStore((s) => s.setOccupancies);
  const setAppointments = useStore((s) => s.setAppointments);

  const [currentDate, setCurrentDate] = useState<Dayjs>(dayjs());
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [filters, setFilters] = useState<FilterState>({
    styleKeyword: '',
    batchId: '',
    itemStatus: '',
  });
  const [tooltip, setTooltip] = useState<TooltipData>({
    visible: false,
    x: 0,
    y: 0,
    occupancies: [],
    appointments: [],
  });
  const [dragState, setDragState] = useState<DragState>({
    active: false,
    itemId: null,
    startDate: null,
    endDate: null,
  });
  const calendarRef = useRef<HTMLDivElement>(null);
  const hideTooltipTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchScheduleData = useCallback(async (viewStart: Dayjs, viewEnd: Dayjs) => {
    const startStr = viewStart.format('YYYY-MM-DD');
    const endStr = viewEnd.format('YYYY-MM-DD');
    const result = await loadSchedule(startStr, endStr);
    if (result) {
      setOccupancies(result.occupancyBlocks);
      setAppointments(result.appointments);
    }
  }, [loadSchedule, setOccupancies, setAppointments]);

  useEffect(() => {
    loadBatches();
    loadCustomers();
  }, [loadBatches, loadCustomers]);

  useEffect(() => {
    let viewStart: Dayjs;
    let viewEnd: Dayjs;
    if (viewMode === 'day') {
      viewStart = currentDate.startOf('day');
      viewEnd = currentDate.endOf('day');
    } else if (viewMode === 'week') {
      viewStart = currentDate.startOf('week').subtract(1, 'week');
      viewEnd = currentDate.endOf('week').add(1, 'week');
    } else {
      viewStart = currentDate.startOf('month').startOf('week').subtract(1, 'week');
      viewEnd = currentDate.endOf('month').endOf('week').add(1, 'week');
    }
    fetchScheduleData(viewStart, viewEnd);
  }, [currentDate, viewMode, fetchScheduleData]);

  const allItems = useMemo(() => {
    const items: (BatchItem & { batch: DressBatch })[] = [];
    batches.forEach((batch) => {
      batch.items.forEach((item) => {
        items.push({ ...item, batch });
      });
    });
    return items;
  }, [batches]);

  const filteredItems = useMemo(() => {
    return allItems.filter((item) => {
      const matchStyle =
        filters.styleKeyword === '' ||
        item.batch.style.toLowerCase().includes(filters.styleKeyword.toLowerCase()) ||
        item.batch.styleCode.toLowerCase().includes(filters.styleKeyword.toLowerCase());
      const matchBatch = filters.batchId === '' || item.batchId === filters.batchId;
      const matchStatus = filters.itemStatus === '' || item.status === filters.itemStatus;
      return matchStyle && matchBatch && matchStatus;
    });
  }, [allItems, filters]);

  const dateColumns = useMemo(() => {
    const dates: Dayjs[] = [];
    if (viewMode === 'day') {
      dates.push(currentDate);
    } else if (viewMode === 'week') {
      const start = currentDate.startOf('week');
      for (let i = 0; i < 7; i++) {
        dates.push(start.add(i, 'day'));
      }
    } else {
      const start = currentDate.startOf('month').startOf('week');
      const end = currentDate.endOf('month').endOf('week');
      let cur = start;
      while (cur.isBefore(end) || cur.isSame(end, 'day')) {
        dates.push(cur);
        cur = cur.add(1, 'day');
      }
    }
    return dates;
  }, [currentDate, viewMode]);

  const navigatePrev = () => {
    if (viewMode === 'day') setCurrentDate(currentDate.subtract(1, 'day'));
    else if (viewMode === 'week') setCurrentDate(currentDate.subtract(1, 'week'));
    else setCurrentDate(currentDate.subtract(1, 'month'));
  };

  const navigateNext = () => {
    if (viewMode === 'day') setCurrentDate(currentDate.add(1, 'day'));
    else if (viewMode === 'week') setCurrentDate(currentDate.add(1, 'week'));
    else setCurrentDate(currentDate.add(1, 'month'));
  };

  const navigateToday = () => {
    setCurrentDate(dayjs());
  };

  const getCellOccupancies = (itemId: string, date: Dayjs): OccupancyBlock[] => {
    return occupancies.filter((occ) => {
      if (occ.itemId !== itemId) return false;
      const occStart = dayjs(occ.startTime);
      const occEnd = dayjs(occ.endTime);
      return (
        (date.isSame(occStart, 'day') || date.isAfter(occStart, 'day')) &&
        (date.isSame(occEnd, 'day') || date.isBefore(occEnd, 'day'))
      );
    });
  };

  const getCellAppointments = (itemId: string, date: Dayjs): Appointment[] => {
    return appointments.filter((apt) => {
      const hasItem = apt.dressItems.some((d) => d.itemId === itemId);
      if (!hasItem && apt.type === 'fitting') {
        const aptStart = dayjs(apt.startTime);
        const aptEnd = dayjs(apt.endTime);
        return (
          (date.isSame(aptStart, 'day') || date.isAfter(aptStart, 'day')) &&
          (date.isSame(aptEnd, 'day') || date.isBefore(aptEnd, 'day'))
        );
      }
      if (!hasItem) return false;
      const aptStart = dayjs(apt.startTime);
      const aptEnd = dayjs(apt.endTime);
      return (
        (date.isSame(aptStart, 'day') || date.isAfter(aptStart, 'day')) &&
        (date.isSame(aptEnd, 'day') || date.isBefore(aptEnd, 'day'))
      );
    });
  };

  const getCellStatus = (item: BatchItem, date: Dayjs): CellStatus => {
    if (item.status === 'recalled' || item.status === 'repairing') return 'recall';
    const cellOccupancies = getCellOccupancies(item.id, date);
    if (cellOccupancies.length > 0) {
      const hasActive = cellOccupancies.some((o) => o.status === 'active');
      if (hasActive) return 'rental';
    }
    const cellAppointments = getCellAppointments(item.id, date);
    if (cellAppointments.length > 0) {
      const hasFitting = cellAppointments.some((a) => a.type === 'fitting');
      const hasRental = cellAppointments.some((a) => a.type === 'rental');
      if (hasRental) return 'rental';
      if (hasFitting) return 'fitting';
    }
    return 'available';
  };

  const getOccupySpan = (itemId: string, dateIdx: number, dates: Dayjs[]): number => {
    if (dateIdx === 0) return 1;
    const prevDate = dates[dateIdx - 1];
    const curDate = dates[dateIdx];
    const occs = getCellOccupancies(itemId, curDate);
    const prevOccs = getCellOccupancies(itemId, prevDate);
    if (occs.length === 0 || prevOccs.length === 0) return 1;
    const sharedOcc = occs.find((o1) => prevOccs.some((o2) => o2.id === o1.id));
    if (sharedOcc) return 0;
    const apts = getCellAppointments(itemId, curDate);
    const prevApts = getCellAppointments(itemId, prevDate);
    const sharedApt = apts.find((a1) => prevApts.some((a2) => a2.id === a1.id));
    if (sharedApt) return 0;
    return 1;
  };

  const getOccupyEnd = (itemId: string, dateIdx: number, dates: Dayjs[]): number => {
    const curDate = dates[dateIdx];
    const occs = getCellOccupancies(itemId, curDate);
    const apts = getCellAppointments(itemId, curDate);
    if (occs.length === 0 && apts.length === 0) return 1;
    let span = 1;
    for (let i = dateIdx + 1; i < dates.length; i++) {
      const nextOccs = getCellOccupancies(itemId, dates[i]);
      const nextApts = getCellAppointments(itemId, dates[i]);
      const sharedOcc = occs.find((o1) => nextOccs.some((o2) => o2.id === o1.id));
      const sharedApt = apts.find((a1) => nextApts.some((a2) => a2.id === a1.id));
      if (sharedOcc || sharedApt) span++;
      else break;
    }
    return span;
  };

  const handleCellMouseEnter = (
    e: React.MouseEvent,
    item: BatchItem & { batch: DressBatch },
    date: Dayjs,
  ) => {
    if (hideTooltipTimeout.current) {
      clearTimeout(hideTooltipTimeout.current);
    }
    const rect = calendarRef.current?.getBoundingClientRect();
    if (!rect) return;
    const occs = getCellOccupancies(item.id, date);
    const apts = getCellAppointments(item.id, date);
    setTooltip({
      visible: true,
      x: e.clientX - rect.left + 12,
      y: e.clientY - rect.top + 12,
      item,
      batch: item.batch,
      date,
      occupancies: occs,
      appointments: apts,
    });
  };

  const handleCellMouseLeave = () => {
    hideTooltipTimeout.current = setTimeout(() => {
      setTooltip((t) => ({ ...t, visible: false }));
    }, 150);
  };

  const handleCellMouseDown = (
    item: BatchItem & { batch: DressBatch },
    date: Dayjs,
    status: CellStatus,
  ) => {
    if (status !== 'available') {
      toast.warning('无法预约', '该档期已被占用，请选择空闲日期');
      return;
    }
    setDragState({
      active: true,
      itemId: item.id,
      startDate: date,
      endDate: date,
    });
  };

  const handleCellMouseEnterWhileDragging = (
    item: BatchItem & { batch: DressBatch },
    date: Dayjs,
  ) => {
    if (!dragState.active || dragState.itemId !== item.id) return;
    if (!dragState.startDate) return;
    if (date.isBefore(dragState.startDate)) {
      setDragState((d) => ({ ...d, startDate: date, endDate: d.startDate }));
    } else {
      setDragState((d) => ({ ...d, endDate: date }));
    }
  };

  const handleMouseUp = () => {
    if (dragState.active && dragState.startDate && dragState.endDate && dragState.itemId) {
      const item = allItems.find((i) => i.id === dragState.itemId);
      const start = dayjs.min(dragState.startDate, dragState.endDate);
      const end = dayjs.max(dragState.startDate, dragState.endDate);
      setDragState({ active: false, itemId: null, startDate: null, endDate: null });
      if (item) {
        toast.success(
          '创建预约',
          `已选中 ${item.batch.style}（${item.rfid}） ${start!.format('MM-DD')} ~ ${end!.format('MM-DD')}`,
        );
        setTimeout(() => navigate('/schedule/appointments/new'), 600);
      }
    } else {
      setDragState({ active: false, itemId: null, startDate: null, endDate: null });
    }
  };

  useEffect(() => {
    window.addEventListener('mouseup', handleMouseUp);
    return () => window.removeEventListener('mouseup', handleMouseUp);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragState]);

  const isInDragRange = (itemId: string, date: Dayjs): boolean => {
    if (!dragState.active || dragState.itemId !== itemId) return false;
    if (!dragState.startDate || !dragState.endDate) return false;
    const s = dayjs.min(dragState.startDate, dragState.endDate);
    const e = dayjs.max(dragState.startDate, dragState.endDate);
    return (date.isSame(s!, 'day') || date.isAfter(s!, 'day')) && (date.isSame(e!, 'day') || date.isBefore(e!, 'day'));
  };

  const viewModeOptions: { key: ViewMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'month', label: '月视图', icon: CalendarRange },
    { key: 'week', label: '周视图', icon: CalendarDays },
    { key: 'day', label: '日视图', icon: Calendar },
  ];

  const dateRangeLabel = useMemo(() => {
    if (viewMode === 'day') {
      return currentDate.format('YYYY年MM月DD日 dddd');
    } else if (viewMode === 'week') {
      const start = currentDate.startOf('week');
      const end = currentDate.endOf('week');
      return `${start.format('YYYY年MM月DD日')} ~ ${end.format('MM月DD日')}`;
    } else {
      return currentDate.format('YYYY年MM月');
    }
  }, [currentDate, viewMode]);

  return (
    <div className="page-container max-w-full">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-3">
            <CalendarDays className="w-8 h-8 text-brand-primary" />
            礼服排期日历
          </h1>
          <p className="page-subtitle">可视化查看与管理所有礼服的占用状态，支持拖拽快速创建预约</p>
        </div>
        <button
          onClick={() => navigate('/schedule/appointments/new')}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          新增预约
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[280px_1fr] gap-6">
        <div className="card p-5 h-fit xl:sticky xl:top-4 space-y-5 animate-slide-up">
          <div>
            <div className="flex items-center gap-2 text-brand-primary font-medium mb-4">
              <Filter className="w-4 h-4" />
              礼服筛选
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-field-label">款式搜索</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="名称/款号"
                    className="input-field pl-10"
                    value={filters.styleKeyword}
                    onChange={(e) => setFilters((f) => ({ ...f, styleKeyword: e.target.value }))}
                  />
                </div>
              </div>
              <div>
                <label className="text-field-label">所属批次</label>
                <select
                  className="select-field"
                  value={filters.batchId}
                  onChange={(e) => setFilters((f) => ({ ...f, batchId: e.target.value }))}
                >
                  <option value="">全部批次</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.batchNo} · {b.style}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-field-label">礼服状态</label>
                <select
                  className="select-field"
                  value={filters.itemStatus}
                  onChange={(e) => setFilters((f) => ({ ...f, itemStatus: e.target.value }))}
                >
                  <option value="">全部状态</option>
                  <option value="available">在库空闲</option>
                  <option value="rented">出租中</option>
                  <option value="reserved">已预留</option>
                  <option value="repairing">维修中</option>
                  <option value="recalled">已召回</option>
                </select>
              </div>
              <button
                className="btn-ghost w-full"
                onClick={() => setFilters({ styleKeyword: '', batchId: '', itemStatus: '' })}
              >
                重置筛选
              </button>
            </div>
          </div>

          <div className="border-t border-rose-50 pt-5">
            <div className="flex items-center gap-2 text-brand-primary font-medium mb-4">
              <Sparkles className="w-4 h-4" />
              图例说明
            </div>
            <div className="space-y-2">
              {(Object.keys(CELL_COLORS) as CellStatus[]).map((key) => {
                const cfg = CELL_COLORS[key];
                return (
                  <div key={key} className="flex items-center gap-3">
                    <div
                      className={cn(
                        'w-6 h-6 rounded-lg border-2',
                        cfg.bg,
                        cfg.border,
                      )}
                    />
                    <span className={cn('text-sm font-medium', cfg.text)}>{cfg.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-rose-50 pt-5">
            <div className="flex items-center gap-2 text-gold-600 font-medium mb-3">
              <Shirt className="w-4 h-4" />
              礼服概览
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                <div className="text-xs text-emerald-600 mb-1">空闲</div>
                <div className="text-xl font-bold text-emerald-700">
                  {filteredItems.filter((i) => i.status === 'available').length}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-100">
                <div className="text-xs text-rose-600 mb-1">出租</div>
                <div className="text-xl font-bold text-rose-700">
                  {filteredItems.filter((i) => i.status === 'rented').length}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-100">
                <div className="text-xs text-amber-600 mb-1">预留</div>
                <div className="text-xl font-bold text-amber-700">
                  {filteredItems.filter((i) => i.status === 'reserved').length}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-red-50 border border-red-100">
                <div className="text-xs text-red-600 mb-1">召回/维修</div>
                <div className="text-xl font-bold text-red-700">
                  {filteredItems.filter((i) => i.status === 'recalled' || i.status === 'repairing').length}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="card overflow-hidden animate-slide-up">
          <div className="px-6 py-5 border-b border-rose-50 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="inline-flex rounded-xl p-1 bg-rose-50/60 border border-rose-100">
                {viewModeOptions.map((opt) => {
                  const Icon = opt.icon;
                  const active = viewMode === opt.key;
                  return (
                    <button
                      key={opt.key}
                      onClick={() => setViewMode(opt.key)}
                      className={cn(
                        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all',
                        active
                          ? 'bg-white shadow-card text-brand-primary'
                          : 'text-brand-text-muted hover:text-brand-primary hover:bg-white/50',
                      )}
                    >
                      <Icon className="w-4 h-4" />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={navigatePrev}
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-brand-text-muted hover:bg-rose-50 hover:text-brand-primary transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={navigateToday}
                  className="px-3 h-9 rounded-lg text-sm font-medium text-brand-text-muted hover:bg-rose-50 hover:text-brand-primary transition-colors"
                >
                  今天
                </button>
                <button
                  onClick={navigateNext}
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-brand-text-muted hover:bg-rose-50 hover:text-brand-primary transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <div className="font-serif text-lg font-semibold text-brand-text">
                {dateRangeLabel}
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-brand-text-muted">
              <GripVertical className="w-4 h-4 text-gold-500" />
              在空闲单元格拖拽可快速创建预约
            </div>
          </div>

          <div
            ref={calendarRef}
            className="relative overflow-auto scrollbar-thin max-h-[calc(100vh-280px)]"
            onMouseLeave={handleMouseUp}
          >
            <table className="w-full border-collapse min-w-[800px]">
              <thead className="sticky top-0 z-20 bg-white">
                <tr className="table-header">
                  <th className="table-th sticky left-0 z-30 bg-rose-50/90 backdrop-blur min-w-[200px] w-[200px] border-r border-rose-100">
                    礼服信息
                  </th>
                  {dateColumns.map((date, idx) => {
                    const isToday = date.isSame(dayjs(), 'day');
                    const isWeekend = date.day() === 0 || date.day() === 6;
                    const notInMonth = viewMode === 'month' && !date.isSame(currentDate, 'month');
                    return (
                      <th
                        key={idx}
                        className={cn(
                          'table-th text-center min-w-[90px]',
                          notInMonth && 'opacity-40',
                        )}
                      >
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-[10px] font-medium text-brand-text-muted uppercase tracking-wider">
                            {date.format('ddd')}
                          </span>
                          <span
                            className={cn(
                              'inline-flex items-center justify-center min-w-[28px] h-7 px-2 rounded-lg text-sm font-bold',
                              isToday
                                ? 'bg-brand-gradient text-white shadow-card'
                                : isWeekend
                                  ? 'text-rose-500'
                                  : 'text-brand-text',
                            )}
                          >
                            {date.format('D')}
                          </span>
                          {viewMode !== 'day' && (
                            <span className="text-[10px] text-brand-text-muted opacity-70">
                              {date.format('MM')}月
                            </span>
                          )}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {filteredItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={dateColumns.length + 1}
                      className="py-16 text-center"
                    >
                      <div className="flex flex-col items-center gap-3 text-brand-text-muted">
                        <Shirt className="w-12 h-12 opacity-30" />
                        <p>暂无符合筛选条件的礼服</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item) => {
                    const statusLabels: Record<string, string> = {
                      available: '空闲',
                      rented: '出租',
                      reserved: '预留',
                      repairing: '维修',
                      recalled: '召回',
                    };
                    const statusColors: Record<string, string> = {
                      available: 'text-emerald-600 bg-emerald-50',
                      rented: 'text-rose-600 bg-rose-50',
                      reserved: 'text-amber-600 bg-amber-50',
                      repairing: 'text-orange-600 bg-orange-50',
                      recalled: 'text-red-600 bg-red-50',
                    };
                    return (
                      <tr key={item.id} className="table-tr group">
                        <td className="table-td sticky left-0 z-10 bg-white border-r border-rose-50 group-hover:bg-rose-50/30 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-12 rounded-lg bg-gradient-to-br from-rose-100 to-gold-100 flex items-center justify-center shrink-0 shadow-sm">
                              <Shirt className="w-5 h-5 text-brand-primary" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-medium text-brand-text truncate">
                                {item.batch.style}
                              </div>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[10px] text-brand-text-muted font-mono truncate">
                                  {item.rfid}
                                </span>
                                <span
                                  className={cn(
                                    'text-[10px] px-1.5 py-0.5 rounded-md font-medium',
                                    statusColors[item.status],
                                  )}
                                >
                                  {statusLabels[item.status]}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <Tag className="w-3 h-3 text-gold-500 shrink-0" />
                                <span className="text-[11px] text-brand-text-muted truncate">
                                  {item.size} · {item.batch.batchNo}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>
                        {dateColumns.map((date, dateIdx) => {
                          const span = getOccupySpan(item.id, dateIdx, dateColumns);
                          if (span === 0) return null;
                          const status = getCellStatus(item, date);
                          const cfg = CELL_COLORS[status];
                          const occupyEnd = status !== 'available' ? getOccupyEnd(item.id, dateIdx, dateColumns) : 1;
                          const inRange = isInDragRange(item.id, date);
                          return (
                            <td
                              key={dateIdx}
                              colSpan={occupyEnd > 1 && status !== 'available' ? occupyEnd : 1}
                              className="table-td p-1"
                              style={{ width: occupyEnd > 1 && status !== 'available' ? `${occupyEnd * 90}px` : undefined }}
                              onMouseEnter={(e) => {
                                handleCellMouseEnter(e, item, date);
                                handleCellMouseEnterWhileDragging(item, date);
                              }}
                              onMouseLeave={handleCellMouseLeave}
                              onMouseDown={() => handleCellMouseDown(item, date, status)}
                            >
                              <div
                                className={cn(
                                  'h-16 rounded-lg border flex items-center justify-center text-[10px] font-medium transition-all relative cursor-pointer select-none',
                                  cfg.bg,
                                  cfg.border,
                                  cfg.text,
                                  status === 'available' && 'hover:border-emerald-400 hover:bg-emerald-100/60',
                                  status !== 'available' && 'shadow-sm',
                                  inRange && 'ring-2 ring-brand-primary ring-offset-1',
                                )}
                              >
                                {status !== 'available' && dateIdx === dateColumns.indexOf(date) && (
                                  <div className="absolute inset-0 p-1.5 flex flex-col justify-between overflow-hidden rounded-lg">
                                    <div className="flex items-center gap-1 truncate">
                                      {status === 'rental' && (
                                        <PartyPopper className="w-3 h-3 shrink-0" />
                                      )}
                                      {status === 'fitting' && (
                                        <Clock className="w-3 h-3 shrink-0" />
                                      )}
                                      {status === 'recall' && (
                                        <AlertTriangle className="w-3 h-3 shrink-0" />
                                      )}
                                      <span className="font-bold truncate">
                                        {getCellOccupancies(item.id, date)[0]?.customerName ||
                                          getCellAppointments(item.id, date)[0]?.customer?.brideName ||
                                          cfg.label}
                                      </span>
                                    </div>
                                    <div className="text-[9px] opacity-80 truncate">
                                      {getCellOccupancies(item.id, date).length > 0 && (
                                        <>
                                          {dayjs(getCellOccupancies(item.id, date)[0].startTime).format('MM-DD')}
                                          ~{dayjs(getCellOccupancies(item.id, date)[0].endTime).format('MM-DD')}
                                        </>
                                      )}
                                    </div>
                                  </div>
                                )}
                                {status === 'available' && (
                                  <Check className="w-3.5 h-3.5 opacity-60" />
                                )}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            {tooltip.visible && (
              <div
                className="pointer-events-none absolute z-40 w-72 card p-4 shadow-card-hover animate-fade-in"
                style={{
                  left: Math.min(tooltip.x, (calendarRef.current?.clientWidth || 800) - 300),
                  top: Math.min(tooltip.y, (calendarRef.current?.clientHeight || 600) - 260),
                }}
                onMouseEnter={() => {
                  if (hideTooltipTimeout.current) clearTimeout(hideTooltipTimeout.current);
                }}
                onMouseLeave={handleCellMouseLeave}
              >
                {tooltip.item && tooltip.batch && tooltip.date && (
                  <>
                    <div className="flex items-center gap-3 pb-3 mb-3 border-b border-rose-50">
                      <div className="w-12 h-14 rounded-xl bg-gradient-to-br from-rose-100 to-gold-100 flex items-center justify-center shadow-sm">
                        <Shirt className="w-6 h-6 text-brand-primary" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-serif font-semibold text-brand-text truncate">
                          {tooltip.batch.style}
                        </div>
                        <div className="text-xs text-brand-text-muted mt-0.5">
                          {tooltip.item.rfid} · {tooltip.item.size}码
                        </div>
                        <div className="text-xs text-brand-text-muted">
                          批次 {tooltip.batch.batchNo}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm text-brand-text-muted">
                        {tooltip.date.format('YYYY年MM月DD日 dddd')}
                      </span>
                      <span
                        className={cn(
                          'badge',
                          getCellStatus(tooltip.item, tooltip.date) === 'available' && 'badge-success',
                          getCellStatus(tooltip.item, tooltip.date) === 'fitting' && 'badge-warning',
                          getCellStatus(tooltip.item, tooltip.date) === 'rental' && 'badge-danger',
                          getCellStatus(tooltip.item, tooltip.date) === 'recall' && 'badge-default',
                        )}
                      >
                        {CELL_COLORS[getCellStatus(tooltip.item, tooltip.date)].label}
                      </span>
                    </div>
                    {tooltip.occupancies.length > 0 && (
                      <div className="space-y-2 mb-3">
                        {tooltip.occupancies.map((occ) => (
                          <div
                            key={occ.id}
                            className="p-2.5 rounded-xl bg-rose-50/80 border border-rose-100"
                          >
                            <div className="flex items-center gap-1.5 text-xs font-medium text-rose-700 mb-1">
                              <PartyPopper className="w-3.5 h-3.5" />
                              出租中
                            </div>
                            <div className="flex items-center gap-1.5 text-sm">
                              <User className="w-3.5 h-3.5 text-brand-text-muted" />
                              <span className="font-medium">{occ.customerName}</span>
                            </div>
                            <div className="text-xs text-brand-text-muted mt-1">
                              {dayjs(occ.startTime).format('MM-DD HH:mm')} ~{' '}
                              {dayjs(occ.endTime).format('MM-DD HH:mm')}
                            </div>
                            <div className="text-[11px] text-brand-text-muted mt-0.5">
                              订单号 {occ.orderIds && occ.orderIds.length > 0 ? occ.orderIds.join(', ') : '-'}
                            </div>
                            {occ.source === 'merged' && (
                              <div className="text-[10px] text-gold-600 mt-1">已合并档期 {occ.mergedFrom ? `（来源: ${occ.mergedFrom.length}段）` : ''}</div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    {tooltip.appointments.length > 0 && (
                      <div className="space-y-2">
                        {tooltip.appointments.map((apt) => (
                          <div
                            key={apt.id}
                            className={cn(
                              'p-2.5 rounded-xl border',
                              apt.type === 'fitting'
                                ? 'bg-amber-50/80 border-amber-100'
                                : 'bg-rose-50/80 border-rose-100',
                            )}
                          >
                            <div
                              className={cn(
                                'flex items-center gap-1.5 text-xs font-medium mb-1',
                                apt.type === 'fitting' ? 'text-amber-700' : 'text-rose-700',
                              )}
                            >
                              {apt.type === 'fitting' ? (
                                <Sparkles className="w-3.5 h-3.5" />
                              ) : (
                                <PartyPopper className="w-3.5 h-3.5" />
                              )}
                              {apt.type === 'fitting' ? '试穿预约' : '租赁订单'}
                            </div>
                            <div className="flex items-center gap-1.5 text-sm">
                              <User className="w-3.5 h-3.5 text-brand-text-muted" />
                              <span className="font-medium">
                                {apt.customer.brideName} & {apt.customer.groomName}
                              </span>
                            </div>
                            <div className="text-xs text-brand-text-muted mt-1">
                              {dayjs(apt.startTime).format('MM-DD HH:mm')} ~{' '}
                              {dayjs(apt.endTime).format('MM-DD HH:mm')}
                            </div>
                            <div className="text-[11px] text-brand-text-muted mt-0.5">
                              订单号 {apt.orderNo}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {tooltip.occupancies.length === 0 && tooltip.appointments.length === 0 && (
                      <div className="text-center py-4 text-sm text-emerald-600">
                        <Check className="w-8 h-8 mx-auto mb-2 opacity-40" />
                        该档期空闲，可接受预约
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {dragState.active && (
              <div className="fixed bottom-6 right-6 z-50 card px-5 py-4 shadow-card-hover animate-slide-up border-2 border-brand-primary">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-gradient flex items-center justify-center">
                    <Plus className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="font-semibold text-brand-text">拖拽创建预约</div>
                    <div className="text-sm text-brand-text-muted">
                      {dragState.startDate?.format('MM月DD日')}
                      {dragState.endDate && !dragState.endDate.isSame(dragState.startDate, 'day') && (
                        <> ~ {dragState.endDate.format('MM月DD日')}</>
                      )}
                      {!dragState.endDate && (
                        <span className="text-gold-600 ml-1">向右拖动选择结束日期</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
