"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useVendorProfileStatus } from "@/hooks/use-vendor-profile-status";

interface CompleteProfilePromptProps {
  variant?: "page" | "overlay";
  className?: string;
}

const SERVICE_LABELS: Record<string, { singular: string; listingTitle: string }> = {
  hotel: { singular: "Hotel / Property", listingTitle: "Add Your Property" },
  tour: { singular: "Tour Company", listingTitle: "Setup Tour Company" },
  cab: { singular: "Cab Service", listingTitle: "Setup Cab Service" },
  bike: { singular: "Bike Rental", listingTitle: "Setup Bike Rental" },
  adventure: { singular: "Adventure Service", listingTitle: "Setup Adventure Service" },
};

/**
 * Clean monochrome editorial prompt matching settings/login styling
 * with Time management-rafiki.svg for incomplete vendor onboarding.
 */
export function CompleteProfilePrompt({
  variant = "page",
  className,
}: CompleteProfilePromptProps) {
  const router = useRouter();
  const { hasNoProperty, isBankMissing, serviceType, daysRemaining } =
    useVendorProfileStatus();

  const meta = SERVICE_LABELS[serviceType] || SERVICE_LABELS.hotel;
  const isOverlay = variant === "overlay";

  return (
    <div
      className={cn(
        "w-full flex items-center justify-center",
        isOverlay
          ? "p-2 sm:p-6"
          : "min-h-[calc(100vh-11rem)] py-8 px-3 sm:px-6",
        className
      )}
    >
      <div
        className={cn(
          "w-full rounded-2xl sm:rounded-3xl border border-border/60 bg-card/90 dark:bg-zinc-900/90 backdrop-blur-xl shadow-lg transition-all",
          isOverlay ? "max-w-lg p-6 sm:p-8" : "max-w-xl p-6 sm:p-10"
        )}
      >
        <div className="flex flex-col items-center text-center">
          {/* Quiet Editorial Kicker */}
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted-foreground mb-2">
            Partner Onboarding
            {daysRemaining !== null && daysRemaining !== undefined && (
              <>
                {" "}·{" "}
                <span className="text-foreground font-medium">
                  {daysRemaining === 0
                    ? "Expires today"
                    : `${daysRemaining} days left`}
                </span>
              </>
            )}
          </p>

          {/* Illustration */}
          <div
            className={cn(
              "relative flex items-center justify-center my-2",
              isOverlay ? "w-40 h-40 sm:w-48 sm:h-48" : "w-48 h-48 sm:w-60 sm:h-60"
            )}
          >
            <img
              src="/Time%20management-rafiki.svg"
              alt="Complete your vendor profile"
              className="w-full h-full object-contain select-none"
            />
          </div>

          {/* Stylish Serif Heading */}
          <h2
            className={cn(
              "font-serif font-medium tracking-tight text-foreground leading-tight mt-1",
              isOverlay ? "text-2xl sm:text-3xl" : "text-2xl sm:text-4xl"
            )}
          >
            Complete your partner profile
          </h2>

          <p className="mt-2.5 text-xs sm:text-sm text-muted-foreground max-w-md leading-relaxed">
            Finish setting up your{" "}
            <span className="text-foreground font-medium">{meta.singular}</span>
            {isBankMissing ? " and settlement bank details" : ""} to unlock rooms, reservations, calendar, invoices, and live analytics.
          </p>

          {/* Clean Neutral Setup Checklist */}
          <div className="mt-6 w-full max-w-md grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
            <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-muted/35 dark:bg-zinc-800/40 p-3">
              <div className="h-8 w-8 rounded-lg bg-background border border-border/60 flex items-center justify-center shrink-0 text-muted-foreground">
                {hasNoProperty ? (
                  <Clock className="h-4 w-4" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground truncate">
                  {meta.singular}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {hasNoProperty ? "Pending setup" : "Completed"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-muted/35 dark:bg-zinc-800/40 p-3">
              <div className="h-8 w-8 rounded-lg bg-background border border-border/60 flex items-center justify-center shrink-0 text-muted-foreground">
                {isBankMissing ? (
                  <CreditCard className="h-4 w-4" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground truncate">
                  Bank &amp; Payouts
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {isBankMissing ? "Pending details" : "Added"}
                </p>
              </div>
            </div>
          </div>

          {/* Clean Action Buttons */}
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5 w-full max-w-md">
            <Button
              size="sm"
              onClick={() => router.push("/settings/add-property")}
              className="w-full sm:flex-1 h-9 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold gap-2 shadow-xs cursor-pointer"
            >
              <Building2 className="h-4 w-4 shrink-0" />
              <span>{meta.listingTitle}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </Button>

            {isBankMissing && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/settings?tab=bank")}
                className="w-full sm:w-auto h-9 px-4 rounded-xl border-border/70 bg-background/60 hover:bg-muted text-xs font-medium gap-2 cursor-pointer shrink-0"
              >
                <CreditCard className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span>Add Bank Account</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default CompleteProfilePrompt;
