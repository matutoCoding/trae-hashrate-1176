import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

type StepStatus = "pending" | "active" | "done";

interface Step {
  id: string | number;
  label: string;
  description?: string;
  status?: StepStatus;
}

interface StepIndicatorProps {
  steps: Step[];
  currentStep: number;
  orientation?: "horizontal" | "vertical";
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeClasses = {
  sm: {
    indicator: "w-7 h-7 text-xs",
    label: "text-xs",
    desc: "text-[11px]",
  },
  md: {
    indicator: "w-8 h-8 text-sm",
    label: "text-sm",
    desc: "text-xs",
  },
  lg: {
    indicator: "w-10 h-10 text-base",
    label: "text-base",
    desc: "text-sm",
  },
};

export default function StepIndicator({
  steps,
  currentStep,
  orientation = "horizontal",
  size = "md",
  className,
}: StepIndicatorProps) {
  const getStatus = (index: number): StepStatus => {
    if (index < currentStep) return "done";
    if (index === currentStep) return "active";
    return "pending";
  };

  const sz = sizeClasses[size];

  if (orientation === "vertical") {
    return (
      <div className={cn("flex flex-col gap-1", className)}>
        {steps.map((step, index) => {
          const status = step.status || getStatus(index);
          const isLast = index === steps.length - 1;
          return (
            <div key={step.id} className="flex gap-4">
              <div className="flex flex-col items-center">
                <StepIndicatorDot
                  status={status}
                  index={index}
                  size={sz.indicator}
                />
                {!isLast && (
                  <StepConnectorVertical status={getStatus(index + 1)} />
                )}
              </div>
              <div className="flex-1 pb-6 pt-0.5">
                <p
                  className={cn(
                    "font-medium",
                    sz.label,
                    status === "pending"
                      ? "text-gray-400"
                      : status === "active"
                      ? "text-brand-primary"
                      : "text-brand-text"
                  )}
                >
                  {step.label}
                </p>
                {step.description && (
                  <p
                    className={cn(
                      "mt-1",
                      sz.desc,
                      status === "pending"
                        ? "text-gray-400"
                        : "text-brand-text-muted"
                    )}
                  >
                    {step.description}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className={cn("flex items-start justify-between", className)}>
      {steps.map((step, index) => {
        const status = step.status || getStatus(index);
        const isLast = index === steps.length - 1;
        return (
          <div key={step.id} className="flex-1 flex items-start">
            <div className="flex flex-col items-center flex-1">
              <div className="flex items-center w-full">
                <StepIndicatorDot
                  status={status}
                  index={index}
                  size={sz.indicator}
                />
                {!isLast && (
                  <StepConnectorHorizontal status={getStatus(index + 1)} />
                )}
              </div>
              <div className="mt-3 text-center">
                <p
                  className={cn(
                    "font-medium",
                    sz.label,
                    status === "pending"
                      ? "text-gray-400"
                      : status === "active"
                      ? "text-brand-primary"
                      : "text-brand-text"
                  )}
                >
                  {step.label}
                </p>
                {step.description && (
                  <p
                    className={cn(
                      "mt-1 max-w-[140px]",
                      sz.desc,
                      status === "pending"
                        ? "text-gray-400"
                        : "text-brand-text-muted"
                    )}
                  >
                    {step.description}
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function StepIndicatorDot({
  status,
  index,
  size,
}: {
  status: StepStatus;
  index: number;
  size: string;
}) {
  return (
    <div
      className={cn(
        "rounded-full flex items-center justify-center shrink-0 z-10 font-semibold transition-all duration-300",
        size,
        status === "done" && "bg-gold-gradient text-white shadow-gold",
        status === "active" &&
          "bg-brand-gradient text-white shadow-card ring-4 ring-rose-100",
        status === "pending" && "bg-gray-100 text-gray-400"
      )}
    >
      {status === "done" ? (
        <Check className={cn("w-4 h-4")} />
      ) : (
        index + 1
      )}
    </div>
  );
}

function StepConnectorHorizontal({ status }: { status: StepStatus }) {
  return (
    <div className="flex-1 mx-3 h-0.5 rounded-full overflow-hidden bg-gray-100">
      <div
        className={cn(
          "h-full transition-all duration-500",
          status === "pending" ? "w-0" : "w-full",
          status === "done" && "bg-gold-gradient",
          status === "active" && "bg-brand-gradient"
        )}
      />
    </div>
  );
}

function StepConnectorVertical({ status }: { status: StepStatus }) {
  return (
    <div className="w-0.5 flex-1 rounded-full overflow-hidden bg-gray-100 my-1 min-h-[24px]">
      <div
        className={cn(
          "w-full transition-all duration-500",
          status === "pending" ? "h-0" : "h-full",
          status === "done" && "bg-gold-gradient",
          status === "active" && "bg-brand-gradient"
        )}
      />
    </div>
  );
}
