import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import { useEffect, useCallback } from "react";
import { createPortal } from "react-dom";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  closeOnOverlayClick?: boolean;
  showCloseButton?: boolean;
  className?: string;
  contentClassName?: string;
}

const sizeClasses = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-2xl",
  full: "max-w-6xl max-h-[90vh]",
};

export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  closeOnOverlayClick = true,
  showCloseButton = true,
  className,
  contentClassName,
}: ModalProps) {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (!open) return;
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, handleKeyDown]);

  if (!open) return null;

  const content = (
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      )}
    >
      <div
        className="absolute inset-0 bg-brand-text/40 backdrop-blur-sm"
        onClick={() => closeOnOverlayClick && onClose()}
      />
      <div
        className={cn(
          "relative w-full bg-white rounded-2xl shadow-card-hover overflow-hidden flex flex-col animate-slide-up",
          sizeClasses[size],
          className
        )}
      >
        {(title || showCloseButton) && (
          <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-rose-50">
            <div className="flex-1 min-w-0">
              {title && (
                <h3 className="font-serif text-lg font-semibold text-brand-text">
                  {title}
                </h3>
              )}
              {description && (
                <p className="text-sm text-brand-text-muted mt-1">
                  {description}
                </p>
              )}
            </div>
            {showCloseButton && (
              <button
                onClick={onClose}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-brand-text-muted hover:bg-rose-50 hover:text-brand-primary transition-colors shrink-0 -mr-1 -mt-1"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        )}

        <div
          className={cn(
            "flex-1 overflow-y-auto scrollbar-thin",
            size === "full" ? "p-6" : "px-6 py-5",
            contentClassName
          )}
        >
          {children}
        </div>

        {footer && (
          <div className="px-6 py-4 border-t border-rose-50 bg-rose-50/30 flex items-center justify-end gap-3 flex-wrap">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(content, document.body);
}
