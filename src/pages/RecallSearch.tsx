import { useState } from "react";
import {
  Search,
  Package,
  Users,
  AlertTriangle,
  Send,
  X,
  Phone,
  Calendar,
  Tag,
  Sparkles,
  ChevronRight,
  History,
} from "lucide-react";
import dayjs from "dayjs";
import { useNavigate } from "react-router-dom";
import { useStore } from "@/store/useStore";
import { useToast } from "@/hooks/useToast";
import EmptyState from "@/components/ui/EmptyState";
import type { RecallOrder, DressBatch } from "../../shared/types";

type DisplayStatus = "pending" | "notified" | "confirmed" | "returned" | "processed";

interface SearchResultType {
  batch: DressBatch | undefined;
  recall?: any;
  affectedOrders: RecallOrder[];
  affectedCustomers: number;
}

const statusConfig: Record<DisplayStatus, { label: string; className: string }> = {
  pending: { label: "待通知", className: "badge-default" },
  notified: { label: "已通知", className: "badge-info" },
  confirmed: { label: "已确认", className: "badge-warning" },
  returned: { label: "已收回", className: "badge-success" },
  processed: { label: "已处理", className: "badge-gold" },
};

const mapStatus = (s: RecallOrder["recallStatus"]): DisplayStatus => {
  if (s === "not_notified") return "pending";
  return s;
};

