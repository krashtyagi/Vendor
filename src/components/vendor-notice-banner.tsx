"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useVendorProfileStatus } from "@/hooks/use-vendor-profile-status";
import {
  AlertCircle,
  Building2,
  ArrowRight,
  CreditCard,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export function VendorNoticeBanner() {
  const router = useRouter();
  const { isResolved, hasNoProperty, isBankMissing, daysRemaining } =
    useVendorProfileStatus();

  if (!isResolved || (!hasNoProperty && !isBankMissing)) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2 mb-2">
      {/* 1. Missing Property Notice */}
      {hasNoProperty && (
        <div className="rounded-2xl border border-border/60 bg-card/85 dark:bg-zinc-900/80 backdrop-blur-xl px-4 py-3 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-muted/60 border border-border/50 flex items-center justify-center shrink-0 text-foreground">
                <AlertCircle className="h-4 w-4" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm font-semibold text-foreground">
                    First add your hotel or property to access the full dashboard
                  </h4>
                  {daysRemaining !== null && daysRemaining !== undefined && (
                    <span className="text-[11px] font-medium text-muted-foreground bg-muted/70 px-2 py-0.5 rounded-md">
                      {daysRemaining === 0
                        ? "Expires today"
                        : `${daysRemaining} days remaining`}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
                  You skipped adding a property during registration. Add at least one property within 10 days to keep your partner account active.
                </p>
              </div>
            </div>

            <Button
              size="sm"
              onClick={() => router.push("/settings/add-property")}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs rounded-xl px-3.5 h-8 shrink-0 flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Add Property</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* 2. Missing Bank Account Notice (when property already exists) */}
      {!hasNoProperty && isBankMissing && (
        <div className="rounded-2xl border border-border/60 bg-card/85 dark:bg-zinc-900/80 backdrop-blur-xl px-4 py-2.5 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <CreditCard className="h-4 w-4 text-muted-foreground shrink-0" />
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  Bank account pending:
                </span>{" "}
                Add your settlement bank details in settings to enable booking payouts.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/settings?tab=bank")}
              className="text-xs h-8 rounded-xl border-border/70 hover:bg-muted shrink-0 cursor-pointer"
            >
              Add Bank Account
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default VendorNoticeBanner;
