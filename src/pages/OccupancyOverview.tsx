import { useState, useMemo, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import {
  ChevronDown,
  Merge,
  History,
  Scissors,
  Eye,
  Link,
  User,
  Calendar,
  Clock,
  Tag,
  Check,
  AlertCircle,
  ArrowRight,
  Sparkles,
  Filter,
  X,
  DollarSign,
  FileText,
  Radio,
  Shirt,
  Users,
  Layers,
  CalendarDays,
  ExternalLink,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/hooks/useToast";
import { useStore } from "@/store/useStore";
import type { OccupancyBlock, Appointment } from "../../shared/types";

type ViewMode = 'byDress' | 'byCustomer';

const SPLIT_REASONS = [
  "客户临时改期",
  "客户提前归还",
  "中途暂停使用",
  "礼服损坏维修",
  "其他原因",
];

const SOURCE_STYLES = {
  appointment: {
    bg: "bg-gradient-to-r from-gold-200 to-gold-300",
    border: "border-gold-400",
    text: "text-gold-800",
    label: "预约",
    solid: true,
  },
  merged: {
    bg: "bg-gradient-to-r from-rose-300 to-rose-400",
    border: "border-rose-500",
    text: "text-rose-50",
    label: "已合并",
    solid: true,
  },
  split_part: {
    bg: "bg-gradient-to-r from-rose-100 to-rose-200/60",
    border: "border-dashed border-rose-400",
    text: "text-rose-700",
    label: "已拆分",
    solid: false,
  },
};

interface DressRow {
  itemId: string;
  rfid: string;
  style: string;
  size: string;
  batchId: string;
  styleCode: string;
}

function buildDressRows(batches: ReturnType<typeof useStore.getState>["batches"]): DressRow[] {
  const rows: DressRow[] = [];
  const seen = new Set<string>();
  for (const batch of batches) {
    for (const item of batch.items) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        rows.push({
          itemId: item.id,
          rfid: item.rfid,
          style: batch.style,
          size: item.size,
          batchId: batch.id,
          styleCode: batch.styleCode,
        });
      }
    }
  }
  return rows;
}

