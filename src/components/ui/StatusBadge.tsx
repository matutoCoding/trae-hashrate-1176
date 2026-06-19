import { cn } from "@/lib/utils";
import { Check, Clock, RotateCcw, Truck, Calendar, Ban, AlertCircle, PartyPopper } from "lucide-react";

type BatchStatus = "in_stock" | "rented" | "cleaning" | "maintenance" | "recalled" | "lost";
type RecallStatus = "pending" | "in_progress" | "completed" | "cancelled";
type AppointmentStatus = "pending" | "confirmed" | "completed" | "cancelled" | "no_show";
type OccupationStatus = "available" | "occupied" | "reserved" | "blocked";

type StatusType = BatchStatus | RecallStatus | AppointmentStatus | OccupationStatus;
type StatusCategory = "batch" | "recall" | "appointment" | "occupation";

interface StatusConfig {
  label: string;
  className: string;
  icon: React.ComponentType<{ className?: string }>;
  dotColor: string;
}

const batchStatusMap: Record<BatchStatus, StatusConfig> = {
  in_stock: {
    label: "在库",
    className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    icon: Check,
    dotColor: "bg-emerald-500",
  },
  rented: {
    label: "出租中",
    className: "bg-rose-50 text-rose-700 border border-rose-200",
    icon: PartyPopper,
    dotColor: "bg-rose-500",
  },
  cleaning: {
    label: "清洁中",
    className: "bg-sky-50 text-sky-700 border border-sky-200",
    icon: RotateCcw,
    dotColor: "bg-sky-500",
  },
  maintenance: {
    label: "维修中",
    className: "bg-amber-50 text-amber-700 border border-amber-200",
    icon: AlertCircle,
    dotColor: "bg-amber-500",
  },
  recalled: {
    label: "已召回",
    className: "bg-violet-50 text-violet-700 border border-violet-200",
    icon: Truck,
    dotColor: "bg-violet-500",
  },
  lost: {
    label: "已丢失",
    className: "bg-gray-100 text-gray-600 border border-gray-200",
    icon: Ban,
    dotColor: "bg-gray-400",
  },
};

const recallStatusMap: Record<RecallStatus, StatusConfig> = {
  pending: {
    label: "待召回",
    className: "bg-amber-50 text-amber-700 border border-amber-200",
    icon: Clock,
    dotColor: "bg-amber-500",
  },
  in_progress: {
    label: "召回中",
    className: "bg-sky-50 text-sky-700 border border-sky-200",
    icon: Truck,
    dotColor: "bg-sky-500",
  },
  completed: {
    label: "已完成",
    className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    icon: Check,
    dotColor: "bg-emerald-500",
  },
  cancelled: {
    label: "已取消",
    className: "bg-gray-100 text-gray-600 border border-gray-200",
    icon: Ban,
    dotColor: "bg-gray-400",
  },
};

const appointmentStatusMap: Record<AppointmentStatus, StatusConfig> = {
  pending: {
    label: "待确认",
    className: "bg-amber-50 text-amber-700 border border-amber-200",
    icon: Clock,
    dotColor: "bg-amber-500",
  },
  confirmed: {
    label: "已确认",
    className: "bg-sky-50 text-sky-700 border border-sky-200",
    icon: Calendar,
    dotColor: "bg-sky-500",
  },
  completed: {
    label: "已完成",
    className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    icon: Check,
    dotColor: "bg-emerald-500",
  },
  cancelled: {
    label: "已取消",
    className: "bg-gray-100 text-gray-600 border border-gray-200",
    icon: Ban,
    dotColor: "bg-gray-400",
  },
  no_show: {
    label: "未出席",
    className: "bg-rose-50 text-rose-700 border border-rose-200",
    icon: AlertCircle,
    dotColor: "bg-rose-500",
  },
};

const occupationStatusMap: Record<OccupationStatus, StatusConfig> = {
  available: {
    label: "可预约",
    className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    icon: Check,
    dotColor: "bg-emerald-500",
  },
  occupied: {
    label: "已占用",
    className: "bg-rose-50 text-rose-700 border border-rose-200",
    icon: Calendar,
    dotColor: "bg-rose-500",
  },
  reserved: {
    label: "已预约",
    className: "bg-sky-50 text-sky-700 border border-sky-200",
    icon: Clock,
    dotColor: "bg-sky-500",
  },
  blocked: {
    label: "已锁定",
    className: "bg-gray-100 text-gray-600 border border-gray-200",
    icon: Ban,
    dotColor: "bg-gray-400",
  },
};

const statusMaps: Record<StatusCategory, Record<string, StatusConfig>> = {
  batch: batchStatusMap,
  recall: recallStatusMap,
  appointment: appointmentStatusMap,
  occupation: occupationStatusMap,
};

interface StatusBadgeProps {
  status: StatusType;
  category: StatusCategory;
  showIcon?: boolean;
  showDot?: boolean;
  size?: "sm" | "md";
  className?: string;
}

export default function StatusBadge({
  status,
  category,
  showIcon = true,
  showDot = false,
  size = "md",
  className,
}: StatusBadgeProps) {
  const config = statusMaps[category][status as string] || {
    label: status,
    className: "bg-gray-100 text-gray-600 border border-gray-200",
    icon: AlertCircle,
    dotColor: "bg-gray-400",
  };

  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-medium rounded-full transition-all",
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
        config.className,
        className
      )}
    >
      {showDot && (
        <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", config.dotColor)} />
      )}
      {showIcon && <Icon className={cn(size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5", "shrink-0")} />}
      {config.label}
    </span>
  );
}

export type {
  BatchStatus,
  RecallStatus,
  AppointmentStatus,
  OccupationStatus,
  StatusCategory,
  StatusType,
};
