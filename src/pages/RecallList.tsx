import { useState, useMemo } from "react";
import {
  ListTodo,
  Search,
  Filter,
  ChevronRight,
  Plus,
  Eye,
  RefreshCw,
  CheckCircle,
  Bell,
  PackageCheck,
  Sparkles,
  Clock,
} from "lucide-react";
import dayjs from "dayjs";
import { useNavigate } from "react-router-dom";

type OverallStatus = "in_progress" | "completed";

interface RecallItem {
  id: string;
  recallId: string;
  batchNo: string;
  reason: string;
  createdAt: string;
  status: OverallStatus;
  affectedCount: number;
  progress: {
    notified: number;
    confirmed: number;
    returned: number;
    processed: number;
  };
}

const mockRecalls: RecallItem[] = [
  {
    id: "1",
    recallId: "RC20260618001",
    batchNo: "WL2026-0615-A003",
    reason: "面料色牢度检测不合格，可能存在掉色风险，为保障客户体验发起紧急召回",
    createdAt: "2026-06-18 10:30:00",
    status: "in_progress",
    affectedCount: 12,
    progress: { notified: 12, confirmed: 8, returned: 4, processed: 1 },
  },
  {
    id: "2",
    recallId: "RC20260615002",
    batchNo: "WL2026-0610-B007",
    reason: "刺绣工艺存在瑕疵，部分线迹不牢固，需返厂修复后重新上架",
    createdAt: "2026-06-15 14:22:00",
    status: "in_progress",
    affectedCount: 8,
    progress: { notified: 8, confirmed: 6, returned: 6, processed: 3 },
  },
  {
    id: "3",
    recallId: "RC20260610003",
    batchNo: "WL2026-0601-C012",
    reason: "尺寸版型与设计稿存在偏差，腰围普遍偏小2-3cm，已通知客户可更换",
    createdAt: "2026-06-10 09:15:00",
    status: "completed",
    affectedCount: 15,
    progress: { notified: 15, confirmed: 15, returned: 15, processed: 15 },
  },
  {
    id: "4",
    recallId: "RC20260605004",
    batchNo: "WL2026-0528-D021",
    reason: "拉链配件质量问题，部分拉链顺滑度不达标，已更换进口YKK拉链",
    createdAt: "2026-06-05 16:45:00",
    status: "completed",
    affectedCount: 6,
    progress: { notified: 6, confirmed: 6, returned: 6, processed: 6 },
  },
  {
    id: "5",
    recallId: "RC20260602005",
    batchNo: "WL2026-0525-E009",
    reason: "配饰水钻牢固度抽检不合格，部分水钻存在脱落隐患，已重新加固",
    createdAt: "2026-06-02 11:08:00",
    status: "in_progress",
    affectedCount: 10,
    progress: { notified: 10, confirmed: 5, returned: 2, processed: 0 },
  },
  {
    id: "6",
    recallId: "RC20260528006",
    batchNo: "WL2026-0520-F016",
    reason: "衬里材质与描述不符，客户反馈穿着不适感，已更换为真丝衬里",
    createdAt: "2026-05-28 13:30:00",
    status: "in_progress",
    affectedCount: 20,
    progress: { notified: 20, confirmed: 18, returned: 12, processed: 8 },
  },
];

const statusOptions = [
  { value: "all", label: "全部状态" },
  { value: "in_progress", label: "进行中" },
  { value: "completed", label: "已完成" },
];

const steps = [
  { key: "notified", label: "通知中", icon: Bell },
  { key: "confirmed", label: "已确认", icon: CheckCircle },
  { key: "returned", label: "已收回", icon: PackageCheck },
  { key: "processed", label: "已处理", icon: Sparkles },
] as const;

