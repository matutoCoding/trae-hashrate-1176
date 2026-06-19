import { cn } from "@/lib/utils";
import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";

type TrendType = "up" | "down" | "none";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  trend?: {
    type: TrendType;
    value: string;
    label?: string;
  };
  gradient?: boolean;
  gradientFrom?: string;
  gradientTo?: string;
  subtitle?: string;
  className?: string;
}

const defaultGradients: Record<string, { from: string; to: string }> = {
  rose: { from: "#B76E79", to: "#E8B4B8" },
  gold: { from: "#C9A961", to: "#EFD186" },
  blue: { from: "#6B8FA5", to: "#9DB8C9" },
  sage: { from: "#8AA388", to: "#B8C9B6" },
  mauve: { from: "#9A7E95", to: "#C9B1C5" },
  coral: { from: "#C97E6B", to: "#E5A695" },
};

export default function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  gradient = false,
  gradientFrom,
  gradientTo,
  subtitle,
  className,
}: StatCardProps) {
  const customStyle = gradient && gradientFrom && gradientTo
    ? { background: `linear-gradient(135deg, ${gradientFrom} 0%, ${gradientTo} 100%)` }
    : undefined;

  const TrendIcon =
    trend?.type === "up"
      ? ArrowUpRight
      : trend?.type === "down"
      ? ArrowDownRight
      : Minus;

  const trendColor =
    trend?.type === "up"
      ? "text-emerald-100 bg-emerald-500/20"
      : trend?.type === "down"
      ? "text-rose-100 bg-rose-500/20"
      : "text-white/70 bg-white/10";

  const trendColorLight =
    trend?.type === "up"
      ? "text-emerald-600 bg-emerald-50"
      : trend?.type === "down"
      ? "text-rose-600 bg-rose-50"
      : "text-gray-500 bg-gray-100";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl p-5 shadow-card transition-all duration-300 hover:shadow-card-hover hover:-translate-y-0.5",
        gradient ? "text-white border-none" : "bg-white border border-rose-50",
        className
      )}
      style={customStyle}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p
            className={cn(
              "text-sm font-medium mb-2",
              gradient ? "text-white/80" : "text-brand-text-muted"
            )}
          >
            {title}
          </p>
          <p
            className={cn(
              "text-2xl lg:text-3xl font-bold tracking-tight font-serif",
              gradient ? "text-white" : "text-brand-text"
            )}
          >
            {value}
          </p>
          {subtitle && (
            <p
              className={cn(
                "text-xs mt-1.5",
                gradient ? "text-white/60" : "text-brand-text-muted"
              )}
            >
              {subtitle}
            </p>
          )}
        </div>
        <div
          className={cn(
            "w-11 h-11 rounded-xl flex items-center justify-center shrink-0",
            gradient
              ? "bg-white/15 backdrop-blur-sm"
              : "bg-rose-50"
          )}
        >
          <Icon
            className={cn(
              "w-5 h-5",
              gradient ? "text-white" : "text-brand-primary"
            )}
          />
        </div>
      </div>

      {trend && (
        <div className="mt-4 flex items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-0.5 px-2 py-1 rounded-lg text-xs font-semibold",
              gradient ? trendColor : trendColorLight
            )}
          >
            <TrendIcon className="w-3 h-3" />
            {trend.value}
          </span>
          {trend.label && (
            <span
              className={cn(
                "text-xs",
                gradient ? "text-white/60" : "text-brand-text-muted"
              )}
            >
              {trend.label}
            </span>
          )}
        </div>
      )}

      {gradient && (
        <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/5 rounded-full blur-2xl" />
      )}
    </div>
  );
}

export { defaultGradients };
