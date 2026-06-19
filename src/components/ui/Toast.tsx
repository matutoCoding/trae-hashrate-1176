import { cn } from "@/lib/utils";
import { useToastStore, type ToastType, type ToastItem } from "@/hooks/useToast";
import { Check, AlertTriangle, XCircle, Info, X } from "lucide-react";
import { createPortal } from "react-dom";

const toastStyles: Record<ToastType, { bg: string; border: string; iconBg: string; icon: React.ComponentType<{ className?: string }> }> = {
  success: {
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    iconBg: "bg-emerald-500 text-white",
    icon: Check,
  },
  error: {
    bg: "bg-rose-50",
    border: "border-rose-200",
    iconBg: "bg-rose-500 text-white",
    icon: XCircle,
  },
  warning: {
    bg: "bg-amber-50",
    border: "border-amber-200",
    iconBg: "bg-amber-500 text-white",
    icon: AlertTriangle,
  },
  info: {
    bg: "bg-sky-50",
    border: "border-sky-200",
    iconBg: "bg-sky-500 text-white",
    icon: Info,
  },
};

function ToastCard({ toast }: { toast: ToastItem }) {
  const style = toastStyles[toast.type];
  const Icon = style.icon;
  const removeToast = useToastStore((s) => s.removeToast);

  return (
    <div
      className={cn(
        "w-full max-w-sm rounded-2xl shadow-card-hover border p-4 animate-slide-up pointer-events-auto flex gap-3 items-start",
        style.bg,
        style.border
      )}
    >
      <div
        className={cn(
          "w-8 h-8 rounded-xl shrink-0 flex items-center justify-center",
          style.iconBg
        )}
      >
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm text-brand-text">{toast.title}</p>
        {toast.description && (
          <p className="text-xs text-brand-text-muted mt-1 leading-relaxed">
            {toast.description}
          </p>
        )}
        {toast.action && (
          <button
            onClick={toast.action.onClick}
            className="mt-2 text-xs font-semibold text-brand-primary hover:underline"
          >
            {toast.action.label}
          </button>
        )}
      </div>
      <button
        onClick={() => removeToast(toast.id)}
        className="w-7 h-7 rounded-lg shrink-0 flex items-center justify-center text-brand-text-muted hover:bg-white/60 hover:text-brand-text transition-colors -mr-1 -mt-1"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export default function Toast() {
  const toasts = useToastStore((s) => s.toasts);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-3 pointer-events-none max-h-[calc(100vh-2rem)] overflow-y-auto scrollbar-thin pr-1">
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} />
      ))}
    </div>,
    document.body
  );
}