export default function RecallList() {
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filteredRecalls = useMemo(() => {
    return mockRecalls.filter((r) => {
      const matchSearch =
        r.recallId.toLowerCase().includes(searchText.toLowerCase()) ||
        r.batchNo.toLowerCase().includes(searchText.toLowerCase()) ||
        r.reason.toLowerCase().includes(searchText.toLowerCase());
      const matchStatus =
        statusFilter === "all" || r.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [searchText, statusFilter]);

  const stats = useMemo(() => {
    const total = mockRecalls.length;
    const inProgress = mockRecalls.filter((r) => r.status === "in_progress").length;
    const completed = mockRecalls.filter((r) => r.status === "completed").length;
    const totalAffected = mockRecalls.reduce((sum, r) => sum + r.affectedCount, 0);
    return { total, inProgress, completed, totalAffected };
  }, []);

  const renderProgressBar = (item: RecallItem) => {
    const percentages = steps.map((step) =>
      Math.round((item.progress[step.key] / item.affectedCount) * 100)
    );

    return (
      <div className="space-y-2">
        <div className="flex items-center gap-1 h-2.5 bg-rose-100 rounded-full overflow-hidden">
          {steps.map((_, idx) => {
            let prevSum = 0;
            for (let i = 0; i < idx; i++) prevSum += percentages[i];
            const width =
              idx === steps.length - 1
                ? Math.max(0, percentages[idx] - prevSum)
                : Math.max(0, Math.min(percentages[idx], 100 - prevSum) - prevSum);
            return (
              <div
                key={idx}
                className="h-full transition-all duration-500"
                style={{
                  width: `${width}%`,
                  background:
                    idx === 0
                      ? "linear-gradient(90deg, #6366f1, #818cf8)"
                      : idx === 1
                      ? "linear-gradient(90deg, #f59e0b, #fbbf24)"
                      : idx === 2
                      ? "linear-gradient(90deg, #10b981, #34d399)"
                      : "linear-gradient(90deg, #c9a961, #efd186)",
                }}
              />
            );
          })}
        </div>
        <div className="grid grid-cols-4 gap-1">
          {steps.map((step) => {
            const count = item.progress[step.key];
            const pct = Math.round((count / item.affectedCount) * 100);
            const Icon = step.icon;
            return (
              <div key={step.key} className="flex flex-col items-center gap-0.5">
                <div className="flex items-center gap-1 text-[10px] text-brand-text-muted">
                  <Icon className="w-3 h-3" />
                  <span>{step.label}</span>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    pct === 100
                      ? "text-green-600"
                      : pct > 0
                      ? "text-brand-primary"
                      : "text-gray-400"
                  }`}
                >
                  {count}/{item.affectedCount}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="page-container bg-ivory-gradient min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="page-header">
          <div>
            <h1 className="page-title flex items-center gap-3">
              <ListTodo className="w-8 h-8 text-brand-primary" />
              召回管理列表
            </h1>
            <p className="page-subtitle">
              追踪所有召回任务的执行进度，及时跟进客户反馈
            </p>
          </div>
          <button
            onClick={() => navigate("/recall/search")}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            发起新召回
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="stat-card">
            <div className="absolute right-0 top-0 w-24 h-24 bg-rose-100/50 rounded-full -translate-y-8 translate-x-8" />
            <div className="relative">
              <div className="flex items-center gap-2 text-brand-text-muted text-sm mb-2">
                <ListTodo className="w-4 h-4" />
                召回总数
              </div>
              <div className="text-3xl font-bold text-brand-primary font-serif">
                {stats.total}
              </div>
              <div className="text-xs text-brand-text-muted mt-1">单</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="absolute right-0 top-0 w-24 h-24 bg-indigo-100/50 rounded-full -translate-y-8 translate-x-8" />
            <div className="relative">
              <div className="flex items-center gap-2 text-brand-text-muted text-sm mb-2">
                <RefreshCw className="w-4 h-4" />
                进行中
              </div>
              <div className="text-3xl font-bold text-indigo-600 font-serif">
                {stats.inProgress}
              </div>
              <div className="text-xs text-brand-text-muted mt-1">单</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="absolute right-0 top-0 w-24 h-24 bg-green-100/50 rounded-full -translate-y-8 translate-x-8" />
            <div className="relative">
              <div className="flex items-center gap-2 text-brand-text-muted text-sm mb-2">
                <CheckCircle className="w-4 h-4" />
                已完成
              </div>
              <div className="text-3xl font-bold text-green-600 font-serif">
                {stats.completed}
              </div>
              <div className="text-xs text-brand-text-muted mt-1">单</div>
            </div>
          </div>
          <div className="stat-card-gradient">
            <div className="absolute right-0 top-0 w-24 h-24 bg-white/10 rounded-full -translate-y-8 translate-x-8" />
            <div className="relative">
              <div className="flex items-center gap-2 text-white/80 text-sm mb-2">
                <Bell className="w-4 h-4" />
                影响客户
              </div>
              <div className="text-3xl font-bold font-serif">
                {stats.totalAffected}
              </div>
              <div className="text-xs text-white/80 mt-1">人次</div>
            </div>
          </div>
        </div>

        <div className="card p-4 mb-6">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="搜索召回ID、生产批号、召回原因..."
                className="w-full pl-12 pr-4 py-2.5 rounded-xl border border-brand-border bg-white
                         focus:border-gold-400 focus:ring-2 focus:ring-gold-200/50
                         outline-none transition-all duration-200 placeholder:text-gray-400"
              />
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Filter className="w-5 h-5 text-brand-text-muted" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="select-field min-w-[140px]"
                >
                  {statusOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="table-container">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="table-header">
                <tr>
                  <th className="table-th">召回ID</th>
                  <th className="table-th">批号</th>
                  <th className="table-th">召回原因</th>
                  <th className="table-th">创建时间</th>
                  <th className="table-th min-w-[280px]">进度状态</th>
                  <th className="table-th text-center">影响客户</th>
                  <th className="table-th text-center">操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecalls.map((item) => (
                  <tr key={item.id} className="table-tr">
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-brand-primary">
                          {item.recallId}
                        </span>
                        <span
                          className={`badge ${
                            item.status === "completed"
                              ? "badge-success"
                              : "badge-info"
                          }`}
                        >
                          {item.status === "completed" ? "已完成" : "进行中"}
                        </span>
                      </div>
                    </td>
                    <td className="table-td">
                      <span className="font-mono text-xs bg-gold-50 text-gold-700 px-2 py-1 rounded">
                        {item.batchNo}
                      </span>
                    </td>
                    <td className="table-td max-w-xs">
                      <div
                        className="text-sm truncate"
                        title={item.reason}
                      >
                        {item.reason}
                      </div>
                    </td>
                    <td className="table-td">
                      <div className="flex items-center gap-2 text-sm">
                        <Clock className="w-4 h-4 text-brand-text-muted" />
                        <span>
                          {dayjs(item.createdAt).format("YYYY-MM-DD HH:mm")}
                        </span>
                      </div>
                    </td>
                    <td className="table-td py-4">{renderProgressBar(item)}</td>
                    <td className="table-td text-center">
                      <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-rose-100 text-brand-primary font-semibold">
                        {item.affectedCount}
                      </span>
                    </td>
                    <td className="table-td text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => navigate(`/recall/detail/${item.id}`)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium
                                   bg-rose-50 text-brand-primary hover:bg-rose-100 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          详情
                        </button>
                        <button
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium
                                   bg-gold-50 text-gold-700 hover:bg-gold-100 transition-colors"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          更新
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredRecalls.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-16 text-center">
                      <div className="flex flex-col items-center gap-3 text-brand-text-muted">
                        <Search className="w-12 h-12 text-gray-300" />
                        <p>暂无匹配的召回记录</p>
                        <button
                          onClick={() => {
                            setSearchText("");
                            setStatusFilter("all");
                          }}
                          className="text-brand-primary hover:underline text-sm"
                        >
                          清除筛选条件
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {filteredRecalls.length > 0 && (
            <div className="px-4 py-3 border-t border-rose-50 flex items-center justify-between text-sm text-brand-text-muted">
              <span>共 {filteredRecalls.length} 条记录</span>
              <div className="flex items-center gap-1">
                <button className="px-3 py-1 rounded-lg hover:bg-rose-50 disabled:opacity-50" disabled>
                  上一页
                </button>
                <button className="px-3 py-1 rounded-lg bg-brand-gradient text-white">
                  1
                </button>
                <button className="px-3 py-1 rounded-lg hover:bg-rose-50">
                  下一页
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
