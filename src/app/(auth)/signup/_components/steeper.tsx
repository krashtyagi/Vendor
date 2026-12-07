"use client";

import React from "react";
import { Check, Briefcase, Landmark, Building2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";

export interface StepItem {
  id: number;
  title: string;
  subtitle: string;
  icon: React.ElementType;
}

const steps: StepItem[] = [
  {
    id: 1,
    title: "Business Profile",
    subtitle: "Identity & KYC",
    icon: Briefcase,
  },
  {
    id: 2,
    title: "Bank Account",
    subtitle: "Payouts & IFSC",
    icon: Landmark,
  },
  {
    id: 3,
    title: "Property Setup",
    subtitle: "Rooms & Photos",
    icon: Building2,
  },
];

interface AnimatedStepperProps {
  currentStep?: number;
  className?: string;
}

export default function AnimatedStepper({
  currentStep = 2,
  className,
}: AnimatedStepperProps) {
  const { currStep } = useAuthStore();

  // Mapping currentStep (DB stores 2 = Step 1, 3 = Step 2, 4 = Step 3)
  const activeStepId = currStep ?? currentStep;
  const localIndex = activeStepId >= 4 ? 2 : activeStepId === 3 ? 1 : 0;

  const horizontalProgressPercent = (localIndex / (steps.length - 1)) * 100;

  return (
    <div
      className={cn(
        "w-full md:h-full select-none transition-all duration-300",
        className
      )}
    >
      {/* 📱 MOBILE (< 768px): Fixed Horizontal Steps Timeline */}
      <div className="md:hidden rounded-xl bg-zinc-950/95 border border-white/10 backdrop-blur-xl px-3.5 py-3 shadow-lg">
        <div className="relative flex items-start justify-between">
          {/* Connecting Horizontal Line */}
          <div className="absolute top-4 left-7 right-7 h-[2px] bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0084ff] transition-all duration-500 ease-out"
              style={{ width: `${horizontalProgressPercent}%` }}
            />
          </div>

          {steps.map((step, index) => {
            const isCompleted = index < localIndex;
            const isActive = index === localIndex;
            const Icon = step.icon;

            return (
              <div
                key={step.id}
                className="relative z-10 flex flex-col items-center text-center w-1/3 px-1"
              >
                <div
                  className={cn(
                    "w-8 h-8 rounded-full border flex items-center justify-center transition-all duration-300 bg-zinc-950",
                    isCompleted &&
                      "border-white/30 bg-zinc-800 text-white",
                    isActive &&
                      "border-[#0084ff] bg-[#0084ff]/15 text-[#0084ff]",
                    !isCompleted &&
                      !isActive &&
                      "border-zinc-800 text-zinc-500 bg-zinc-900"
                  )}
                >
                  {isCompleted ? (
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  ) : (
                    <Icon className="w-3.5 h-3.5" />
                  )}
                </div>

                <p
                  className={cn(
                    "mt-1.5 text-[11px] font-medium leading-tight truncate max-w-full",
                    isActive || isCompleted ? "text-white" : "text-zinc-500"
                  )}
                >
                  {step.title.split(" ")[0]}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 💻 TABLET & PC (>= 768px): Full-Height Vertical Steps Timeline */}
      <div className="hidden md:flex md:flex-col md:h-full rounded-2xl p-5 backdrop-blur-2xl bg-zinc-950/85 border border-white/10 shadow-xl">
        <div className="mb-6 pb-3.5 border-b border-white/10 shrink-0">
          <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-400">
            Onboarding Steps
          </p>
          <p className="text-xs font-medium text-white mt-1">
            Step {localIndex + 1} of {steps.length}
          </p>
        </div>

        <div className="flex-1 flex flex-col">
          {steps.map((step, index) => {
            const isCompleted = index < localIndex;
            const isActive = index === localIndex;
            const isLast = index === steps.length - 1;
            const Icon = step.icon;

            return (
              <div
                key={step.id}
                className={cn(
                  "flex items-stretch gap-3.5",
                  !isLast && "flex-1"
                )}
              >
                {/* Left Node + Vertical Connector */}
                <div className="flex flex-col items-center">
                  <div
                    className={cn(
                      "w-9 h-9 rounded-full border flex items-center justify-center shrink-0 transition-all duration-300",
                      isCompleted &&
                        "border-white/30 bg-zinc-800 text-white",
                      isActive &&
                        "border-[#0084ff] bg-[#0084ff]/15 text-[#0084ff]",
                      !isCompleted &&
                        !isActive &&
                        "border-zinc-800 bg-zinc-900/70 text-zinc-500"
                    )}
                  >
                    {isCompleted ? (
                      <Check className="w-4 h-4 stroke-[2.5]" />
                    ) : (
                      <Icon className="w-4 h-4" />
                    )}
                  </div>

                  {!isLast && (
                    <div className="w-[2px] flex-1 min-h-8 my-2 bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className={cn(
                          "w-full transition-all duration-500 bg-[#0084ff]",
                          isCompleted ? "h-full" : "h-0"
                        )}
                      />
                    </div>
                  )}
                </div>

                {/* Right Step Info */}
                <div className={cn("pt-1 min-w-0", !isLast && "pb-6")}>
                  <p
                    className={cn(
                      "text-xs font-semibold leading-tight transition-colors",
                      isActive || isCompleted ? "text-white" : "text-zinc-500"
                    )}
                  >
                    {step.title}
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                    {step.subtitle}
                  </p>
                  <p
                    className={cn(
                      "text-[10px] mt-1 font-medium",
                      isActive
                        ? "text-[#0084ff]"
                        : isCompleted
                          ? "text-zinc-300"
                          : "text-zinc-600"
                    )}
                  >
                    {isCompleted
                      ? "Completed"
                      : isActive
                        ? "In progress"
                        : "Upcoming"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 pt-3.5 border-t border-white/10 shrink-0">
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            Your progress is saved automatically at each step.
          </p>
        </div>
      </div>
    </div>
  );
}
