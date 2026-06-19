import { useState, useMemo } from "react";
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

type CustomerStatus = "pending" | "notified" | "confirmed" | "returned" | "processed";

interface CustomerItem {
  id: string;
  coupleName: string;
  groomName: string;
  brideName: string;
  phone: string;
  backupPhone: string;
  weddingDate: string;
  rentalStart: string;
  rentalEnd: string;
  rfid: string;
  dressName: string;
  orderNo: string;
  status: CustomerStatus;
  deposit: number;
  rentalFee: number;
}

interface CommunicationRecord {
  id: string;
  time: string;
  operator: string;
  type: "system" | "phone" | "sms" | "wechat" | "email";
  content: string;
  result?: string;
}

const statusTabs: { key: CustomerStatus | "all"; label: string; color: string }[] = [
  { key: "all", label: "全部", color: "text-brand-text" },
  { key: "pending", label: "未通知", color: "text-gray-600" },
  { key: "notified", label: "已通知", color: "text-indigo-600" },
  { key: "confirmed", label: "已确认", color: "text-amber-600" },
  { key: "returned", label: "已收回", color: "text-green-600" },
  { key: "processed", label: "已处理", color: "text-gold-700" },
];

const statusConfig: Record<CustomerStatus, { label: string; className: string; nextAction: string }> = {
  pending: { label: "未通知", className: "badge-default", nextAction: "标记已通知" },
  notified: { label: "已通知", className: "badge-info", nextAction: "标记已确认" },
  confirmed: { label: "已确认", className: "badge-warning", nextAction: "标记已收回" },
  returned: { label: "已收回", className: "badge-success", nextAction: "标记已处理" },
  processed: { label: "已处理", className: "badge-gold", nextAction: "已完成" },
};

const steps = [
  { key: "notified", label: "通知中", icon: Bell, desc: "已向客户发送召回通知" },
  { key: "confirmed", label: "已确认", icon: CheckCircle, desc: "客户确认收到并同意召回" },
  { key: "returned", label: "已收回", icon: PackageCheck, desc: "礼服已收回入库" },
  { key: "processed", label: "已处理", icon: Sparkles, desc: "后续事宜处理完毕" },
] as const;

const mockCustomers: CustomerItem[] = [
  {
    id: "1",
    coupleName: "张明 & 李婷",
    groomName: "张明",
    brideName: "李婷",
    phone: "138****5678",
    backupPhone: "139****1234",
    weddingDate: "2026-07-18",
    rentalStart: "2026-07-16",
    rentalEnd: "2026-07-20",
    rfid: "RF-20260718-0012",
    dressName: "塞纳河畔·抹胸拖尾主纱",
    orderNo: "DD20260520001",
    status: "pending",
    deposit: 2000,
    rentalFee: 6880,
  },
  {
    id: "2",
    coupleName: "王浩 & 陈雪",
    groomName: "王浩",
    brideName: "陈雪",
    phone: "139****2345",
    backupPhone: "-",
    weddingDate: "2026-07-25",
    rentalStart: "2026-07-23",
    rentalEnd: "2026-07-27",
    rfid: "RF-20260725-0034",
    dressName: "塞纳河畔·抹胸拖尾主纱",
    orderNo: "DD20260518015",
    status: "notified",
    deposit: 2000,
    rentalFee: 6880,
  },
  {
    id: "3",
    coupleName: "刘阳 & 赵悦",
    groomName: "刘阳",
    brideName: "赵悦",
    phone: "137****8901",
    backupPhone: "136****5678",
    weddingDate: "2026-08-02",
    rentalStart: "2026-07-31",
    rentalEnd: "2026-08-04",
    rfid: "RF-20260802-0056",
    dressName: "塞纳河畔·抹胸拖尾主纱",
    orderNo: "DD20260601023",
    status: "pending",
    deposit: 2500,
    rentalFee: 7280,
  },
  {
    id: "4",
    coupleName: "周凯 & 吴思",
    groomName: "周凯",
    brideName: "吴思",
    phone: "136****4567",
    backupPhone: "-",
    weddingDate: "2026-08-08",
    rentalStart: "2026-08-06",
    rentalEnd: "2026-08-10",
    rfid: "RF-20260808-0078",
    dressName: "塞纳河畔·抹胸拖尾主纱",
    orderNo: "DD20260610045",
    status: "confirmed",
    deposit: 2000,
    rentalFee: 6880,
  },
  {
    id: "5",
    coupleName: "郑伟 & 孙丽",
    groomName: "郑伟",
    brideName: "孙丽",
    phone: "135****1234",
    backupPhone: "134****9876",
    weddingDate: "2026-08-15",
    rentalStart: "2026-08-13",
    rentalEnd: "2026-08-17",
    rfid: "RF-20260815-0090",
    dressName: "塞纳河畔·抹胸拖尾主纱",
    orderNo: "DD20260615067",
    status: "pending",
    deposit: 3000,
    rentalFee: 8880,
  },
  {
    id: "6",
    coupleName: "黄磊 & 朱琳",
    groomName: "黄磊",
    brideName: "朱琳",
    phone: "134****7890",
    backupPhone: "-",
    weddingDate: "2026-08-20",
    rentalStart: "2026-08-18",
    rentalEnd: "2026-08-22",
    rfid: "RF-20260820-0112",
    dressName: "塞纳河畔·抹胸拖尾主纱",
    orderNo: "DD20260620089",
    status: "returned",
    deposit: 2000,
    rentalFee: 6880,
  },
  {
    id: "7",
    coupleName: "何俊 & 林芳",
    groomName: "何俊",
    brideName: "林芳",
    phone: "133****3456",
    backupPhone: "132****6543",
    weddingDate: "2026-08-28",
    rentalStart: "2026-08-26",
    rentalEnd: "2026-08-30",
    rfid: "RF-20260828-0134",
    dressName: "塞纳河畔·抹胸拖尾主纱",
    orderNo: "DD20260625101",
    status: "pending",
    deposit: 2500,
    rentalFee: 7580,
  },
  {
    id: "8",
    coupleName: "马超 & 黄蓉",
    groomName: "马超",
    brideName: "黄蓉",
    phone: "132****6789",
    backupPhone: "-",
    weddingDate: "2026-09-05",
    rentalStart: "2026-09-03",
    rentalEnd: "2026-09-07",
    rfid: "RF-20260905-0156",
    dressName: "塞纳河畔·抹胸拖尾主纱",
    orderNo: "DD20260630123",
    status: "processed",
    deposit: 2000,
    rentalFee: 6880,
  },
];

