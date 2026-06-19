import StatCard from "@/components/ui/StatCard";
import StatusBadge, { type AppointmentStatus, type BatchStatus } from "@/components/ui/StatusBadge";
import { useToast } from "@/hooks/useToast";
import {
  Shirt,
  Users,
  CalendarClock,
  DollarSign,
  Package,
  Sparkles,
  ArrowRight,
  Clock,
  PartyPopper,
  Truck,
  Scissors,
  Plus,
  Search,
  BellRing,
  FileText,
  Phone,
  Gift,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface TimelineItem {
  id: number;
  time: string;
  title: string;
  description: string;
  type: "appointment" | "recall" | "batch" | "cleaning" | "system";
}

const timelineData: TimelineItem[] = [
  {
    id: 1,
    time: "今天 14:30",
    title: "试纱预约 - 陈女士",
    description: "主纱 + 敬酒服 2 件，VIP 客户",
    type: "appointment",
  },
  {
    id: 2,
    time: "今天 11:00",
    title: "批次 B202406-089 入库完成",
    description: "共 12 件春夏新款主纱已完成质检",
    type: "batch",
  },
  {
    id: 3,
    time: "今天 09:15",
    title: "召回任务 #R-0421 已完成",
    description: "「月光女神」主纱已归还并送洗",
    type: "recall",
  },
  {
    id: 4,
    time: "昨天 18:20",
    title: "订单 #ORD-20240618 确认",
    description: "婚礼日 6 月 28 日，套餐 ¥12,800",
    type: "appointment",
  },
  {
    id: 5,
    time: "昨天 16:00",
    description: "8 件礼服完成深度清洁与消毒",
    title: "清洁批次 QC-0619 完成",
    type: "cleaning",
  },
  {
    id: 6,
    time: "昨天 10:30",
    title: "系统提醒：3 件礼服维修完成",
    description: "含「星河」拖尾、「晨曦」齐地等",
    type: "system",
  },
];

const quickActions = [
  {
    icon: Plus,
    label: "新建批次",
    path: "/batches/new",
    color: "from-rose-500 to-rose-400",
  },
  {
    icon: CalendarClock,
    label: "预约排期",
    path: "/schedule/new",
    color: "from-gold-500 to-gold-400",
  },
  {
    icon: Search,
    label: "查找礼服",
    path: "/batches",
    color: "from-sky-500 to-sky-400",
  },
  {
    icon: Truck,
    label: "发起召回",
    path: "/recall/new",
    color: "from-violet-500 to-violet-400",
  },
  {
    icon: FileText,
    label: "新建订单",
    path: "/orders/new",
    color: "from-emerald-500 to-emerald-400",
  },
  {
    icon: Gift,
    label: "会员管理",
    path: "/members",
    color: "from-pink-500 to-pink-400",
  },
];

const todayAppointments = [
  { id: 1, customer: "陈思琪", dress: "琉璃·主纱", time: "14:30", status: "confirmed" as AppointmentStatus, room: "VIP A 室" },
  { id: 2, customer: "林小雨", dress: "月光女神·主纱", time: "15:30", status: "pending" as AppointmentStatus, room: "试衣 B 室" },
  { id: 3, customer: "王诗然", dress: "晨曦·敬酒服", time: "16:30", status: "confirmed" as AppointmentStatus, room: "试衣 A 室" },
];

const timelineIconMap: Record<TimelineItem["type"], { Icon: React.ComponentType<{ className?: string }>; dot: string; bg: string }> = {
  appointment: { Icon: CalendarClock, dot: "bg-rose-500", bg: "bg-rose-100" },
  recall: { Icon: Truck, dot: "bg-violet-500", bg: "bg-violet-100" },
  batch: { Icon: Package, dot: "bg-emerald-500", bg: "bg-emerald-100" },
  cleaning: { Icon: Scissors, dot: "bg-sky-500", bg: "bg-sky-100" },
  system: { Icon: BellRing, dot: "bg-gold-500", bg: "bg-gold-100" },
};

export default function Dashboard() {
  const toast = useToast();

  const handleQuickAction = (label: string) => {
    toast.info(`正在打开${label}`, "该功能正在开发中");
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 6) return "凌晨好";
    if (h < 12) return "早上好";
    if (h < 14) return "中午好";
    if (h < 18) return "下午好";
    return "晚上好";
  };

  return (
    <div className="page-container max-w-[1600px] mx-auto">
      <div className="page-header">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-5 h-5 text-gold-500 animate-pulse-soft" />
            <span className="text-sm text-gold-600 font-medium">
              2024 年 6 月 20 日 · 星期四
            </span>
          </div>
          <h1 className="page-title">
            {greeting()}，婉清
            <span className="ml-3 text-lg text-brand-text-muted font-normal">
              今天是美好一天，共有 12 个预约等待处理
            </span>
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => toast.success("已导出报表", "本周运营数据报表已发送至您的邮箱")}
            className="btn-secondary inline-flex items-center gap-2"
          >
            <FileText className="w-4 h-4" />
            导出周报
          </button>
          <button
            onClick={() => toast.info("新建订单", "请选择订单类型后继续")}
            className="btn-primary inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            新建订单
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
        <StatCard
          title="礼服总数"
          value="1,286"
          icon={Shirt}
          trend={{ type: "up", value: "+12", label: "较上周" }}
          gradient
          gradientFrom="#B76E79"
          gradientTo="#E8B4B8"
          subtitle="其中主纱 486 件"
        />
        <StatCard
          title="在库可租"
          value="892"
          icon={Package}
          trend={{ type: "up", value: "+3.2%", label: "可用率 69.4%" }}
          gradient
          gradientFrom="#8AA388"
          gradientTo="#B8C9B6"
        />
        <StatCard
          title="出租中"
          value="284"
          icon={PartyPopper}
          trend={{ type: "up", value: "+18", label: "较昨日" }}
          gradient
          gradientFrom="#C9A961"
          gradientTo="#EFD186"
          subtitle="本周婚礼高峰"
        />
        <StatCard
          title="今日预约"
          value="12"
          icon={CalendarClock}
          trend={{ type: "none", value: "0", label: "待确认 2 个" }}
          gradient
          gradientFrom="#6B8FA5"
          gradientTo="#9DB8C9"
        />
        <StatCard
          title="活跃会员"
          value="3,458"
          icon={Users}
          trend={{ type: "up", value: "+156", label: "本月新增" }}
          gradient
          gradientFrom="#9A7E95"
          gradientTo="#C9B1C5"
        />
        <StatCard
          title="本月营收"
          value="¥586K"
          icon={DollarSign}
          trend={{ type: "up", value: "+12.8%", label: "超预期达成" }}
          gradient
          gradientFrom="#C97E6B"
          gradientTo="#E5A695"
          subtitle="目标 ¥520K"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        <div className="xl:col-span-2 card p-0">
          <div className="px-6 py-5 border-b border-rose-50 flex items-center justify-between">
            <div>
              <h3 className="font-serif text-lg font-semibold text-brand-text flex items-center gap-2">
                <Clock className="w-5 h-5 text-gold-500" />
                今日预约
              </h3>
              <p className="text-sm text-brand-text-muted mt-1">
                今日共 {todayAppointments.length} 场试纱预约
              </p>
            </div>
            <button
              onClick={() => handleQuickAction("预约排期")}
              className="text-sm text-brand-primary font-medium inline-flex items-center gap-1 hover:gap-2 transition-all"
            >
              查看全部
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="p-2">
            <table className="w-full">
              <thead>
                <tr className="table-header">
                  <th className="table-th">客户</th>
                  <th className="table-th">礼服</th>
                  <th className="table-th">时间</th>
                  <th className="table-th">试衣间</th>
                  <th className="table-th">状态</th>
                  <th className="table-th text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {todayAppointments.map((apt) => (
                  <tr key={apt.id} className="table-tr">
                    <td className="table-td">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-100 to-gold-100 flex items-center justify-center">
                          <span className="text-sm font-semibold text-brand-primary">
                            {apt.customer.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-brand-text">{apt.customer}</p>
                          <p className="text-[11px] text-brand-text-muted">VIP 会员</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-td font-medium">{apt.dress}</td>
                    <td className="table-td">
                      <span className="inline-flex items-center gap-1 text-brand-text">
                        <Clock className="w-3.5 h-3.5 text-gold-500" />
                        {apt.time}
                      </span>
                    </td>
                    <td className="table-td text-brand-text-muted">{apt.room}</td>
                    <td className="table-td">
                      <StatusBadge
                        status={apt.status}
                        category="appointment"
                        size="sm"
                      />
                    </td>
                    <td className="table-td text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => toast.success("已拨打电话", `正在联系 ${apt.customer}`)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-brand-text-muted hover:bg-rose-50 hover:text-brand-primary transition-colors"
                          title="联系客户"
                        >
                          <Phone className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => toast.info("查看详情", "预约详情页正在开发")}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-brand-text-muted hover:bg-rose-50 hover:text-brand-primary transition-colors"
                          title="查看详情"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card p-0">
          <div className="px-6 py-5 border-b border-rose-50 flex items-center justify-between">
            <div>
              <h3 className="font-serif text-lg font-semibold text-brand-text flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-rose-500" />
                快捷操作
              </h3>
              <p className="text-sm text-brand-text-muted mt-1">常用功能一键直达</p>
            </div>
          </div>
          <div className="p-5">
            <div className="grid grid-cols-3 gap-3">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.label}
                    onClick={() => handleQuickAction(action.label)}
                    className="group flex flex-col items-center gap-2 p-4 rounded-xl hover:bg-rose-50/50 transition-all hover:-translate-y-0.5"
                  >
                    <div
                      className={cn(
                        "w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-card group-hover:shadow-card-hover transition-all",
                        action.color
                      )}
                    >
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-xs font-medium text-brand-text text-center leading-tight">
                      {action.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 p-4 rounded-2xl bg-gradient-to-br from-rose-50 to-gold-50 border border-gold-100">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-gold-gradient flex items-center justify-center shrink-0 shadow-gold">
                  <BellRing className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-brand-text">
                    本周热门趋势
                  </p>
                  <p className="text-xs text-brand-text-muted mt-1 leading-relaxed">
                    缎面主纱搜索量上涨 <span className="text-brand-primary font-semibold">42%</span>，
                    建议增加相关款式库存
                  </p>
                  <button
                    onClick={() => toast.info("趋势分析", "正在打开详细分析报告...")}
                    className="mt-2 text-xs font-semibold text-brand-primary inline-flex items-center gap-1 hover:gap-2 transition-all"
                  >
                    查看详情 <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card p-0">
        <div className="px-6 py-5 border-b border-rose-50 flex items-center justify-between">
          <div>
            <h3 className="font-serif text-lg font-semibold text-brand-text flex items-center gap-2">
              <Clock className="w-5 h-5 text-brand-primary" />
              近期活动时间线
            </h3>
            <p className="text-sm text-brand-text-muted mt-1">最新运营动态一览</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors",
                "bg-brand-gradient text-white shadow-card"
              )}
            >
              全部
            </button>
            <button className="px-3 py-1.5 rounded-lg text-xs font-medium text-brand-text-muted hover:bg-rose-50 hover:text-brand-primary transition-colors">
              预约
            </button>
            <button className="px-3 py-1.5 rounded-lg text-xs font-medium text-brand-text-muted hover:bg-rose-50 hover:text-brand-primary transition-colors">
              批次
            </button>
            <button className="px-3 py-1.5 rounded-lg text-xs font-medium text-brand-text-muted hover:bg-rose-50 hover:text-brand-primary transition-colors">
              系统
            </button>
          </div>
        </div>
        <div className="px-6 py-5">
          <div className="relative">
            <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-gradient-to-b from-rose-200 via-gold-200 to-transparent" />
            <div className="space-y-5">
              {timelineData.map((item) => {
                const cfg = timelineIconMap[item.type];
                const Icon = cfg.Icon;
                return (
                  <div key={item.id} className="relative flex gap-4 pl-4">
                    <div
                      className={cn(
                        "relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-card",
                        cfg.bg
                      )}
                    >
                      <Icon className={cn("w-4 h-4", cfg.dot.replace("bg-", "text-"))} />
                      <span className={cn("absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white", cfg.dot)} />
                    </div>
                    <div className="flex-1 pt-1">
                      <div className="flex items-start justify-between gap-4 flex-wrap">
                        <div>
                          <p className="font-medium text-brand-text text-sm">
                            {item.title}
                          </p>
                          <p className="text-xs text-brand-text-muted mt-1">
                            {item.description}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs text-brand-text-muted shrink-0">
                          <Clock className="w-3 h-3" />
                          {item.time}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