export default function OccupancyOverview() {
  const navigate = useNavigate();
  const toast = useToast();

  const {
    occupancies,
    loadOccupancies,
    batches,
    loadBatches,
    appointments,
    loadAppointments,
    mergeOccupancies,
    splitOccupancy,
    loading,
  } = useStore();

  const [filterBatchId, setFilterBatchId] = useState<string>("all");
  const [filterSize, setFilterSize] = useState<string>("all");
  const [filterStyle, setFilterStyle] = useState<string>("all");
  const [viewMode, setViewMode] = useState<ViewMode>('byDress');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [hoveredBlock, setHoveredBlock] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    blockId: string;
    x: number;
    y: number;
  } | null>(null);
  const [dateRangeStart] = useState(() => dayjs("2025-05-15"));
  const [dateRangeEnd] = useState(() => dayjs("2026-07-15"));

  const [splitModalOpen, setSplitModalOpen] = useState(false);
  const [splitTargetBlock, setSplitTargetBlock] = useState<OccupancyBlock | null>(null);
  const [splitDate, setSplitDate] = useState<string>("");
  const [splitTime, setSplitTime] = useState<string>("12:00");
  const [splitReason, setSplitReason] = useState<string>("");
  const [splitRefund, setSplitRefund] = useState<string>("0");

  const [mergeModalOpen, setMergeModalOpen] = useState(false);
  const [submittingMerge, setSubmittingMerge] = useState(false);
  const [mergeValidateError, setMergeValidateError] = useState<string | null>(null);
  const [mergeBackendError, setMergeBackendError] = useState<string | null>(null);

  const toastRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadOccupancies();
    loadBatches();
    loadAppointments();
  }, [loadOccupancies, loadBatches, loadAppointments]);

  const dressRows = useMemo(() => buildDressRows(batches), [batches]);
  const allStyles = useMemo(() => {
    const set = new Set(dressRows.map((r) => r.style));
    return Array.from(set);
  }, [dressRows]);
  const allSizes = useMemo(() => {
    const set = new Set(dressRows.map((r) => r.size));
    return Array.from(set).sort();
  }, [dressRows]);

  const filteredRows = useMemo(() => {
    return dressRows.filter((row) => {
      if (filterStyle !== "all" && row.style !== filterStyle) return false;
      if (filterSize !== "all" && row.size !== filterSize) return false;
      if (filterBatchId !== "all" && row.batchId !== filterBatchId) return false;
      return true;
    });
  }, [dressRows, filterStyle, filterSize, filterBatchId]);

  const dayList = useMemo(() => {
    const days: dayjs.Dayjs[] = [];
    let cursor = dateRangeStart;
    while (cursor.isBefore(dateRangeEnd) || cursor.isSame(dateRangeEnd, "day")) {
      days.push(cursor);
      cursor = cursor.add(1, "day");
    }
    return days;
  }, [dateRangeStart, dateRangeEnd]);

  const totalDays = dayList.length;
  const dayWidthPx = 80;
  const totalTimelineWidth = totalDays * dayWidthPx;

  function occupancyBlocksForItem(itemId: string): OccupancyBlock[] {
    return occupancies.filter((o) => o.itemId === itemId);
  }

  function blockStyle(block: OccupancyBlock): React.CSSProperties {
    const start = dayjs(block.startTime);
    const end = dayjs(block.endTime);
    const diffStart = start.diff(dateRangeStart, "hour", true) / 24;
    const diffEnd = end.diff(dateRangeStart, "hour", true) / 24;
    const clampedStart = Math.max(0, diffStart);
    const clampedEnd = Math.min(totalDays, diffEnd);
    const width = Math.max(4, (clampedEnd - clampedStart) * dayWidthPx);
    const left = clampedStart * dayWidthPx;
    return {
      left: `${left}px`,
      width: `${width}px`,
    };
  }

  function toggleSelect(id: string, event?: React.MouseEvent) {
    const block = occupancies.find((b) => b.id === id);
    if (!block) return;

    const next = new Set(selectedIds);
    if (event?.shiftKey && selectedIds.size > 0) {
      const sameItemBlocks = occupancies
        .filter((b) => b.itemId === block.itemId)
        .sort((a, b) => dayjs(a.startTime).valueOf() - dayjs(b.startTime).valueOf());
      const firstSelected = Array.from(selectedIds)[0];
      const firstIdx = sameItemBlocks.findIndex((b) => b.id === firstSelected);
      const curIdx = sameItemBlocks.findIndex((b) => b.id === id);
      if (firstIdx >= 0 && curIdx >= 0) {
        const lo = Math.min(firstIdx, curIdx);
        const hi = Math.max(firstIdx, curIdx);
        for (let i = lo; i <= hi; i++) {
          next.add(sameItemBlocks[i].id);
        }
      } else {
        if (next.has(id)) next.delete(id);
        else next.add(id);
      }
    } else {
      if (next.has(id)) next.delete(id);
      else next.add(id);
    }
    setSelectedIds(next);
    setContextMenu(null);
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  useEffect(() => {
    if (selectedIds.size < 2) {
      setMergeValidateError(null);
      return;
    }

    const blocks = occupancies.filter((o) => selectedIds.has(o.id));
    if (blocks.length < 2) {
      setMergeValidateError(null);
      return;
    }

    if (!blocks.every((b) => b.itemId === blocks[0].itemId)) {
      setMergeValidateError("只能合并同一件礼服的档期（当前选了不同礼服）");
      return;
    }

    if (!blocks.every((b) => b.customerId === blocks[0].customerId)) {
      setMergeValidateError("只能合并同一对新人的订单（客户不一致）");
      return;
    }

    if (!blocks.every((b) => b.status === "active")) {
      setMergeValidateError("只能合并活跃状态（已完成/已取消的不可合并）");
      return;
    }

    const sortedBlocks = [...blocks].sort(
      (a, b) => dayjs(a.startTime).valueOf() - dayjs(b.startTime).valueOf()
    );
    for (let i = 1; i < sortedBlocks.length; i++) {
      const prevEnd = dayjs(sortedBlocks[i - 1].endTime);
      const currStart = dayjs(sortedBlocks[i].startTime);
      if (currStart.isBefore(prevEnd)) {
        setMergeValidateError(`存在时间重叠（第${i}与第${i + 1}段重叠，不能合并）`);
        return;
      }
      const gapHours = currStart.diff(prevEnd, "hour", true);
      if (gapHours > 24) {
        setMergeValidateError(
          `相隔过远（间隔 ${gapHours.toFixed(1)} 小时 > 允许24小时），不算相邻`
        );
        return;
      }
    }

    setMergeValidateError(null);
  }, [selectedIds, occupancies]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (toastRef.current && !toastRef.current.contains(e.target as Node)) {
        setContextMenu(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function openSplitModal(blockId: string) {
    const block = occupancies.find((b) => b.id === blockId);
    if (!block) return;
    setSplitTargetBlock(block);
    const mid = dayjs(block.startTime).add(
      dayjs(block.endTime).diff(dayjs(block.startTime), "hour") / 2,
      "hour"
    );
    setSplitDate(mid.format("YYYY-MM-DD"));
    setSplitTime(mid.format("HH:00"));
    setSplitReason(SPLIT_REASONS[0]);
    setSplitRefund("0");
    setSplitModalOpen(true);
    setContextMenu(null);
  }

  const mergeDisabled = selectedIds.size < 2 || mergeValidateError !== null;
  const mergeTooltip =
    selectedIds.size < 2
      ? "请选至少2段"
      : mergeValidateError || undefined;

  async function handleConfirmSplit() {
    if (!splitTargetBlock) return;
    const splitMoment = dayjs(`${splitDate}T${splitTime}`);
    const start = dayjs(splitTargetBlock.startTime);
    const end = dayjs(splitTargetBlock.endTime);
    if (!splitMoment.isAfter(start) || !splitMoment.isBefore(end)) {
      toast.error("拆分点无效", "拆分时间必须位于原占用区间内");
      return;
    }
    try {
      const result = await splitOccupancy({
        occupancyId: splitTargetBlock.id,
        splitDate: splitMoment.toISOString(),
        cancelAfterSplit: true,
        refundAmount: Number(splitRefund) || 0,
        reason: splitReason,
        operator: "林婉清",
      });
      if (result) {
        toast.success(
          "拆分成功",
          `${splitTargetBlock.customerName} 的档期已拆分，退款 ¥${splitRefund || 0}`
        );
        setSplitModalOpen(false);
        setSplitTargetBlock(null);
      } else {
        toast.error("拆分失败", "后端返回为空，请稍后重试");
      }
    } catch (e: any) {
      toast.error("拆分失败", e.message || "未知错误");
    }
  }

  async function handleConfirmMerge() {
    if (mergeValidateError) {
      toast.error("合并校验失败", mergeValidateError);
      return;
    }

    const blocks = occupancies.filter((o) => selectedIds.has(o.id));
    if (blocks.length < 2) {
      toast.error("合并校验失败", "请选至少2段");
      return;
    }

    const itemId = blocks[0].itemId;
    const customerId = blocks[0].customerId;
    const occupancyIds = [...selectedIds];

    setSubmittingMerge(true);
    setMergeBackendError(null);
    try {
      const result = await mergeOccupancies({
        itemId,
        customerId,
        occupancyIds,
        operator: "林婉清",
        remark: "人工确认合并",
      });
      if (result) {
        toast.success(
          "合并成功",
          `已合并 ${result.mergedCount} 段为 ${dayjs(result.mergedBlock.startTime).format("MM/DD")}~${dayjs(result.mergedBlock.endTime).format("MM/DD")} 整段`
        );
        setMergeModalOpen(false);
        clearSelection();
      } else {
        setMergeBackendError("后端返回结果为空，请稍后重试");
      }
    } catch (e: any) {
      const msg = e.message || "未知错误";
      setMergeBackendError(msg);
      toast.error("合并失败", msg);
    } finally {
      setSubmittingMerge(false);
    }
  }

  const selectedBlocks = Array.from(selectedIds)
    .map((id) => occupancies.find((b) => b.id === id))
    .filter(Boolean) as OccupancyBlock[];

  const customerGroups = useMemo(() => {
    const groups: Record<string, {
      customerId: string;
      customerName: string;
      occupancies: OccupancyBlock[];
      appointments: Appointment[];
      minStart: string;
      maxEnd: string;
    }> = {};

    occupancies.filter((o) => o.status === 'active').forEach((occ) => {
      if (!groups[occ.customerId]) {
        groups[occ.customerId] = {
          customerId: occ.customerId,
          customerName: occ.customerName,
          occupancies: [],
          appointments: [],
          minStart: occ.startTime,
          maxEnd: occ.endTime,
        };
      }
      groups[occ.customerId].occupancies.push(occ);
      if (dayjs(occ.startTime).isBefore(groups[occ.customerId].minStart)) {
        groups[occ.customerId].minStart = occ.startTime;
      }
      if (dayjs(occ.endTime).isAfter(groups[occ.customerId].maxEnd)) {
        groups[occ.customerId].maxEnd = occ.endTime;
      }
    });

    appointments.forEach((apt) => {
      if (apt.status === 'cancelled') return;
      if (!groups[apt.customerId]) {
        groups[apt.customerId] = {
          customerId: apt.customerId,
          customerName: `${apt.customer.brideName} & ${apt.customer.groomName}`.trim(),
          occupancies: [],
          appointments: [],
          minStart: apt.startTime,
          maxEnd: apt.endTime,
        };
      }
      if (!groups[apt.customerId].appointments.find((a) => a.id === apt.id)) {
        groups[apt.customerId].appointments.push(apt);
      }
      if (dayjs(apt.startTime).isBefore(groups[apt.customerId].minStart)) {
        groups[apt.customerId].minStart = apt.startTime;
      }
      if (dayjs(apt.endTime).isAfter(groups[apt.customerId].maxEnd)) {
        groups[apt.customerId].maxEnd = apt.endTime;
      }
    });

    return Object.values(groups)
      .filter((g) => g.occupancies.length > 0 || g.appointments.length > 0)
      .sort((a, b) => dayjs(a.minStart).valueOf() - dayjs(b.minStart).valueOf());
  }, [occupancies, appointments]);

  return (
    <div className="page-container max-w-[1800px] mx-auto" ref={toastRef}>
      <div className="page-header">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-5 h-5 text-gold-500 animate-pulse-soft" />
            <span className="text-sm text-gold-600 font-medium">
              {dateRangeStart.format("YYYY年M月D日")} — {dateRangeEnd.format("M月D日")}
            </span>
          </div>
          <h1 className="page-title">
            占用区间概览
            <span className="ml-3 text-lg text-brand-text-muted font-normal">
              礼服档期甘特图，支持合并与拆分操作
            </span>
          </h1>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="inline-flex rounded-xl p-1 bg-rose-50/60 border border-rose-100">
            <button
              onClick={() => setViewMode('byDress')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all',
                viewMode === 'byDress'
                  ? 'bg-white shadow-card text-brand-primary'
                  : 'text-brand-text-muted hover:text-brand-primary hover:bg-white/50',
              )}
            >
              <Shirt className="w-4 h-4" />
              按礼服视图
            </button>
            <button
              onClick={() => setViewMode('byCustomer')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all',
                viewMode === 'byCustomer'
                  ? 'bg-white shadow-card text-brand-primary'
                  : 'text-brand-text-muted hover:text-brand-primary hover:bg-white/50',
              )}
            >
              <Users className="w-4 h-4" />
              按新人视图
            </button>
          </div>
          <button
            onClick={() => navigate("/occupancy/history")}
            className="btn-secondary inline-flex items-center gap-2"
          >
            <History className="w-4 h-4" />
            查看历史
          </button>
          <div className="flex flex-col gap-1">
            <button
              disabled={mergeDisabled}
              onClick={() => {
                setMergeBackendError(null);
                setMergeModalOpen(true);
              }}
              className="btn-primary inline-flex items-center gap-2"
              title={mergeTooltip}
            >
              <Merge className="w-4 h-4" />
              批量合并
              {selectedIds.size > 0 && (
                <span className="ml-1 px-2 py-0.5 rounded-full bg-white/25 text-xs font-semibold">
                  {selectedIds.size}
                </span>
              )}
            </button>
            {mergeValidateError && selectedIds.size >= 2 && (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-600 font-medium">
                <AlertCircle className="w-3 h-3" />
                {mergeValidateError}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card p-5 mb-6">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[180px]">
            <label className="text-field-label flex items-center gap-1">
              <Filter className="w-3.5 h-3.5 text-gold-500" />
              款式筛选
            </label>
            <div className="relative">
              <select
                value={filterStyle}
                onChange={(e) => setFilterStyle(e.target.value)}
                className="select-field"
              >
                <option value="all">全部款式</option>
                {allStyles.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="min-w-[140px]">
            <label className="text-field-label flex items-center gap-1">
              <Tag className="w-3.5 h-3.5 text-gold-500" />
              尺码
            </label>
            <div className="relative">
              <select
                value={filterSize}
                onChange={(e) => setFilterSize(e.target.value)}
                className="select-field"
              >
                <option value="all">全部尺码</option>
                {allSizes.map((s) => (
                  <option key={s} value={s}>{s} 码</option>
                ))}
              </select>
            </div>
          </div>
          <div className="min-w-[180px]">
            <label className="text-field-label flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-gold-500" />
              批次
            </label>
            <div className="relative">
              <select
                value={filterBatchId}
                onChange={(e) => setFilterBatchId(e.target.value)}
                className="select-field"
              >
                <option value="all">全部批次</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>{b.batchNo}</option>
                ))}
              </select>
            </div>
          </div>

          {selectedIds.size > 0 && (
            <button
              onClick={clearSelection}
              className="btn-ghost inline-flex items-center gap-1 text-sm"
            >
              <X className="w-4 h-4" />
              清除选中 ({selectedIds.size})
            </button>
          )}
        </div>

        <div className="mt-4 pt-4 border-t border-rose-50 flex items-center gap-6 flex-wrap">
          <div className="text-xs font-semibold text-brand-text-muted">图例：</div>
          {Object.entries(SOURCE_STYLES).map(([key, cfg]) => (
            <div key={key} className="flex items-center gap-2">
              <div
                className={cn(
                  "w-10 h-5 rounded-lg border-2",
                  cfg.bg,
                  cfg.solid ? "border-transparent" : cfg.border
                )}
              >
                {key === "merged" && (
                  <div className="w-full h-full flex items-center justify-center">
                    <Link className="w-3 h-3 text-rose-50" />
                  </div>
                )}
                {key === "split_part" && (
                  <div className="w-full h-full flex items-center justify-center">
                    <Scissors className="w-3 h-3 text-rose-500" />
                  </div>
                )}
              </div>
              <span className="text-xs text-brand-text">{cfg.label}</span>
            </div>
          ))}
          <div className="flex items-center gap-2">
            <div className="w-10 h-5 rounded-lg border-2 border-rose-400 bg-rose-300/40 ring-2 ring-offset-1 ring-rose-400" />
            <span className="text-xs text-brand-text">已选中</span>
          </div>
        </div>
      </div>

      {viewMode === 'byDress' && (
      <div className="card p-0 overflow-hidden">
        <div className="flex">
          <div className="w-64 shrink-0 border-r border-rose-50 bg-gradient-to-b from-rose-50/40 to-transparent">
            <div className="h-14 px-4 flex items-center border-b border-rose-50 text-xs font-semibold text-brand-text-muted uppercase tracking-wider">
              礼服（RFID / 款式 / 尺码）
            </div>
            {filteredRows.map((row) => (
              <div
                key={row.itemId}
                className="h-16 px-4 flex items-center border-b border-rose-50/70"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] text-gold-600 font-mono font-semibold mb-1">
                    <Radio className="w-3 h-3" />
                    {row.rfid}
                  </div>
                  <div className="text-sm font-medium text-brand-text truncate" title={row.style}>
                    {row.style}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-gold-50 text-gold-700 text-[11px] font-semibold border border-gold-100">
                      {row.size}
                    </span>
                    <span className="text-[11px] text-brand-text-muted font-mono truncate">
                      {row.styleCode}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex-1 overflow-x-auto scrollbar-thin">
            <div style={{ width: `${totalTimelineWidth}px` }} className="min-w-full">
              <div className="flex h-14 border-b border-rose-50 sticky top-0 bg-white z-10">
                {dayList.map((d) => {
                  const isWeekend = d.day() === 0 || d.day() === 6;
                  const isToday = d.isSame(dayjs("2025-06-20"), "day");
                  return (
                    <div
                      key={d.format("YYYY-MM-DD")}
                      style={{ width: `${dayWidthPx}px` }}
                      className={cn(
                        "shrink-0 h-full flex flex-col items-center justify-center border-l border-rose-50/60 text-center",
                        isWeekend && "bg-rose-50/30",
                        isToday && "bg-gold-50/50"
                      )}
                    >
                      <div className="text-[11px] text-brand-text-muted font-medium">
                        {d.format("MM/DD")}
                      </div>
                      <div
                        className={cn(
                          "text-[11px] font-semibold mt-0.5",
                          isToday
                            ? "text-brand-primary"
                            : isWeekend
                            ? "text-rose-500"
                            : "text-brand-text-muted"
                        )}
                      >
                        {["周日", "周一", "周二", "周三", "周四", "周五", "周六"][d.day()]}
                      </div>
                      {isToday && (
                        <div className="mt-0.5 w-1 h-1 rounded-full bg-brand-primary animate-pulse" />
                      )}
                    </div>
                  );
                })}
              </div>

              {filteredRows.map((row) => {
                const blocks = occupancyBlocksForItem(row.itemId);
                return (
                  <div
                    key={row.itemId}
                    className="relative h-16 border-b border-rose-50/70"
                  >
                    <div className="absolute inset-0 flex">
                      {dayList.map((d) => {
                        const isWeekend = d.day() === 0 || d.day() === 6;
                        const isToday = d.isSame(dayjs("2025-06-20"), "day");
                        return (
                          <div
                            key={d.format("YYYY-MM-DD")}
                            style={{ width: `${dayWidthPx}px` }}
                            className={cn(
                              "shrink-0 h-full border-l border-rose-50/60",
                              isWeekend && "bg-rose-50/15",
                              isToday && "bg-gold-50/30"
                            )}
                          />
                        );
                      })}
                    </div>

                    <div className="absolute inset-0 px-2 py-2.5">
                      {blocks.map((block) => {
                        const style = blockStyle(block);
                        const cfg = SOURCE_STYLES[block.source];
                        const isSelected = selectedIds.has(block.id);
                        const isHovered = hoveredBlock === block.id;
                        return (
                          <div
                            key={block.id}
                            className={cn(
                              "absolute top-1/2 -translate-y-1/2 h-9 rounded-xl border-2 cursor-pointer transition-all duration-150 overflow-hidden group",
                              cfg.bg,
                              cfg.solid ? "border-transparent" : cfg.border,
                              isSelected && "ring-2 ring-offset-1 ring-rose-400 scale-[1.02]",
                              isHovered && !isSelected && "scale-[1.01] shadow-card-hover"
                            )}
                            style={style}
                            onMouseEnter={() => setHoveredBlock(block.id)}
                            onMouseLeave={() => setHoveredBlock(null)}
                            onClick={(e) => toggleSelect(block.id, e)}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              setContextMenu({
                                blockId: block.id,
                                x: e.clientX,
                                y: e.clientY,
                              });
                            }}
                          >
                            <div className="w-full h-full px-2 flex items-center gap-1.5 min-w-0">
                              {block.source === "merged" && (
                                <Link className={cn("w-3.5 h-3.5 shrink-0", cfg.text === "text-rose-50" ? "text-white" : cfg.text)} />
                              )}
                              {block.source === "split_part" && (
                                <Scissors className="w-3.5 h-3.5 shrink-0 text-rose-500" />
                              )}
                              <span
                                className={cn(
                                  "text-[11px] font-semibold truncate min-w-0 shrink",
                                  cfg.text
                                )}
                              >
                                {block.customerName}
                              </span>
                              <span className={cn("text-[10px] opacity-80 truncate shrink-0", cfg.text)}>
                                {dayjs(block.startTime).format("DD")}→{dayjs(block.endTime).format("DD")}
                              </span>
                            </div>

                            {isHovered && (
                              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-30 pointer-events-none animate-fade-in">
                                <div className="w-64 bg-white rounded-xl shadow-card-hover border border-rose-100 p-3 text-left">
                                  <div className="flex items-center gap-2 mb-2">
                                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-100 to-gold-100 flex items-center justify-center">
                                      <User className="w-4 h-4 text-brand-primary" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="text-sm font-semibold text-brand-text truncate">
                                        {block.customerName}
                                      </div>
                                      <div className="text-[11px] text-brand-text-muted font-mono">
                                        {block.rfid}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="space-y-1 text-[11px]">
                                    <div className="flex items-center gap-1.5 text-brand-text-muted">
                                      <Calendar className="w-3 h-3 text-gold-500" />
                                      {dayjs(block.startTime).format("YYYY-MM-DD")} — {dayjs(block.endTime).format("YYYY-MM-DD")}
                                    </div>
                                    <div className="flex items-center gap-1.5 text-brand-text-muted">
                                      <Clock className="w-3 h-3 text-gold-500" />
                                      {dayjs(block.startTime).format("HH:mm")} — {dayjs(block.endTime).format("HH:mm")}
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <Tag className="w-3 h-3 text-rose-400" />
                                      <span
                                        className={cn(
                                          "px-2 py-0.5 rounded-full font-semibold",
                                          block.source === "appointment" && "bg-gold-100 text-gold-700",
                                          block.source === "merged" && "bg-rose-200 text-rose-700",
                                          block.source === "split_part" && "bg-rose-50 text-rose-600 border border-rose-200"
                                        )}
                                      >
                                        {cfg.label}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                                <div className="w-3 h-3 bg-white rotate-45 absolute left-1/2 -translate-x-1/2 -bottom-1.5 border-r border-b border-rose-100" />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {filteredRows.length === 0 && (
                <div className="h-80 flex items-center justify-center">
                  <div className="text-center text-brand-text-muted">
                    <Filter className="w-10 h-10 mx-auto mb-3 opacity-40" />
                    <p className="text-sm">没有匹配的礼服，请调整筛选条件</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      )}

      {viewMode === 'byCustomer' && (
        <div className="space-y-5">
          {customerGroups.length === 0 ? (
            <div className="card p-12 text-center">
              <Users className="w-12 h-12 text-brand-text-muted/40 mx-auto mb-3" />
              <div className="text-base font-semibold text-brand-text mb-1">暂无新人档期</div>
              <div className="text-sm text-brand-text-muted">切换到「按礼服视图」查看具体礼服排期</div>
            </div>
          ) : (
            customerGroups.map((group) => {
              const totalDays = dayjs(group.maxEnd).diff(group.minStart, 'day') + 1;
              const hasMismatch = group.occupancies.length > 1 && new Set(
                group.occupancies.map((o) => `${dayjs(o.startTime).format('YYYY-MM-DD')}-${dayjs(o.endTime).format('YYYY-MM-DD')}`)
              ).size > 1;
              return (
                <div key={group.customerId} className="card overflow-hidden animate-fade-in">
                  <div className="px-6 py-4 border-b border-rose-50 bg-gradient-to-r from-rose-50/50 to-gold-50/40 flex items-center justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-200 to-gold-200 flex items-center justify-center shadow-card">
                        <Users className="w-6 h-6 text-brand-primary" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-bold text-brand-text">{group.customerName}</h3>
                          {hasMismatch && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[11px] font-semibold border border-amber-200">
                              <AlertCircle className="w-3 h-3" />
                              取还周期不一致
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-brand-text-muted mt-0.5 flex items-center gap-3">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="w-3 h-3 text-gold-500" />
                            {dayjs(group.minStart).format('YYYY-MM-DD')} ~ {dayjs(group.maxEnd).format('YYYY-MM-DD')}
                          </span>
                          <span>共 {totalDays} 天</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <Shirt className="w-3 h-3 text-rose-400" />
                            {group.occupancies.length} 件礼服
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => navigate(`/schedule/appointments?customer=${encodeURIComponent(group.customerId)}`)}
                        className="btn-secondary text-sm inline-flex items-center gap-1.5"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        关联预约列表
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="divide-y divide-rose-50/70">
                    {group.occupancies.length === 0 ? (
                      <div className="px-6 py-8 text-center text-sm text-brand-text-muted">暂无活跃占用</div>
                    ) : (
                      group.occupancies.map((occ) => {
                        const sameAsGroup =
                          dayjs(occ.startTime).isSame(group.minStart, 'day') &&
                          dayjs(occ.endTime).isSame(group.maxEnd, 'day');
                        return (
                          <div key={occ.id} className="px-6 py-3.5 flex items-center gap-4 hover:bg-rose-50/40 transition-colors">
                            <div className="w-20 shrink-0 text-[11px] text-gold-600 font-mono font-semibold">
                              {occ.rfid}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-sm font-semibold text-brand-text">{occ.styleName}</span>
                                <span className="text-xs px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 font-medium">{occ.size}</span>
                                {!sameAsGroup && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 text-[11px] font-medium border border-amber-100">
                                    档期不同
                                  </span>
                                )}
                                {occ.source === 'merged' && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-semibold border border-rose-200">
                                    <Link className="w-3 h-3" />
                                    已合并
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-3 text-xs text-brand-text-muted">
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="w-3 h-3 text-gold-500" />
                                  {dayjs(occ.startTime).format('YYYY-MM-DD HH:mm')} ~ {dayjs(occ.endTime).format('YYYY-MM-DD HH:mm')}
                                </span>
                                {occ.orderIds.length > 0 && (
                                  <span className="inline-flex items-center gap-1">
                                    <FileText className="w-3 h-3 text-rose-400" />
                                    关联 {occ.orderIds.length} 个预约
                                  </span>
                                )}
                              </div>
                            </div>
                            <button
                              onClick={() => {
                                if (occ.orderIds.length > 0) {
                                  navigate(`/schedule/appointments?highlight=${occ.orderIds[0]}`);
                                }
                              }}
                              disabled={occ.orderIds.length === 0}
                              className="btn-ghost text-xs inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              查看预约
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {contextMenu && (
        <div
          className="fixed z-50 bg-white rounded-xl shadow-card-hover border border-rose-100 py-2 w-44 animate-fade-in"
          style={{ top: contextMenu.y, left: contextMenu.x }}
        >
          <button
            onClick={() => openSplitModal(contextMenu.blockId)}
            className="w-full px-4 py-2 text-left text-sm text-brand-text hover:bg-rose-50 hover:text-brand-primary flex items-center gap-2 transition-colors"
          >
            <Scissors className="w-4 h-4" />
            拆分操作
          </button>
          <button
            onClick={() => {
              toast.info("查看详情", "占用详情页正在开发");
              setContextMenu(null);
            }}
            className="w-full px-4 py-2 text-left text-sm text-brand-text hover:bg-rose-50 hover:text-brand-primary flex items-center gap-2 transition-colors"
          >
            <Eye className="w-4 h-4" />
            查看详情
          </button>
        </div>
      )}

      <Modal
        open={splitModalOpen}
        onClose={() => setSplitModalOpen(false)}
        title="拆分占用区间"
        description="选择拆分点将区间分为两段，下段标记为退订"
        size="xl"
        footer={
          <>
            <button onClick={() => setSplitModalOpen(false)} className="btn-ghost">
              取消
            </button>
            <button onClick={handleConfirmSplit} className="btn-primary inline-flex items-center gap-2">
              <Check className="w-4 h-4" />
              确认拆分
            </button>
          </>
        }
      >
        {splitTargetBlock && (
          <div className="space-y-6">
            <div>
              <div className="text-xs font-semibold text-brand-text-muted mb-3 uppercase tracking-wider">
                原占用区间
              </div>
              <div className="relative p-5 rounded-2xl bg-gradient-to-r from-gold-50 to-rose-50 border border-gold-100">
                <div className="flex items-start justify-between gap-4 mb-4 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-gold-200 to-rose-200 flex items-center justify-center">
                      <User className="w-5 h-5 text-brand-primary" />
                    </div>
                    <div>
                      <div className="font-semibold text-brand-text">
                        {splitTargetBlock.customerName}
                      </div>
                      <div className="text-[11px] text-brand-text-muted font-mono">
                        {splitTargetBlock.rfid}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-brand-text-muted">
                      {dayjs(splitTargetBlock.startTime).format("YYYY/MM/DD HH:mm")}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-brand-text-muted my-1">
                      <ArrowRight className="w-3 h-3 text-gold-500" />
                    </div>
                    <div className="text-sm text-brand-text-muted">
                      {dayjs(splitTargetBlock.endTime).format("YYYY/MM/DD HH:mm")}
                    </div>
                  </div>
                </div>
                <div className="relative h-10 rounded-lg bg-gradient-to-r from-gold-200 to-gold-300 border border-gold-300/60">
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-rose-500 z-10 shadow-card"
                    style={{
                      left: `${Math.max(2, Math.min(98, (dayjs(`${splitDate}T${splitTime}`).diff(dayjs(splitTargetBlock.startTime), "hour", true) / dayjs(splitTargetBlock.endTime).diff(dayjs(splitTargetBlock.startTime), "hour", true)) * 100))}%`,
                    }}
                  >
                    <div className="absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md bg-rose-500 text-white text-[10px] font-semibold whitespace-nowrap shadow-card">
                      拆分点
                    </div>
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white border-2 border-rose-500" />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-field-label">拆分日期</label>
                <input
                  type="date"
                  value={splitDate}
                  min={dayjs(splitTargetBlock.startTime).format("YYYY-MM-DD")}
                  max={dayjs(splitTargetBlock.endTime).format("YYYY-MM-DD")}
                  onChange={(e) => setSplitDate(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="text-field-label">拆分时间</label>
                <input
                  type="time"
                  value={splitTime}
                  onChange={(e) => setSplitTime(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-brand-text-muted mb-3 uppercase tracking-wider">
                拆分后预览
              </div>
              <div className="space-y-3">
                <div className="p-4 rounded-xl border-2 border-emerald-200 bg-gradient-to-r from-emerald-50 to-white">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold">
                      保留段
                    </span>
                    <span className="text-xs font-semibold text-emerald-700">
                      {dayjs(splitTargetBlock.startTime).format("MM/DD HH:mm")} — {dayjs(`${splitDate}T${splitTime}`).format("MM/DD HH:mm")}
                    </span>
                  </div>
                  <div className="h-7 rounded-md bg-gradient-to-r from-emerald-200 to-emerald-300/70 border border-emerald-300" />
                  <div className="mt-2 text-xs text-emerald-700 font-medium">
                    客户：{splitTargetBlock.customerName} · 状态正常
                  </div>
                </div>

                <div className="p-4 rounded-xl border-2 border-rose-200 bg-gradient-to-r from-rose-50 to-white">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                      退订段
                    </span>
                    <span className="text-xs font-semibold text-rose-700">
                      {dayjs(`${splitDate}T${splitTime}`).format("MM/DD HH:mm")} — {dayjs(splitTargetBlock.endTime).format("MM/DD HH:mm")}
                    </span>
                  </div>
                  <div className="h-7 rounded-md border-2 border-dashed border-rose-400 bg-rose-100/40" />
                  <div className="mt-2 text-xs text-rose-700 font-medium">
                    状态：已退订 · 后续可重新安排档期
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-field-label flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                  退订原因
                </label>
                <div className="relative">
                  <select
                    value={splitReason}
                    onChange={(e) => setSplitReason(e.target.value)}
                    className="select-field"
                  >
                    {SPLIT_REASONS.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="text-field-label flex items-center gap-1">
                  <DollarSign className="w-3.5 h-3.5 text-gold-500" />
                  退款金额（元）
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-text-muted font-semibold">¥</span>
                  <input
                    type="number"
                    min="0"
                    value={splitRefund}
                    onChange={(e) => setSplitRefund(e.target.value)}
                    className="input-field pl-8"
                    placeholder="0"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={mergeModalOpen}
        onClose={() => setMergeModalOpen(false)}
        title="合并占用区间"
        description="将同一客户、相邻时间段的占用区间合并为一段连续档期"
        size="xl"
        footer={
          <>
            <button onClick={() => setMergeModalOpen(false)} className="btn-ghost">
              取消
            </button>
            <button
              onClick={handleConfirmMerge}
              disabled={mergeDisabled || submittingMerge}
              className="btn-primary inline-flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              {submittingMerge ? "合并中..." : "确认合并"}
            </button>
          </>
        }
      >
        {selectedBlocks.length > 0 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-center">
              <div>
                <div className="text-xs font-semibold text-brand-text-muted mb-3 uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  已选中 {selectedBlocks.length} 个区间
                </div>
                <div className="space-y-2 max-h-72 overflow-y-auto pr-2 scrollbar-thin">
                  {[...selectedBlocks]
                    .sort((a, b) => dayjs(a.startTime).valueOf() - dayjs(b.startTime).valueOf())
                    .map((b, idx) => (
                      <div
                        key={b.id}
                        className="p-3 rounded-xl bg-gradient-to-r from-rose-50 to-gold-50/60 border border-rose-100"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-semibold text-brand-primary">#{idx + 1}</span>
                          <span className="text-[10px] text-brand-text-muted font-mono">{b.rfid}</span>
                        </div>
                        <div className="text-sm font-semibold text-brand-text mb-0.5">
                          {b.customerName}
                        </div>
                        <div className="text-[11px] text-brand-text-muted">
                          {dayjs(b.startTime).format("MM/DD HH:mm")} — {dayjs(b.endTime).format("MM/DD HH:mm")}
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              <div className="flex flex-col items-center justify-center py-6">
                <div className="w-20 h-20 rounded-full bg-brand-gradient flex items-center justify-center shadow-card animate-pulse-soft">
                  <Merge className="w-9 h-9 text-white" />
                </div>
                <div className="mt-3 text-sm font-semibold text-brand-primary">合并为</div>
                <ArrowRight className="w-5 h-5 text-gold-500 mt-1 lg:rotate-0 rotate-90" />
              </div>

              <div>
                <div className="text-xs font-semibold text-brand-text-muted mb-3 uppercase tracking-wider flex items-center gap-1">
                  <Link className="w-3.5 h-3.5" />
                  合并后区间预览
                </div>
                {(() => {
                  const sorted = [...selectedBlocks].sort((a, b) => dayjs(a.startTime).valueOf() - dayjs(b.startTime).valueOf());
                  const first = sorted[0];
                  const last = sorted[sorted.length - 1];
                  const totalHours = dayjs(last.endTime).diff(dayjs(first.startTime), "hour", true);
                  return (
                    <div className="p-5 rounded-2xl bg-gradient-to-br from-rose-100 via-rose-50 to-gold-50 border-2 border-rose-200">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-rose-400 to-rose-500 flex items-center justify-center">
                            <User className="w-4 h-4 text-white" />
                          </div>
                          <span className="text-base font-bold text-brand-text">
                            {first.customerName}
                          </span>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-rose-500 text-white text-[11px] font-bold">
                          已合并
                        </span>
                      </div>
                      <div className="h-10 rounded-lg bg-gradient-to-r from-rose-300 via-rose-400 to-rose-300 border border-rose-400 shadow-card mb-4 flex items-center justify-center gap-1.5">
                        <Link className="w-4 h-4 text-white" />
                        <span className="text-xs font-semibold text-white">
                          连续 {Math.round(totalHours)} 小时
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-center">
                        <div className="p-2.5 rounded-lg bg-white/70 border border-rose-100">
                          <div className="text-[10px] text-brand-text-muted mb-1">开始时间</div>
                          <div className="text-xs font-bold text-brand-text">
                            {dayjs(first.startTime).format("YYYY/MM/DD")}
                          </div>
                          <div className="text-[11px] text-gold-600 font-semibold">
                            {dayjs(first.startTime).format("HH:mm")}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white/70 border border-rose-100">
                          <div className="text-[10px] text-brand-text-muted mb-1">结束时间</div>
                          <div className="text-xs font-bold text-brand-text">
                            {dayjs(last.endTime).format("YYYY/MM/DD")}
                          </div>
                          <div className="text-[11px] text-gold-600 font-semibold">
                            {dayjs(last.endTime).format("HH:mm")}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            {mergeValidateError && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-semibold text-rose-700">无法执行合并</div>
                  <div className="text-xs text-rose-600 mt-1">{mergeValidateError}</div>
                </div>
              </div>
            )}

            {mergeBackendError && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-semibold text-rose-700">合并失败</div>
                  <div className="text-xs text-rose-600 mt-1">{mergeBackendError}</div>
                </div>
              </div>
            )}

            <div className="p-4 rounded-xl bg-gold-50 border border-gold-100">
              <div className="text-xs font-semibold text-gold-700 mb-1 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                合并说明
              </div>
              <ul className="text-xs text-gold-700/90 space-y-1 leading-relaxed">
                <li>· 合并后区间起止时间取最早开始与最晚结束，形成连续档期</li>
                <li>· 原占用区间的关联订单号将全部保留在新区间的 orderIds 中</li>
                <li>· 合并来源将标记为 merged，并记录原区间 ID 便于追溯</li>
                <li>· 合并操作可在「查看历史」中查看并回滚</li>
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
