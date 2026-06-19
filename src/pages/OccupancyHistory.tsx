import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import {
  ArrowLeft,
  Filter,
  Search,
  Calendar,
  User,
  Merge,
  Scissors,
  GitMerge,
  GitBranch,
  ChevronDown,
  ChevronUp,
  ArrowDown,
  ArrowUp,
  Link,
  Sparkles,
  Clock,
  Tag,
  FileText,
  Radio,
  RotateCcw,
  Eye,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import EmptyState from "@/components/ui/EmptyState";
import { useToast } from "@/hooks/useToast";
import useStore from "@/store/useStore";
import type { OccupancyAction, OccupancyBlock } from "../../shared/types";

type FilterType = "all" | "merge" | "split";

function blockSourceStyle(source: OccupancyBlock["source"]) {
  switch (source) {
    case "appointment":
      return {
        bar: "bg-gradient-to-r from-gold-200 to-gold-300 border-gold-300",
        label: "bg-gold-100 text-gold-700 border-gold-200",
        text: "预约",
      };
    case "merged":
      return {
        bar: "bg-gradient-to-r from-rose-300 to-rose-400 border-rose-400",
        label: "bg-rose-100 text-rose-700 border-rose-200",
        text: "已合并",
      };
    case "split_part":
      return {
        bar: "bg-gradient-to-r from-rose-100 to-rose-200/60 border-dashed border-rose-300",
        label: "bg-rose-50 text-rose-600 border border-rose-200",
        text: "已拆分",
      };
  }
}

function BlockTimelineMini({ blocks, direction }: { blocks: OccupancyBlock[]; direction: "up" | "down" }) {
  if (blocks.length === 0) return null;
  const allStart = dayjs(Math.min(...blocks.map((b) => dayjs(b.startTime).valueOf())));
  const allEnd = dayjs(Math.max(...blocks.map((b) => dayjs(b.endTime).valueOf())));
  const totalHours = Math.max(1, allEnd.diff(allStart, "hour", true));
  return (
    <div className="space-y-2">
      {blocks.map((b) => {
        const cfg = blockSourceStyle(b.source);
        const leftPct = Math.max(0, (dayjs(b.startTime).diff(allStart, "hour", true) / totalHours) * 100);
        const widthPct = Math.max(8, (dayjs(b.endTime).diff(dayjs(b.startTime), "hour", true) / totalHours) * 100);
        return (
          <div key={b.id} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="w-6 h-6 rounded-md bg-gradient-to-br from-rose-100 to-gold-100 flex items-center justify-center shrink-0">
                  <Radio className="w-3 h-3 text-brand-primary" />
                </span>
                <span className="text-[11px] font-mono text-brand-text-muted truncate">
                  {b.rfid}
                </span>
                <span className="text-xs font-semibold text-brand-text truncate">
                  {b.customerName}
                </span>
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-full text-[10px] font-bold border",
                    cfg.label
                  )}
                >
                  {cfg.text}
                </span>
              </div>
              <span className="text-[11px] text-brand-text-muted font-mono shrink-0 whitespace-nowrap">
                {dayjs(b.startTime).format("MM/DD HH:mm")} — {dayjs(b.endTime).format("MM/DD HH:mm")}
              </span>
            </div>
            <div className="relative h-7 rounded-lg bg-rose-50/50 border border-rose-100 overflow-hidden">
              <div
                className={cn(
                  "absolute top-1 bottom-1 rounded-md border transition-all",
                  cfg.bar
                )}
                style={{
                  left: `${leftPct}%`,
                  width: `${widthPct}%`,
                }}
              >
                <div className="w-full h-full flex items-center justify-center px-2 gap-1 min-w-0">
                  {b.source === "merged" && <Link className="w-3 h-3 text-white shrink-0" />}
                  {b.source === "split_part" && <Scissors className="w-3 h-3 text-rose-500 shrink-0" />}
                  <span className="text-[10px] font-semibold text-white/95 truncate shrink">
                    {dayjs(b.startTime).format("DD")}日 {Math.round(dayjs(b.endTime).diff(dayjs(b.startTime), "hour", true))}h
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
      <div className="flex items-center justify-end gap-1 pt-1">
        {direction === "down" ? (
          <ArrowDown className="w-3.5 h-3.5 text-rose-400" />
        ) : (
          <ArrowUp className="w-3.5 h-3.5 text-emerald-500" />
        )}
        <span className="text-[11px] font-semibold text-brand-text-muted">
          共 {blocks.length} 个占用区间
        </span>
      </div>
    </div>
  );
}

export default function OccupancyHistory() {
  const navigate = useNavigate();
  const toast = useToast();
  const { occupancyActions, loadOccupancyHistory, loading } = useStore();

  const [filterType, setFilterType] = useState<FilterType>("all");
  const [filterOperator, setFilterOperator] = useState<string>("全部操作人");
  const [searchKeyword, setSearchKeyword] = useState<string>("");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    loadOccupancyHistory();
  }, [loadOccupancyHistory]);

  const operatorList = useMemo(() => {
    const set = new Set(occupancyActions.map((a) => a.operator).filter(Boolean));
    return ["全部操作人", ...Array.from(set)];
  }, [occupancyActions]);

  const filteredActions = useMemo(() => {
    return occupancyActions
      .filter((a) => {
        if (filterType !== "all" && a.type !== filterType) return false;
        if (filterOperator !== "全部操作人" && a.operator !== filterOperator) return false;
        if (dateFrom && dayjs(a.timestamp).isBefore(dayjs(dateFrom), "day")) return false;
        if (dateTo && dayjs(a.timestamp).isAfter(dayjs(dateTo).add(1, "day"), "day")) return false;
        if (searchKeyword.trim()) {
          const kw = searchKeyword.trim().toLowerCase();
          const haystack = [
            a.operator,
            a.remark,
            a.id,
            ...a.beforeSnapshot.map((b) => `${b.rfid} ${b.customerName}`),
            ...a.afterSnapshot.map((b) => `${b.rfid} ${b.customerName}`),
          ].join(" ").toLowerCase();
          if (!haystack.includes(kw)) return false;
        }
        return true;
      })
      .sort((a, b) => dayjs(b.timestamp).valueOf() - dayjs(a.timestamp).valueOf());
  }, [occupancyActions, filterType, filterOperator, searchKeyword, dateFrom, dateTo]);

  const stats = useMemo(() => {
    return {
      total: occupancyActions.length,
      merge: occupancyActions.filter((a) => a.type === "merge").length,
      split: occupancyActions.filter((a) => a.type === "split").length,
    };
  }, [occupancyActions]);

  function clearFilters() {
    setFilterType("all");
    setFilterOperator("全部操作人");
    setSearchKeyword("");
    setDateFrom("");
    setDateTo("");
  }

  function toggleExpand(id: string) {
    setExpandedId((cur) => (cur === id ? null : id));
  }

  return (
    <div className="page-container max-w-[1400px] mx-auto">
      <div className="page-header">
        <div>
          <button
            onClick={() => navigate("/occupancy/overview")}
            className="mb-3 inline-flex items-center gap-1.5 text-sm text-brand-text-muted hover:text-brand-primary transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            返回占用概览
          </button>
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-5 h-5 text-gold-500 animate-pulse-soft" />
            <span className="text-sm text-gold-600 font-medium">
              操作审计追踪
            </span>
          </div>
          <h1 className="page-title">
            合并拆分历史
            <span className="ml-3 text-lg text-brand-text-muted font-normal">
              查看所有占用区间的合并与拆分操作记录
            </span>
          </h1>
        </div>

        <div className="flex items-center gap-6 flex-wrap">
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-rose-50 to-gold-50 border border-gold-100">
            <FileText className="w-4 h-4 text-brand-primary" />
            <span className="text-sm text-brand-text-muted">总记录</span>
            <span className="text-lg font-bold text-brand-primary">{stats.total}</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-100">
            <GitMerge className="w-4 h-4 text-emerald-600" />
            <span className="text-sm text-emerald-700/80">合并</span>
            <span className="text-lg font-bold text-emerald-600">{stats.merge}</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-50 border border-orange-100">
            <GitBranch className="w-4 h-4 text-orange-600" />
            <span className="text-sm text-orange-700/80">拆分</span>
            <span className="text-lg font-bold text-orange-600">{stats.split}</span>
          </div>
        </div>
      </div>

      <div className="card p-5 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <label className="text-field-label flex items-center gap-1">
              <Filter className="w-3.5 h-3.5 text-gold-500" />
              操作类型
            </label>
            <div className="relative">
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as FilterType)}
                className="select-field"
              >
                <option value="all">全部类型</option>
                <option value="merge">合并操作</option>
                <option value="split">拆分操作</option>
              </select>
              <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="text-field-label flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-gold-500" />
              起始日期
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="text-field-label flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-gold-500" />
              结束日期
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="text-field-label flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-gold-500" />
              操作人
            </label>
            <div className="relative">
              <select
                value={filterOperator}
                onChange={(e) => setFilterOperator(e.target.value)}
                className="select-field"
              >
                {operatorList.map((op) => (
                  <option key={op} value={op}>{op}</option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="text-field-label flex items-center gap-1">
              <Search className="w-3.5 h-3.5 text-gold-500" />
              关键词搜索
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="客户/RFID/备注..."
                className="input-field pl-10"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-rose-50 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center">
                <GitMerge className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="text-xs text-brand-text-muted">合并：多条相邻 → 单条连续</span>
            </div>
            <div className="w-px h-4 bg-rose-100 mx-2" />
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-orange-500 flex items-center justify-center">
                <GitBranch className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="text-xs text-brand-text-muted">拆分：单条 → 两条（上段保留，下段退订）</span>
            </div>
            {loading.occupancies && (
              <>
                <div className="w-px h-4 bg-rose-100 mx-2" />
                <div className="flex items-center gap-1.5 text-xs text-brand-primary">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  加载中...
                </div>
              </>
            )}
          </div>

          {(filterType !== "all" || filterOperator !== "全部操作人" || searchKeyword || dateFrom || dateTo) && (
            <button
              onClick={clearFilters}
              className="btn-ghost text-sm inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              重置筛选
            </button>
          )}
        </div>
      </div>

      {filteredActions.length === 0 && !loading.occupancies ? (
        <EmptyState
          type="search"
          title="未找到匹配的操作记录"
          description="尝试调整筛选条件或清空搜索关键词"
          action={{
            label: "重置筛选",
            onClick: clearFilters,
            icon: RotateCcw,
          }}
        />
      ) : (
        <div className="relative">
          <div className="absolute left-5 top-4 bottom-4 w-0.5 bg-gradient-to-b from-emerald-300 via-rose-200 to-orange-300 rounded-full" />

          <div className="space-y-5">
            {filteredActions.map((action) => {
              const isMerge = action.type === "merge";
              const expanded = expandedId === action.id;
              return (
                <div key={action.id} className="relative pl-14">
                  <div
                    className={cn(
                      "absolute left-0 top-5 w-10 h-10 rounded-full flex items-center justify-center shadow-card border-4 border-white z-10",
                      isMerge
                        ? "bg-gradient-to-br from-emerald-400 to-emerald-600"
                        : "bg-gradient-to-br from-orange-400 to-rose-500"
                    )}
                  >
                    {isMerge ? (
                      <GitMerge className="w-5 h-5 text-white" />
                    ) : (
                      <GitBranch className="w-5 h-5 text-white" />
                    )}
                  </div>

                  <div
                    className={cn(
                      "card p-5 border-2 transition-all duration-200 hover:shadow-card-hover",
                      isMerge ? "border-emerald-100" : "border-orange-100",
                      expanded && isMerge && "border-emerald-300",
                      expanded && !isMerge && "border-orange-300"
                    )}
                  >
                    <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-rose-100 via-gold-50 to-rose-100 flex items-center justify-center shrink-0 shadow-sm">
                          <span className="font-serif font-bold text-brand-primary text-lg">
                            {action.operator.replace(/^.*-/, "").charAt(0) || "管"}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="font-semibold text-brand-text">
                              {action.operator}
                            </span>
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold",
                                isMerge
                                  ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                                  : "bg-orange-100 text-orange-700 border border-orange-200"
                              )}
                            >
                              {isMerge ? (
                                <><Merge className="w-3 h-3" /> 合并操作</>
                              ) : (
                                <><Scissors className="w-3 h-3" /> 拆分操作</>
                              )}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gold-50 text-gold-700 text-[10px] font-semibold border border-gold-100">
                              <Tag className="w-2.5 h-2.5" />
                              {action.id}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-brand-text-muted">
                            <Clock className="w-3 h-3 text-gold-500" />
                            <span>{dayjs(action.timestamp).format("YYYY年MM月DD日 HH:mm:ss")}</span>
                            <span className="text-gray-300">·</span>
                            <User className="w-3 h-3 text-gold-500" />
                            <span>涉及 {action.beforeSnapshot[0]?.customerName || "未知"} 等 {new Set([...action.beforeSnapshot, ...action.afterSnapshot].map(b => b.customerName)).size} 位客户</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => {
                            toast.info("查看详情", `正在打开操作 ${action.id} 的详情页...`);
                          }}
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-brand-text-muted hover:bg-rose-50 hover:text-brand-primary transition-colors"
                          title="查看详情"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            toast.success("已申请回滚", `操作 ${action.id} 的回滚申请已提交审批`);
                          }}
                          className="btn-secondary !px-3 !py-1.5 text-xs inline-flex items-center gap-1"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          回滚
                        </button>
                        <button
                          onClick={() => toggleExpand(action.id)}
                          className={cn(
                            "w-9 h-9 rounded-lg flex items-center justify-center transition-colors",
                            expanded
                              ? "bg-brand-gradient text-white shadow-card"
                              : "text-brand-text-muted hover:bg-rose-50 hover:text-brand-primary"
                          )}
                        >
                          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {action.remark && (
                      <blockquote
                        className={cn(
                          "mb-4 p-4 rounded-2xl text-sm leading-relaxed flex items-start gap-3 border-l-4",
                          isMerge
                            ? "bg-emerald-50/80 border-emerald-400 text-emerald-900 border-r border-t border-b border-emerald-200"
                            : "bg-gradient-to-r from-orange-50 via-amber-50 to-orange-50 border-orange-400 text-orange-900 border-r border-t border-b border-orange-200 shadow-sm"
                        )}
                      >
                        <Sparkles className={cn("w-5 h-5 shrink-0 mt-0.5", isMerge ? "text-emerald-500" : "text-amber-500")} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className={cn(
                              "inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold",
                              isMerge
                                ? "bg-emerald-200 text-emerald-800"
                                : "bg-gradient-to-r from-amber-200 to-orange-200 text-orange-800"
                            )}>
                              {isMerge ? "📋 合并说明" : "📝 拆分备注 / 退款原因"}
                            </span>
                          </div>
                          <p className="whitespace-pre-wrap break-words font-medium">
                            {action.remark}
                          </p>
                        </div>
                      </blockquote>
                    )}

                    <div className={cn(
                      "grid grid-cols-1 lg:grid-cols-2 gap-4 pt-4 border-t transition-all",
                      isMerge ? "border-emerald-100" : "border-orange-100",
                      expanded ? "max-h-[2000px] opacity-100" : "max-h-60 opacity-90 overflow-hidden"
                    )}>
                      <div className={cn(
                        "p-4 rounded-xl",
                        isMerge ? "bg-emerald-50/60 border border-emerald-100" : "bg-orange-50/60 border border-orange-100"
                      )}>
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <div className={cn(
                              "w-7 h-7 rounded-lg flex items-center justify-center",
                              isMerge ? "bg-emerald-200 text-emerald-700" : "bg-orange-200 text-orange-700"
                            )}>
                              {isMerge ? <GitMerge className="w-3.5 h-3.5" /> : <GitBranch className="w-3.5 h-3.5" />}
                            </div>
                            <span className={cn(
                              "text-sm font-bold",
                              isMerge ? "text-emerald-700" : "text-orange-700"
                            )}>
                              变更前
                            </span>
                          </div>
                          <span className={cn(
                            "text-[11px] px-2 py-0.5 rounded-full font-semibold",
                            isMerge ? "bg-emerald-100 text-emerald-600" : "bg-orange-100 text-orange-600"
                          )}>
                            {action.beforeSnapshot.length} 段
                          </span>
                        </div>
                        <BlockTimelineMini blocks={action.beforeSnapshot} direction="down" />
                      </div>

                      <div className={cn(
                        "p-4 rounded-xl relative",
                        isMerge ? "bg-gradient-to-br from-emerald-100/50 via-emerald-50 to-gold-50/50 border-2 border-emerald-300" : "bg-gradient-to-br from-orange-100/50 via-rose-50 to-rose-50/50 border-2 border-orange-300"
                      )}>
                        <div className={cn(
                          "absolute -top-2.5 left-4 px-2 py-0.5 rounded-full text-[10px] font-bold shadow-sm",
                          isMerge ? "bg-emerald-500 text-white" : "bg-orange-500 text-white"
                        )}>
                          ✓ 变更结果
                        </div>
                        <div className="flex items-center justify-between mb-3 mt-1">
                          <div className="flex items-center gap-2">
                            <div className={cn(
                              "w-7 h-7 rounded-lg flex items-center justify-center",
                              isMerge ? "bg-emerald-500 text-white" : "bg-orange-500 text-white"
                            )}>
                              <Sparkles className="w-3.5 h-3.5" />
                            </div>
                            <span className={cn(
                              "text-sm font-bold",
                              isMerge ? "text-emerald-800" : "text-orange-800"
                            )}>
                              变更后
                            </span>
                          </div>
                          <span className={cn(
                            "text-[11px] px-2 py-0.5 rounded-full font-semibold",
                            isMerge ? "bg-emerald-200 text-emerald-700" : "bg-orange-200 text-orange-700"
                          )}>
                            {action.afterSnapshot.length} 段
                          </span>
                        </div>
                        <BlockTimelineMini blocks={action.afterSnapshot} direction="up" />
                      </div>
                    </div>

                    {!expanded && (
                      <div className="mt-2 text-center">
                        <button
                          onClick={() => toggleExpand(action.id)}
                          className={cn(
                            "text-xs font-semibold inline-flex items-center gap-1 transition-colors",
                            isMerge ? "text-emerald-600 hover:text-emerald-700" : "text-orange-600 hover:text-orange-700"
                          )}
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                          展开变更对比详情
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-8 flex items-center justify-between px-2 flex-wrap gap-3">
        <div className="text-xs text-brand-text-muted">
          共 <span className="font-bold text-brand-primary">{filteredActions.length}</span> 条操作记录
        </div>
        <div className="flex items-center gap-2">
          <button className="w-8 h-8 rounded-lg border border-rose-100 text-brand-text-muted flex items-center justify-center hover:bg-rose-50 hover:text-brand-primary transition-colors text-xs font-bold">
            1
          </button>
          <button className="w-8 h-8 rounded-lg border border-rose-100 text-brand-text-muted flex items-center justify-center hover:bg-rose-50 hover:text-brand-primary transition-colors text-xs font-bold">
            2
          </button>
          <button className="w-8 h-8 rounded-lg border border-rose-100 text-brand-text-muted flex items-center justify-center hover:bg-rose-50 hover:text-brand-primary transition-colors text-xs font-bold">
            3
          </button>
          <span className="text-xs text-brand-text-muted px-1">...</span>
          <button className="w-8 h-8 rounded-lg bg-brand-gradient text-white flex items-center justify-center shadow-card text-xs font-bold">
            →
          </button>
        </div>
      </div>
    </div>
  );
}