export default function RecallSearch() {
  const navigate = useNavigate();
  const toast = useToast();
  const { searchRecallByBatchNo, createRecall } = useStore();
  const [searchText, setSearchText] = useState("");
  const [searched, setSearched] = useState(false);
  const [searchResult, setSearchResult] = useState<SearchResultType | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [recallReason, setRecallReason] = useState("");
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSearch = async () => {
    if (!searchText.trim()) return;
    setSearched(true);
    setSearchError(null);
    setSearchResult(null);
    setLoading(true);
    try {
      const result = await searchRecallByBatchNo(searchText.trim());
      if (!result || !result.batch) {
        setSearchError("查不到结果");
        return;
      }
      setSearchResult(result);
      setSelectedOrders(result.affectedOrders.map((o) => o.orderId));
    } catch (err: any) {
      setSearchError(err.message || "查询失败");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAll = () => {
    if (!searchResult) return;
    if (selectedOrders.length === searchResult.affectedOrders.length) {
      setSelectedOrders([]);
    } else {
      setSelectedOrders(searchResult.affectedOrders.map((o) => o.orderId));
    }
  };

  const handleSelectOrder = (id: string) => {
    setSelectedOrders((prev) =>
      prev.includes(id) ? prev.filter((o) => o !== id) : [...prev, id]
    );
  };

  const handleSubmitRecall = async () => {
    if (!recallReason.trim()) return;
    if (selectedOrders.length === 0) return;
    if (!searchResult) return;
    try {
      setIsSubmitting(true);
      const affectedOrdersToCreate = searchResult.affectedOrders.filter((o) =>
        selectedOrders.includes(o.orderId)
      );
      const created = await createRecall({
        batchNo: searchText.trim(),
        reason: recallReason,
        affectedOrders: affectedOrdersToCreate,
      });
      if (created) {
        toast.success(
          "召回创建成功",
          `召回编号 ${created.id} 已创建，共 ${created.progress.total} 个订单`
        );
        navigate("/recalls/list");
      } else {
        toast.error("创建失败", "服务器未返回数据");
      }
    } catch (err: any) {
      toast.error("创建失败", err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayOrders = searchResult?.affectedOrders ?? [];
  const batch = searchResult?.batch;

  return (
    <div className="page-container bg-ivory-gradient min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="page-header">
          <div>
            <h1 className="page-title flex items-center gap-3">
              <Package className="w-8 h-8 text-brand-primary" />
              批号反查召回
            </h1>
            <p className="page-subtitle">
              输入生产批号查询受影响订单，一键发起批量召回
            </p>
          </div>
          <button
            onClick={() => navigate("/recalls/list")}
            className="btn-secondary flex items-center gap-2"
          >
            <History className="w-4 h-4" />
            召回记录
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="card p-8 mb-8">
          <div className="relative max-w-3xl mx-auto">
            <div className="relative">
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                placeholder="请输入生产批号，如：WL2026-0615-A003"
                className="w-full pl-6 pr-16 py-5 text-lg rounded-2xl border-2 border-rose-200 bg-white
                         focus:border-gold-400 focus:ring-4 focus:ring-gold-200/30
                         outline-none transition-all duration-300 placeholder:text-gray-400
                         shadow-card hover:shadow-card-hover"
              />
              <button
                onClick={handleSearch}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-12 h-12 rounded-xl
                         bg-brand-gradient text-white flex items-center justify-center
                         hover:shadow-card-hover hover:scale-105 transition-all duration-200
                         disabled:opacity-50"
                disabled={!searchText.trim() || loading}
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Search className="w-5 h-5" />
                )}
              </button>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 justify-center">
              <span className="text-sm text-brand-text-muted">快速搜索：</span>
              {["WL2026-0615-A003", "WL2026-0610-B007", "WL2026-0601-C012"].map(
                (b) => (
                  <button
                    key={b}
                    onClick={() => {
                      setSearchText(b);
                    }}
                    className="px-3 py-1 rounded-full text-xs font-medium bg-rose-50 text-brand-primary
                             hover:bg-rose-100 transition-colors border border-rose-100"
                  >
                    {b}
                  </button>
                )
              )}
            </div>
          </div>
        </div>

        {searched && searchError && (
          <EmptyState
            type="search"
            title="未找到批号"
            description="请检查输入是否正确"
            className="py-20"
          />
        )}

        {searched && searchResult && (
          <div className="animate-slide-up space-y-8">
            <div className="card overflow-hidden">
              <div className="bg-gradient-to-r from-rose-500 via-rose-400 to-rose-300 px-6 py-4 text-white">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-6 h-6" />
                  <span className="font-semibold">批次信息摘要</span>
                </div>
              </div>
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="lg:col-span-2">
                  <div className="flex items-start gap-3 mb-2">
                    <Tag className="w-5 h-5 text-brand-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-xs text-brand-text-muted">生产批号</div>
                      <div className="font-serif text-xl font-semibold text-brand-text">
                        {batch?.batchNo}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Sparkles className="w-5 h-5 text-gold-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-xs text-brand-text-muted">款式名称</div>
                      <div className="font-medium text-brand-text">
                        {batch?.style}
                      </div>
                    </div>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-brand-text-muted mb-1">生产数量</div>
                  <div className="text-2xl font-bold text-brand-primary">
                    {batch?.quantity ?? 0}
                    <span className="text-sm font-normal text-brand-text-muted ml-1">件</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-brand-text-muted mb-1">
                    受影响数量
                  </div>
                  <div className="text-2xl font-bold text-rose-600 flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    {searchResult.affectedCustomers}
                    <span className="text-sm font-normal text-brand-text-muted">
                      件/单
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-brand-text-muted mb-1">生产日期</div>
                  <div className="font-medium text-brand-text">
                    {dayjs(batch?.receivedDate).format("YYYY年MM月DD日")}
                  </div>
                </div>
                <div className="lg:col-span-2">
                  <div className="text-xs text-brand-text-muted mb-1">供应商</div>
                  <div className="font-medium text-brand-text">
                    {batch?.supplier}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-brand-text-muted mb-1">发现问题</div>
                  <div className="font-medium text-rose-600 text-sm">
                    {batch?.remark || "经检测该批次存在质量问题，建议召回处理"}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-4">
                <h2 className="font-serif text-xl font-semibold text-brand-text flex items-center gap-2">
                  <Users className="w-5 h-5 text-brand-primary" />
                  受影响订单
                </h2>
                <span className="badge badge-danger">
                  共 {displayOrders.length} 单
                </span>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={selectedOrders.length === displayOrders.length && displayOrders.length > 0}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded border-rose-300 text-brand-primary
                             focus:ring-gold-400 cursor-pointer"
                  />
                  全选
                </label>
                <span className="text-sm text-brand-text-muted">
                  已选 {selectedOrders.length} 单
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {displayOrders.map((order) => {
                const status = statusConfig[mapStatus(order.recallStatus)];
                const isSelected = selectedOrders.includes(order.orderId);
                return (
                  <div
                    key={order.orderId}
                    className={`card-hover p-5 cursor-pointer relative ${
                      isSelected ? "ring-2 ring-brand-primary ring-offset-2" : ""
                    }`}
                    onClick={() => handleSelectOrder(order.orderId)}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleSelectOrder(order.orderId)}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute top-4 right-4 w-4 h-4 rounded border-rose-300 text-brand-primary
                               focus:ring-gold-400 cursor-pointer z-10"
                    />
                    <div className="flex items-start justify-between mb-4 pr-6">
                      <div>
                        <div className="font-serif text-lg font-semibold text-brand-text">
                          {order.customerName}
                        </div>
                        <div className="text-xs text-brand-text-muted mt-0.5">
                          {order.orderId}
                        </div>
                      </div>
                      <span className={status.className}>{status.label}</span>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center gap-3 text-sm">
                        <Phone className="w-4 h-4 text-brand-primary flex-shrink-0" />
                        <span className="text-brand-text">{order.customerPhone}</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <Calendar className="w-4 h-4 text-gold-500 flex-shrink-0" />
                        <span className="text-brand-text">
                          婚期：{dayjs(order.weddingDate).format("YYYY-MM-DD")}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <Calendar className="w-4 h-4 text-brand-text-muted flex-shrink-0" />
                        <span className="text-brand-text-muted">
                          租期：{dayjs(order.rentalPeriod.start).format("MM/DD")} ~{" "}
                          {dayjs(order.rentalPeriod.end).format("MM/DD")}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-rose-50 space-y-1.5">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex items-center gap-3 text-sm">
                            <Tag className="w-4 h-4 text-gold-600 flex-shrink-0" />
                            <span className="font-mono text-xs text-gold-700 bg-gold-50 px-2 py-0.5 rounded">
                              {item.rfid}
                            </span>
                            <span className="text-xs text-brand-text-muted">
                              {item.size}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="sticky bottom-0 pt-6 pb-4">
              <div className="card p-4 flex items-center justify-between flex-wrap gap-4 shadow-card-hover">
                <div className="text-sm text-brand-text-muted">
                  已选择 <span className="font-semibold text-brand-primary">{selectedOrders.length}</span> 个订单待发起召回
                </div>
                <button
                  onClick={() => setShowModal(true)}
                  disabled={selectedOrders.length === 0}
                  className="btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4" />
                  一键发起批量召回
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="card w-full max-w-lg animate-slide-up">
            <div className="flex items-center justify-between p-6 border-b border-rose-50">
              <h3 className="font-serif text-xl font-semibold text-brand-text flex items-center gap-2">
                <Send className="w-5 h-5 text-brand-primary" />
                发起批量召回
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 rounded-xl hover:bg-rose-50 text-brand-text-muted transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-field-label">召回批次</label>
                </div>
                <div className="px-4 py-2.5 rounded-xl bg-rose-50 text-brand-primary font-medium">
                  {searchText.trim()}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-field-label">召回数量</label>
                </div>
                <div className="px-4 py-2.5 rounded-xl bg-gold-50 text-gold-700 font-medium">
                  {selectedOrders.length} 单 / {selectedOrders.length} 位客户
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-field-label">召回原因 <span className="text-rose-500">*</span></label>
                  <span className="text-xs text-brand-text-muted">
                    {recallReason.length}/500
                  </span>
                </div>
                <textarea
                  value={recallReason}
                  onChange={(e) =>
                    setRecallReason(e.target.value.slice(0, 500))
                  }
                  placeholder="请详细说明召回原因，如：面料色牢度检测不合格、刺绣工艺存在瑕疵等..."
                  rows={5}
                  className="input-field resize-none"
                />
                <p className="mt-2 text-xs text-brand-text-muted">
                  此原因将作为通知内容发送给客户，请务必描述清晰、措辞友好
                </p>
              </div>
            </div>
            <div className="p-6 border-t border-rose-50 flex items-center justify-end gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="btn-secondary"
                disabled={isSubmitting}
              >
                取消
              </button>
              <button
                onClick={handleSubmitRecall}
                disabled={!recallReason.trim() || isSubmitting || selectedOrders.length === 0}
                className="btn-primary flex items-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    提交中...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    确认发起
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