const mockCommunications: CommunicationRecord[] = [
  {
    id: "1",
    time: "2026-06-18 10:30:00",
    operator: "系统",
    type: "system",
    content: "召回任务 RC20260618001 已创建，批次号 WL2026-0615-A003，涉及 12 个订单",
  },
  {
    id: "2",
    time: "2026-06-18 10:32:15",
    operator: "李小美（客服）",
    type: "sms",
    content: "已向全部 12 位客户发送短信召回通知，说明面料色牢度问题及更换方案",
    result: "短信发送成功 12/12",
  },
  {
    id: "3",
    time: "2026-06-18 14:05:00",
    operator: "李小美（客服）",
    type: "phone",
    content: "致电客户 王浩&陈雪（139****2345），客户表示理解并同意更换",
    result: "客户确认召回，预约 6月20日 到店更换",
  },
  {
    id: "4",
    time: "2026-06-18 15:20:00",
    operator: "李小美（客服）",
    type: "phone",
    content: "致电客户 周凯&吴思（136****4567），客户担心婚期赶不上",
    result: "已承诺优先调货，保证7月5日前完成更换，客户同意",
  },
  {
    id: "5",
    time: "2026-06-19 09:00:00",
    operator: "李小美（客服）",
    type: "wechat",
    content: "通过微信向已确认客户发送换货注意事项及到店流程图",
  },
  {
    id: "6",
    time: "2026-06-19 11:30:00",
    operator: "张师傅（仓储）",
    type: "system",
    content: "客户 黄磊&朱琳 已到店，旧礼服 RF-20260820-0112 已收回入库",
    result: "质检结果：轻微穿着痕迹，符合回收标准",
  },
  {
    id: "7",
    time: "2026-06-19 14:15:00",
    operator: "李小美（客服）",
    type: "phone",
    content: "跟进 周凯&吴思 的换货进度，新礼服已调货到店",
    result: "客户预约 6月22日 到店试穿",
  },
  {
    id: "8",
    time: "2026-06-20 10:00:00",
    operator: "王经理（售后）",
    type: "system",
    content: "客户 马超&黄蓉 召回流程全部完成：已收回旧款、更换新款、赠送头纱、订单更新",
    result: "客户满意度：★★★★★",
  },
];

