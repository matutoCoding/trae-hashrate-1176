import { useState, useMemo, useEffect } from "react";
import {
  ArrowLeft,
  Bell,
  CheckCircle,
  PackageCheck,
  Sparkles,
  Clock,
  Phone,
  Calendar,
  Tag,
  MessageSquare,
  Send,
  User,
  FileText,
  TrendingUp,
  AlertCircle,
  ChevronRight,
  X,
} from "lucide-react";
import dayjs from "dayjs";
import { useNavigate, useParams } from "react-router-dom";
import { useStore } from "@/store/useStore";
import { useToast } from "@/hooks/useToast";
import type { RecallOrder, Recall, CommLogEntry } from "../../shared/types";

type TabKey = "all" | "not_notified" | "notified" | "confirmed" | "returned" | "processed";
type CustomerStatus = "pending" | "notified" | "confirmed" | "returned" | "processed";

const statusTabs: { key: TabKey; label: string; color: string }[] = [
  { key: "all", label: "全部", color: "text-brand-text" },
  { key: "not_notified", label: "未通知", color: "text-gray-600" },
  { key: "notified", label: "已通知", color: "text-indigo-600" },
  { key: "confirmed", label: "已确认", color: "text-amber-600" },
  { key: "returned", label: "已收回", color: "text-green-600" },
  { key: "processed", label: "已处理", color: "text-gold-700" },
];

const statusConfig: Record<CustomerStatus, { label: string; className: string; nextAction: string; nextStatus: RecallOrder["recallStatus"] }> = {
  pending: { label: "未通知", className: "badge-default", nextAction: "标记已通知", nextStatus: "notified" },
  notified: { label: "已通知", className: "badge-info", nextAction: "标记已确认", nextStatus: "confirmed" },
  confirmed: { label: "已确认", className: "badge-warning", nextAction: "标记已收回", nextStatus: "returned" },
  returned: { label: "已收回", className: "badge-success", nextAction: "标记已处理", nextStatus: "processed" },
  processed: { label: "已处理", className: "badge-gold", nextAction: "已完成", nextStatus: "processed" },
};

const mapRecallStatusToDisplay = (s: RecallOrder["recallStatus"]): CustomerStatus => {
  if (s === "not_notified") return "pending";
  return s;
};

const steps = [
  { key: "notified", label: "通知中", icon: Bell, desc: "已向客户发送召回通知" },
  { key: "confirmed", label: "已确认", icon: CheckCircle, desc: "客户确认收到并同意召回" },
  { key: "returned", label: "已收回", icon: PackageCheck, desc: "礼服已收回入库" },
  { key: "processed", label: "已处理", icon: Sparkles, desc: "后续事宜处理完毕" },
] as const;

const typeConfig: Record<string, { label: string; icon: string; className: string; dotColor: string }> = {
  system: { label: "系统", icon: "⚙️", className: "bg-gray-100 text-gray-700", dotColor: "bg-gray-400" },
  phone: { label: "电话", icon: "📞", className: "bg-blue-100 text-blue-700", dotColor: "bg-blue-500" },
  sms: { label: "短信", icon: "💬", className: "bg-indigo-100 text-indigo-700", dotColor: "bg-indigo-500" },
  wechat: { label: "微信", icon: "💚", className: "bg-green-100 text-green-700", dotColor: "bg-green-500" },
  email: { label: "邮件", icon: "📧", className: "bg-amber-100 text-amber-700", dotColor: "bg-amber-500" },
};

const extractNameParts = (fullName: string) => {
  const parts = fullName.split("&").map((s) => s.trim());
  const groomName = parts[0] || fullName;
  const brideName = parts[1] || fullName;
  return { groomName, brideName };
};

