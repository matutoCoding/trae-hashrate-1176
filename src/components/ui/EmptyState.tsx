import { cn } from "@/lib/utils";
import {
  Package,
  SearchX,
  FileX,
  CalendarX,
  Sparkles,
  Plus,
  RefreshCw,
} from "lucide-react";

type EmptyType = "default" | "search" | "data" | "calendar" | "result";

interface EmptyStateProps {
  type?: EmptyType;
  title?: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string }>;
  action?: {
    label: string;
    onClick: () => void;
    icon?: React.ComponentType<{ className?: string }>;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

const emptyPresets: Record<EmptyType, { title: string; description: string; Icon: React.ComponentType<{ className?: string }> }> = {
  default: {
    title: "暂无数据",
    description: "这里还没有任何内容，添加第一条记录开始吧",
    Icon: Package,
  },
  search: {
    title: "未找到相关结果",
    description: "尝试更换关键词或筛选条件重新搜索",
    Icon: SearchX,
  },
  data: {
    title: "暂无记录",
    description: "当前列表为空，创建新的记录后将显示在此处",
    Icon: FileX,
  },
  calendar: {
    title: "今日暂无安排",
    description: "您今天还没有任何预约或排期安排",
    Icon: CalendarX,
  },
  result: {
    title: "空空如也",
    description: "看来这里还需要更多的内容来点缀",
    Icon: Sparkles,
  },
};

export default function EmptyState({
  type = "default",
  title,
  description,
  icon: CustomIcon,
  action,
  secondaryAction,
  className,
}: EmptyStateProps) {
  const preset = emptyPresets[type];
  const Icon = CustomIcon || preset.Icon;

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-6 py-16 text-center animate-fade-in",
        className
      )}
    >
      <div className="relative mb-6">
        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-rose-50 to-gold-50 flex items-center justify-center">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-rose-100/50 to-gold-100/50 flex items-center justify-center">
            <Icon className="w-8 h-8 text-brand-primary/60" />
          </div>
        </div>
        <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-brand-gradient flex items-center justify-center shadow-card">
          <Sparkles className="w-3 h-3 text-white" />
        </div>
      </div>

      <h3 className="font-serif text-xl font-semibold text-brand-text mb-2">
        {title || preset.title}
      </h3>
      <p className="text-sm text-brand-text-muted max-w-sm mb-6 leading-relaxed">
        {description || preset.description}
      </p>

      {(action || secondaryAction) && (
        <div className="flex items-center gap-3 flex-wrap justify-center">
          {action && (
            <button
              onClick={action.onClick}
              className="btn-primary inline-flex items-center gap-2"
            >
              {action.icon ? (
                <action.icon className="w-4 h-4" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              {action.label}
            </button>
          )}
          {secondaryAction && (
            <button
              onClick={secondaryAction.onClick}
              className="btn-secondary inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              {secondaryAction.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
