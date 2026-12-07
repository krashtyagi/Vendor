"use client";
import { AppSidebar } from "@/components/app-sidebar";

import { SiteHeader } from "@/components/site-header";
import { ErrorBoundary } from "react-error-boundary";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

import { CompactFooter } from "@/components/footer/compactfooter";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import LogoLoader from "@/components/loaders/logoloader";
import { ChartRangesProvider } from "@/context/auth/ChartRangesProvider";
import { vendorAccessToken } from "@/services/auth";
import { VendorNoticeBanner } from "@/components/vendor-notice-banner";
import { CompleteProfilePrompt } from "@/components/complete-profile-prompt";
import { useVendorProfileStatus } from "@/hooks/use-vendor-profile-status";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { useCurrentUser } from "@/services/queryes";

export default function Page({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ok, setOk] = useState(false);
  const { data: userRes, isLoading, refetch } = useCurrentUser();
  const { isResolved, isProfileIncomplete } = useVendorProfileStatus();

  const user = userRes?.data;
  const isVendor = Boolean(
    user && (user.vendor || user.role === "vendor" || user.isVendor),
  );
  const hasVendorToken =
    typeof window !== "undefined" &&
    Boolean(localStorage.getItem(vendorAccessToken));

  // If token is stored in localStorage but query hasn't populated, refetch
  useEffect(() => {
    if (hasVendorToken && !user && !isLoading) {
      refetch();
    }
  }, [hasVendorToken, user, isLoading, refetch]);

  useEffect(() => {
    if (isLoading) return;

    if (!hasVendorToken) {
      setOk(false);
      router.replace("/login");
      return;
    }

    if (user && !isVendor) {
      setOk(false);
      router.replace("/login");
      return;
    }

    if (user && isVendor) {
      const isBlocked =
        user?.vendor?.isBlocked ||
        user?.vendor?.isTemporarilyDisabled ||
        user?.vendor?.status === "blocked";

      if (isBlocked) {
        setOk(true);
        return;
      }

      const status = user?.vendor?.status || user?.status || localStorage.getItem("status");
      if (status === "draft" || status === "rejected") {
        router.replace("/signup/process");
        return;
      }
      setOk(true);
    }
  }, [hasVendorToken, isVendor, user, isLoading, router]);

  if (!ok || !hasVendorToken || !isVendor) return <LogoLoader />;

  if (
    user?.vendor?.isBlocked ||
    user?.vendor?.isTemporarilyDisabled ||
    user?.vendor?.status === "blocked"
  ) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-6 text-center text-white">
        <div className="w-16 h-16 rounded-full bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mb-4">
          <ShieldAlert className="w-8 h-8 text-rose-400" />
        </div>
        <h1 className="text-2xl font-serif font-medium text-white mb-2">
          Account Temporarily Disabled
        </h1>
        <p className="text-zinc-400 text-sm max-w-md mb-6 leading-relaxed">
          {user?.vendor?.blockReason ||
            "Your vendor account was temporarily disabled because no property was added within 10 days of registration. Please contact our support team or administrator to reactivate your account."}
        </p>
        <Button
          variant="outline"
          className="rounded-full border-white/20 bg-white/5 text-white hover:bg-white/10 text-xs px-6"
          onClick={() => {
            if (typeof window !== "undefined") {
              localStorage.clear();
            }
            router.push("/login");
          }}
        >
          Return to Login
        </Button>
      </div>
    );
  }

  const isUnlockedRoute =
    pathname?.startsWith("/settings") || pathname?.startsWith("/profile");
  const isDedicatedRoomSetupRoute = pathname?.startsWith("/rooms");
  const shouldBlurScreen =
    isResolved &&
    isProfileIncomplete &&
    !isUnlockedRoute &&
    !isDedicatedRoomSetupRoute;

  return (
    <SidebarProvider
      defaultOpen={true}
      style={
        {
          "--sidebar-width": "16rem",
          "--header-height": "4rem",
        } as React.CSSProperties
      }
    >
      <AppSidebar variant="sidebar" className="border-border bg-background" />
      <SidebarInset className="bg-gray-50 dark:bg-zinc-900 w-full min-w-0 max-w-full overflow-x-hidden">
        <ErrorBoundary fallback={<div>Something went wrong</div>}>
          <SiteHeader />
        </ErrorBoundary>
        <ChartRangesProvider>
          <div className="flex flex-1 flex-col px-2 w-full min-w-0 max-w-full overflow-x-hidden">
            <div className="@container/main flex flex-1 flex-col gap-2 w-full min-w-0 max-w-full">
              <VendorNoticeBanner />
              <div className="relative flex-1 flex flex-col min-h-[calc(100vh-8.5rem)]">
                <div
                  className={cn(
                    "flex-1 flex flex-col transition-all duration-300",
                    shouldBlurScreen &&
                      "blur-[6px] opacity-50 pointer-events-none select-none max-h-[calc(100vh-8.5rem)] overflow-hidden"
                  )}
                  aria-hidden={shouldBlurScreen || undefined}
                >
                  {children}
                </div>

                {shouldBlurScreen && (
                  <div className="absolute inset-0 z-30 flex items-start sm:items-center justify-center overflow-y-auto bg-background/55 dark:bg-zinc-950/65 backdrop-blur-md rounded-2xl p-2 sm:p-6">
                    <CompleteProfilePrompt variant="overlay" />
                  </div>
                )}
              </div>
              <CompactFooter />
            </div>
          </div>
        </ChartRangesProvider>
      </SidebarInset>
    </SidebarProvider>
  );
}