export default function RecallDetail() {
  const navigate = useNavigate();
  const toast = useToast();
  const { id } = useParams<{ id: string }>();
  const { recalls, loadRecallById, updateRecallOrderStatus, loading } = useStore();

  const [activeTab, setActiveTab] = useState<TabKey>("all");
  const [showCommModal, setShowCommModal] = useState(false);
  const [commType, setCommType] = useState<CommLogEntry["method"]>("phone");
  const [commContent, setCommContent] = useState("");
  const [commResult, setCommResult] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<RecallOrder | null>(null);

  const activeRecall: Recall | undefined = useMemo(
    () => recalls.find((r) => r.id === id),
    [recalls, id]
  );

  const customers: RecallOrder[] = activeRecall?.affectedOrders ?? [];

  useEffect(() => {
    if (id) {
      loadRecallById(id);
    }
  }, [id, loadRecallById]);

  const filteredCustomers = useMemo(() => {
    if (activeTab === "all") return customers;
    return customers.filter((c) => c.recallStatus === activeTab);
  }, [customers, activeTab]);

  const progressCounts = useMemo(() => {
    const counts = { pending: 0, notified: 0, confirmed: 0, returned: 0, processed: 0 };
    customers.forEach((c) => {
      const d = mapRecallStatusToDisplay(c.recallStatus);
      counts[d]++;
    });
    return counts;
  }, [customers]);

  const handleStatusUpdate = async (recallId: string, orderId: string, currentStatus: CustomerStatus) => {
    try {
      const nextStatus = statusConfig[currentStatus].nextStatus;
      const result = await updateRecallOrderStatus(recallId, orderId, nextStatus);
      if (result) {
        toast.success("状态已更新");
      } else {
        toast.error("更新失败", "服务器未返回数据");
      }
    } catch (err: any) {
      toast.error("更新失败", err.message);
    }
  };

  const stepIndex = useMemo(() => {
    if (!activeRecall) return 0;
    const total = activeRecall.progress.total;
    if (total === 0) return 0;
    if (activeRecall.progress.processed === total) return 4;
    if (activeRecall.progress.returned > 0) return 3;
    if (activeRecall.progress.confirmed > 0) return 2;
    if (activeRecall.progress.notified > 0) return 1;
    return 0;
  }, [activeRecall]);

  if (!activeRecall) {
    return (
      <div className="page-container bg-ivory-gradient min-h-screen">
        <div className="max-w-7xl mx-auto py-20 flex flex-col items-center justify-center">
          {loading.recalls ? (
            <>
              <div className="w-10 h-10 border-4 border-rose-200 border-t-brand-primary rounded-full animate-spin mb-4" />
              <p className="text-brand-text-muted">加载中...</p>
            </>
          ) : (
            <>
              <FileText className="w-16 h-16 text-gray-300 mb-4" />
              <p className="text-brand-text-muted mb-4">未找到该召回记录</p>
              <button onClick={() => navigate("/recalls/list")} className="btn-primary">
                返回列表
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  const total = activeRecall.progress.total;

  return (
    <div className="page-container bg-ivory-gradient min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <button
            onClick={() => navigate("/recalls/list")}
            className="inline-flex items-center gap-2 text-brand-text-muted hover:text-brand-primary transition-colors text-sm mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            返回召回列表
          </button>
          <div className="page-header !mb-0">
            <div>
              <h1 className="page-title flex items-center gap-3">
                <FileText className="w-8 h-8 text-brand-primary" />
                召回任务详情
              </h1>
              <div className="flex items-center gap-3 mt-2 text-sm text-brand-text-muted flex-wrap">
                <span className="font-mono bg-rose-50 text-brand-primary px-2 py-0.5 rounded">
                  {activeRecall.id}
                </span>
                <span>批号：</span>
                <span className="font-mono bg-gold-50 text-gold-700 px-2 py-0.5 rounded">
                  {activeRecall.batchNo}
                </span>
                <span>创建于 {dayjs(activeRecall.createdAt).format("YYYY-MM-DD HH:mm")}</span>
              </div>
            </div>
            <button
              onClick={() => setShowCommModal(true)}
              className="btn-primary flex items-center gap-2"
            >
              <MessageSquare className="w-4 h-4" />
              添加沟通记录
            </button>
          </div>
        </div>

        <div className="card mb-6 overflow-hidden">
          <div className="bg-gradient-to-r from-rose-50 via-rose-50/50 to-transparent px-6 py-4 border-b border-rose-100">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-rose-500 mt-0.5 flex-shrink-0" />
              <div>
                <div className="text-xs text-brand-text-muted mb-1">召回原因</div>
                <div className="font-medium text-brand-text">{activeRecall.reason}</div>
              </div>
            </div>
          </div>
          <div className="p-6">
            <div className="flex items-center justify-between mb-8">
              {steps.map((step, idx) => {
                const Icon = step.icon;
                const isDone = idx + 1 <= stepIndex;
                const isActive = idx + 1 === stepIndex;
                const count =
                  step.key === "notified"
                    ? activeRecall.progress.notified
                    : step.key === "confirmed"
                    ? activeRecall.progress.confirmed
                    : step.key === "returned"
                    ? activeRecall.progress.returned
                    : activeRecall.progress.processed;
                return (
                  <div key={step.key} className="flex-1 flex items-center">
                    <div className="flex flex-col items-center relative z-10">
                      <div
                        className={`${
                          isDone
                            ? "step-done"
                            : isActive
                            ? "step-active animate-pulse-soft"
                            : "step-pending"
                        }`}
                      >
                        {isDone ? <Icon className="w-4 h-4" /> : idx + 1}
                      </div>
                      <div className="mt-2 text-center">
                        <div
                          className={`text-sm font-medium ${
                            isDone || isActive ? "text-brand-text" : "text-brand-text-muted"
                          }`}
                        >
                          {step.label}
                        </div>
                        <div className="text-xs text-brand-text-muted mt-0.5">
                          {count}/{total}
                        </div>
                      </div>
                    </div>
                    {idx < steps.length - 1 && (
                      <div className="flex-1 h-1 mx-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-700 ${
                            idx + 1 < stepIndex
                              ? "bg-gold-400 w-full"
                              : "bg-gray-200 w-full"
                          }`}
                          style={{
                            background:
                              idx + 1 < stepIndex
                                ? "linear-gradient(90deg, #c9a961, #efd186)"
                                : undefined,
                          }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-rose-50 rounded-xl p-4 text-center">
                <TrendingUp className="w-5 h-5 text-rose-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-brand-primary font-serif">
                  {total}
                </div>
                <div className="text-xs text-brand-text-muted">总客户数</div>
              </div>
              <div className="bg-gray-50 rounded-xl p-4 text-center">
                <Clock className="w-5 h-5 text-gray-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-gray-700 font-serif">
                  {progressCounts.pending}
                </div>
                <div className="text-xs text-brand-text-muted">待通知</div>
              </div>
              <div className="bg-indigo-50 rounded-xl p-4 text-center">
                <Bell className="w-5 h-5 text-indigo-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-indigo-700 font-serif">
                  {progressCounts.notified + progressCounts.confirmed}
                </div>
                <div className="text-xs text-brand-text-muted">已通知/确认</div>
              </div>
              <div className="bg-green-50 rounded-xl p-4 text-center">
                <PackageCheck className="w-5 h-5 text-green-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-green-700 font-serif">
                  {progressCounts.returned}
                </div>
                <div className="text-xs text-brand-text-muted">已收回</div>
              </div>
              <div className="bg-gold-50 rounded-xl p-4 text-center">
                <Sparkles className="w-5 h-5 text-gold-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-gold-700 font-serif">
                  {progressCounts.processed}
                </div>
                <div className="text-xs text-brand-text-muted">已处理完成</div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 space-y-6">
            <div className="card p-4">
              <div className="flex items-center gap-2 mb-4 overflow-x-auto scrollbar-thin pb-2">
                {statusTabs.map((tab) => {
                  let count = 0;
                  if (tab.key === "all") {
                    count = customers.length;
                  } else {
                    const display = mapRecallStatusToDisplay(tab.key as RecallOrder["recallStatus"]);
                    count = progressCounts[display];
                  }
                  return (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                        activeTab === tab.key
                          ? "bg-brand-gradient text-white shadow-card"
                          : "bg-rose-50/50 text-brand-text-muted hover:bg-rose-100 hover:text-brand-primary"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`text-xs px-1.5 py-0.5 rounded-full ${
                          activeTab === tab.key
                            ? "bg-white/20 text-white"
                            : "bg-white text-brand-text-muted"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-3">
                {filteredCustomers.map((order) => {
                  const displayStatus = mapRecallStatusToDisplay(order.recallStatus);
                  const status = statusConfig[displayStatus];
                  const { groomName, brideName } = extractNameParts(order.customerName);
                  const deposit = 2000;
                  const rentalFee = 6880;
                  return (
                    <div
                      key={order.orderId}
                      className="p-5 rounded-2xl border border-rose-100 hover:border-gold-300 hover:shadow-card-hover transition-all duration-200"
                    >
                      <div className="flex items-start justify-between mb-4 flex-wrap gap-4">
                        <div>
                          <div className="flex items-center gap-3 flex-wrap">
                            <h3 className="font-serif text-lg font-semibold text-brand-text">
                              {order.customerName}
                            </h3>
                            <span className={status.className}>{status.label}</span>
                          </div>
                          <div className="text-xs text-brand-text-muted mt-1">
                            订单号：{order.orderId}
                          </div>
                        </div>
                        {displayStatus !== "processed" && (
                          <button
                            onClick={() => handleStatusUpdate(activeRecall.id, order.orderId, displayStatus)}
                            className="btn-primary text-sm py-2 px-4 flex items-center gap-2"
                          >
                            <ChevronRight className="w-4 h-4" />
                            {status.nextAction}
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2.5">
                          <div className="text-xs font-semibold text-brand-text-muted uppercase tracking-wider mb-2">
                            联系方式
                          </div>
                          <div className="flex items-center gap-3 text-sm">
                            <Phone className="w-4 h-4 text-brand-primary flex-shrink-0" />
                            <span className="text-brand-text">{order.customerPhone}</span>
                          </div>
                          <div className="flex items-center gap-3 text-sm">
                            <User className="w-4 h-4 text-brand-text-muted flex-shrink-0" />
                            <span className="text-brand-text-muted">
                              新郎：{groomName} / 新娘：{brideName}
                            </span>
                          </div>
                        </div>
                        <div className="space-y-2.5">
                          <div className="text-xs font-semibold text-brand-text-muted uppercase tracking-wider mb-2">
                            租赁信息
                          </div>
                          <div className="flex items-center gap-3 text-sm">
                            <Calendar className="w-4 h-4 text-gold-500 flex-shrink-0" />
                            <span className="text-brand-text">
                              婚期 {dayjs(order.weddingDate).format("MM/DD")}
                              <span className="text-brand-text-muted text-xs ml-2">
                                租期 {dayjs(order.rentalPeriod.start).format("MM/DD")} ~{" "}
                                {dayjs(order.rentalPeriod.end).format("MM/DD")}
                              </span>
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-sm flex-wrap">
                            <Tag className="w-4 h-4 text-gold-600 flex-shrink-0" />
                            {order.items.map((item, idx) => (
                              <span
                                key={idx}
                                className="font-mono text-xs text-gold-700 bg-gold-50 px-2 py-0.5 rounded"
                              >
                                {item.rfid}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-4 border-t border-rose-50 flex items-center justify-between flex-wrap gap-3">
                        <div className="flex items-center gap-4 text-xs text-brand-text-muted">
                          <span>租金：¥{rentalFee.toLocaleString()}</span>
                          <span>押金：¥{deposit.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSelectedOrder(order)}
                            className="btn-ghost text-xs py-1.5 flex items-center gap-1"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            沟通记录
                          </button>
                          <button className="btn-ghost text-xs py-1.5 flex items-center gap-1">
                            <FileText className="w-3.5 h-3.5" />
                            订单详情
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {filteredCustomers.length === 0 && (
                  <div className="py-12 text-center text-brand-text-muted">
                    <User className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p>暂无该状态的客户</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="card overflow-hidden">
              <div className="bg-gradient-to-r from-gold-100 to-rose-100 px-5 py-4">
                <h3 className="font-serif text-lg font-semibold text-brand-text flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-brand-primary" />
                  沟通记录时间线
                </h3>
              </div>
              <div className="p-5">
                <div className="relative">
                  <div className="absolute left-1.5 top-2 bottom-2 w-0.5 bg-gradient-to-b from-rose-200 via-gold-200 to-rose-100" />
                  <div className="space-y-5">
                    {customers.flatMap((o) => o.communicationLog).length > 0 ? (
                      customers
                        .flatMap((o) => o.communicationLog)
                        .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
                        .map((record) => {
                          const cfg = typeConfig[record.method] || typeConfig.system;
                          return (
                            <div key={record.id} className="relative pl-7">
                              <div
                                className={`timeline-dot ${cfg.dotColor} ring-4 ring-white`}
                              />
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <span
                                  className={`text-xs px-2 py-0.5 rounded-full font-medium ${cfg.className}`}
                                >
                                  {cfg.icon} {cfg.label}
                                </span>
                                <span className="text-xs text-brand-text-muted">
                                  {dayjs(record.timestamp).format("MM/DD HH:mm")}
                                </span>
                              </div>
                              <div className="text-xs text-brand-text-muted mb-0.5">
                                {record.operator}
                              </div>
                              <div className="text-sm text-brand-text leading-relaxed">
                                {record.content}
                              </div>
                            </div>
                          );
                        })
                    ) : (
                      <div className="relative pl-7 py-4 text-center text-brand-text-muted text-sm">
                        暂无沟通记录
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showCommModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="card w-full max-w-xl animate-slide-up">
            <div className="flex items-center justify-between p-5 border-b border-rose-50">
              <h3 className="font-serif text-xl font-semibold text-brand-text flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-brand-primary" />
                添加沟通记录
              </h3>
              <button
                onClick={() => setShowCommModal(false)}
                className="p-2 rounded-xl hover:bg-rose-50 text-brand-text-muted transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-5">
              <div>
                <label className="text-field-label">沟通方式</label>
                <div className="grid grid-cols-5 gap-2">
                  {[
                    { key: "phone" as const, label: "电话", icon: "📞" },
                    { key: "sms" as const, label: "短信", icon: "💬" },
                    { key: "wechat" as const, label: "微信", icon: "💚" },
                    { key: "email" as const, label: "邮件", icon: "📧" },
                  ].map((t) => (
                    <button
                      key={t.key}
                      onClick={() => setCommType(t.key)}
                      className={`py-2 px-1 rounded-xl text-xs font-medium transition-all ${
                        commType === t.key
                          ? "bg-brand-gradient text-white shadow-card"
                          : "bg-rose-50 text-brand-text-muted hover:bg-rose-100"
                      }`}
                    >
                      <div className="text-lg mb-0.5">{t.icon}</div>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-field-label">沟通内容 <span className="text-rose-500">*</span></label>
                <textarea
                  value={commContent}
                  onChange={(e) => setCommContent(e.target.value)}
                  rows={4}
                  placeholder="请记录沟通的详细内容..."
                  className="input-field resize-none"
                />
              </div>
              <div>
                <label className="text-field-label">沟通结果 / 客户反馈</label>
                <textarea
                  value={commResult}
                  onChange={(e) => setCommResult(e.target.value)}
                  rows={3}
                  placeholder="可选：记录沟通结果、客户答复、预约事项等..."
                  className="input-field resize-none"
                />
              </div>
            </div>
            <div className="p-5 border-t border-rose-50 flex items-center justify-end gap-3">
              <button onClick={() => setShowCommModal(false)} className="btn-secondary">
                取消
              </button>
              <button
                disabled={!commContent.trim()}
                className="btn-primary flex items-center gap-2 disabled:opacity-50"
                onClick={() => {
                  toast.success("沟通记录已添加");
                  setCommContent("");
                  setCommResult("");
                  setShowCommModal(false);
                }}
              >
                <Send className="w-4 h-4" />
                保存记录
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedOrder && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="card w-full max-w-lg animate-slide-up max-h-[80vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-rose-50 flex-shrink-0">
              <div>
                <h3 className="font-serif text-xl font-semibold text-brand-text">
                  {selectedOrder.customerName} 的沟通记录
                </h3>
                <div className="text-xs text-brand-text-muted mt-0.5">
                  {selectedOrder.customerPhone} · {selectedOrder.orderId}
                </div>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-2 rounded-xl hover:bg-rose-50 text-brand-text-muted transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto scrollbar-thin flex-1">
              <div className="relative">
                <div className="absolute left-1.5 top-2 bottom-2 w-0.5 bg-gradient-to-b from-rose-200 to-rose-100" />
                <div className="space-y-5">
                  {selectedOrder.communicationLog.length > 0 ? (
                    selectedOrder.communicationLog
                      .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
                      .map((record) => {
                        const cfg = typeConfig[record.method] || typeConfig.system;
                        return (
                          <div key={record.id} className="relative pl-7">
                            <div
                              className={`timeline-dot ${cfg.dotColor} ring-4 ring-white`}
                            />
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <span
                                className={`text-xs px-2 py-0.5 rounded-full font-medium ${cfg.className}`}
                              >
                                {cfg.icon} {cfg.label}
                              </span>
                              <span className="text-xs text-brand-text-muted">
                                {dayjs(record.timestamp).format("MM/DD HH:mm")}
                              </span>
                            </div>
                            <div className="text-xs text-brand-text-muted mb-0.5">
                              {record.operator}
                            </div>
                            <div className="text-sm text-brand-text">{record.content}</div>
                          </div>
                        );
                      })
                  ) : (
                    <div className="relative pl-7 py-8 text-center text-brand-text-muted text-sm">
                      暂无沟通记录
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