const recallOverview = {
  id: "RC20260618001",
  batchNo: "WL2026-0615-A003",
  dressName: "塞纳河畔·抹胸拖尾主纱",
  reason: "面料色牢度检测不合格，可能存在掉色风险，为保障客户体验发起紧急召回",
  createdAt: "2026-06-18 10:30:00",
  creator: "王经理（售后主管）",
  progress: {
    notified: 12,
    confirmed: 8,
    returned: 4,
    processed: 1,
  },
  total: 12,
};

const typeConfig: Record<string, { label: string; icon: string; className: string }> = {
  system: { label: "系统", icon: "⚙️", className: "bg-gray-100 text-gray-700" },
  phone: { label: "电话", icon: "📞", className: "bg-blue-100 text-blue-700" },
  sms: { label: "短信", icon: "💬", className: "bg-indigo-100 text-indigo-700" },
  wechat: { label: "微信", icon: "💚", className: "bg-green-100 text-green-700" },
  email: { label: "邮件", icon: "📧", className: "bg-amber-100 text-amber-700" },
};

export default function RecallDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState<CustomerStatus | "all">("all");
  const [showCommModal, setShowCommModal] = useState(false);
  const [commType, setCommType] = useState("phone");
  const [commContent, setCommContent] = useState("");
  const [commResult, setCommResult] = useState("");
  const [customers, setCustomers] = useState<CustomerItem[]>(mockCustomers);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerItem | null>(null);

  const filteredCustomers = useMemo(() => {
    if (activeTab === "all") return customers;
    return customers.filter((c) => c.status === activeTab);
  }, [customers, activeTab]);

  const progressCounts = useMemo(() => {
    const counts = { pending: 0, notified: 0, confirmed: 0, returned: 0, processed: 0 };
    customers.forEach((c) => counts[c.status]++);
    return counts;
  }, [customers]);

  const handleStatusUpdate = (customerId: string) => {
    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id !== customerId) return c;
        const statusOrder: CustomerStatus[] = ["pending", "notified", "confirmed", "returned", "processed"];
        const idx = statusOrder.indexOf(c.status);
        if (idx < statusOrder.length - 1) {
          return { ...c, status: statusOrder[idx + 1] };
        }
        return c;
      })
    );
  };

  const stepIndex = useMemo(() => {
    if (recallOverview.progress.processed === recallOverview.total) return 4;
    if (recallOverview.progress.returned > 0) return 3;
    if (recallOverview.progress.confirmed > 0) return 2;
    if (recallOverview.progress.notified > 0) return 1;
    return 0;
  }, []);

  return (
    <div className="page-container bg-ivory-gradient min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <button
            onClick={() => navigate("/recall/list")}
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
                  {recallOverview.id}
                </span>
                <span>批号：</span>
                <span className="font-mono bg-gold-50 text-gold-700 px-2 py-0.5 rounded">
                  {recallOverview.batchNo}
                </span>
                <span>创建于 {dayjs(recallOverview.createdAt).format("YYYY-MM-DD HH:mm")}</span>
                <span>发起人：{recallOverview.creator}</span>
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
                <div className="font-medium text-brand-text">{recallOverview.reason}</div>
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
                    ? recallOverview.progress.notified
                    : step.key === "confirmed"
                    ? recallOverview.progress.confirmed
                    : step.key === "returned"
                    ? recallOverview.progress.returned
                    : recallOverview.progress.processed;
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
                          {count}/{recallOverview.total}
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
                  {recallOverview.total}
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
                  const count =
                    tab.key === "all"
                      ? customers.length
                      : progressCounts[tab.key];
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
                {filteredCustomers.map((customer) => {
                  const status = statusConfig[customer.status];
                  return (
                    <div
                      key={customer.id}
                      className="p-5 rounded-2xl border border-rose-100 hover:border-gold-300 hover:shadow-card-hover transition-all duration-200"
                    >
                      <div className="flex items-start justify-between mb-4 flex-wrap gap-4">
                        <div>
                          <div className="flex items-center gap-3 flex-wrap">
                            <h3 className="font-serif text-lg font-semibold text-brand-text">
                              {customer.coupleName}
                            </h3>
                            <span className={status.className}>{status.label}</span>
                          </div>
                          <div className="text-xs text-brand-text-muted mt-1">
                            订单号：{customer.orderNo}
                          </div>
                        </div>
                        {customer.status !== "processed" && (
                          <button
                            onClick={() => handleStatusUpdate(customer.id)}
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
                            <span className="text-brand-text">{customer.phone}</span>
                            {customer.backupPhone !== "-" && (
                              <span className="text-brand-text-muted text-xs">
                                备用：{customer.backupPhone}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-sm">
                            <User className="w-4 h-4 text-brand-text-muted flex-shrink-0" />
                            <span className="text-brand-text-muted">
                              新郎：{customer.groomName} / 新娘：{customer.brideName}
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
                              婚期 {dayjs(customer.weddingDate).format("MM/DD")}
                              <span className="text-brand-text-muted text-xs ml-2">
                                租期 {dayjs(customer.rentalStart).format("MM/DD")} ~{" "}
                                {dayjs(customer.rentalEnd).format("MM/DD")}
                              </span>
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-sm">
                            <Tag className="w-4 h-4 text-gold-600 flex-shrink-0" />
                            <span className="font-mono text-xs text-gold-700 bg-gold-50 px-2 py-0.5 rounded">
                              {customer.rfid}
                            </span>
                            <span className="text-brand-text-muted text-xs truncate max-w-[200px]">
                              {customer.dressName}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-4 border-t border-rose-50 flex items-center justify-between flex-wrap gap-3">
                        <div className="flex items-center gap-4 text-xs text-brand-text-muted">
                          <span>租金：¥{customer.rentalFee.toLocaleString()}</span>
                          <span>押金：¥{customer.deposit.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSelectedCustomer(customer)}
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
                    {mockCommunications.map((record) => {
                      const cfg = typeConfig[record.type];
                      return (
                        <div key={record.id} className="relative pl-7">
                          <div
                            className={`timeline-dot ${
                              record.type === "system"
                                ? "bg-gray-400"
                                : record.type === "phone"
                                ? "bg-blue-500"
                                : record.type === "sms"
                                ? "bg-indigo-500"
                                : record.type === "wechat"
                                ? "bg-green-500"
                                : "bg-amber-500"
                            } ring-4 ring-white`}
                          />
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full font-medium ${cfg.className}`}
                            >
                              {cfg.icon} {cfg.label}
                            </span>
                            <span className="text-xs text-brand-text-muted">
                              {dayjs(record.time).format("MM/DD HH:mm")}
                            </span>
                          </div>
                          <div className="text-xs text-brand-text-muted mb-0.5">
                            {record.operator}
                          </div>
                          <div className="text-sm text-brand-text leading-relaxed">
                            {record.content}
                          </div>
                          {record.result && (
                            <div className="mt-1.5 text-xs text-brand-primary bg-rose-50 px-2.5 py-1.5 rounded-lg inline-block">
                              结果：{record.result}
                            </div>
                          )}
                        </div>
                      );
                    })}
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
                    { key: "phone", label: "电话", icon: "📞" },
                    { key: "sms", label: "短信", icon: "💬" },
                    { key: "wechat", label: "微信", icon: "💚" },
                    { key: "email", label: "邮件", icon: "📧" },
                    { key: "system", label: "系统", icon: "⚙️" },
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

      {selectedCustomer && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="card w-full max-w-lg animate-slide-up max-h-[80vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-rose-50 flex-shrink-0">
              <div>
                <h3 className="font-serif text-xl font-semibold text-brand-text">
                  {selectedCustomer.coupleName} 的沟通记录
                </h3>
                <div className="text-xs text-brand-text-muted mt-0.5">
                  {selectedCustomer.phone} · {selectedCustomer.orderNo}
                </div>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="p-2 rounded-xl hover:bg-rose-50 text-brand-text-muted transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto scrollbar-thin flex-1">
              <div className="relative">
                <div className="absolute left-1.5 top-2 bottom-2 w-0.5 bg-gradient-to-b from-rose-200 to-rose-100" />
                <div className="space-y-5">
                  {mockCommunications.slice(0, 4).map((record) => {
                    const cfg = typeConfig[record.type];
                    return (
                      <div key={record.id} className="relative pl-7">
                        <div
                          className={`timeline-dot ${
                            record.type === "system"
                              ? "bg-gray-400"
                              : record.type === "phone"
                              ? "bg-blue-500"
                              : "bg-indigo-500"
                          } ring-4 ring-white`}
                        />
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${cfg.className}`}
                          >
                            {cfg.icon} {cfg.label}
                          </span>
                          <span className="text-xs text-brand-text-muted">
                            {dayjs(record.time).format("MM/DD HH:mm")}
                          </span>
                        </div>
                        <div className="text-xs text-brand-text-muted mb-0.5">
                          {record.operator}
                        </div>
                        <div className="text-sm text-brand-text">{record.content}</div>
                        {record.result && (
                          <div className="mt-1.5 text-xs text-brand-primary bg-rose-50 px-2.5 py-1.5 rounded-lg inline-block">
                            {record.result}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
