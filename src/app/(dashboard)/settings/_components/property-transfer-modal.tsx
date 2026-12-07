"use client";

import React, { useState } from "react";
import {
  useVendorProperties,
  useMyPropertyTransfers,
  useRequestPropertyTransfer,
  useCancelPropertyTransfer,
} from "@/services/property.query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Send,
  Building2,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  ArrowRightLeft,
  X,
  Info,
} from "lucide-react";
import { toast } from "sonner";

export function PropertyTransferSection() {
  const { data: propertiesData } = useVendorProperties();
  const { data: transfersData, isLoading, refetch } = useMyPropertyTransfers();
  const requestMutation = useRequestPropertyTransfer();
  const cancelMutation = useCancelPropertyTransfer();

  const properties = propertiesData?.data?.properties || [];
  const sentRequests = transfersData?.data?.sent || [];

  const [selectedPropertyId, setSelectedPropertyId] = useState("");
  const [receiverEmail, setReceiverEmail] = useState("");
  const [reason, setReason] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedPropertyId) {
      toast.error("Please select a property to transfer");
      return;
    }
    if (!receiverEmail.trim()) {
      toast.error("Please enter the receiver's vendor email");
      return;
    }

    try {
      await requestMutation.mutateAsync({
        propertyId: selectedPropertyId,
        receiverEmail: receiverEmail.trim().toLowerCase(),
        reason: reason.trim(),
      });
      toast.success("Transfer request submitted for Admin verification!");
      setSelectedPropertyId("");
      setReceiverEmail("");
      setReason("");
      refetch();
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || err?.message || "Failed to submit transfer request"
      );
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await cancelMutation.mutateAsync(id);
      toast.success("Transfer request cancelled");
      refetch();
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || err?.message || "Failed to cancel transfer request"
      );
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <Badge className="bg-emerald-500/15 text-emerald-500 border-emerald-500/30 text-[10px]">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Approved
          </Badge>
        );
      case "rejected":
        return (
          <Badge className="bg-rose-500/15 text-rose-500 border-rose-500/30 text-[10px]">
            <XCircle className="w-3 h-3 mr-1" />
            Rejected
          </Badge>
        );
      case "cancelled":
        return (
          <Badge variant="outline" className="text-zinc-500 text-[10px]">
            Cancelled
          </Badge>
        );
      default:
        return (
          <Badge className="bg-amber-500/15 text-amber-500 border-amber-500/30 text-[10px]">
            <Clock className="w-3 h-3 mr-1" />
            Pending Admin Approval
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* ── New Transfer Request Card ── */}
      <Card className="rounded-3xl border border-border/60 bg-card/75 dark:bg-zinc-900/70 backdrop-blur-xl shadow-xs overflow-hidden">
        <CardHeader className="p-4 sm:p-6 pb-4 border-b border-border/40">
          <CardTitle className="text-base sm:text-lg font-bold flex items-center gap-2.5 text-foreground">
            <div className="h-8 w-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <ArrowRightLeft className="h-4 w-4" />
            </div>
            <span>Transfer Property to Another Vendor Account</span>
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground mt-1">
            Request to transfer ownership of your property and its associated data to another registered vendor account.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-4 sm:p-6 space-y-4">
          <div className="rounded-2xl border border-sky-500/25 bg-sky-500/10 p-3.5 text-xs text-zinc-600 dark:text-zinc-300 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-medium text-zinc-900 dark:text-zinc-100">Transfer Rules & Validation:</p>
              <ul className="list-disc list-inside space-y-0.5 text-zinc-500 dark:text-zinc-400">
                <li>Receiver must have an active, approved vendor account.</li>
                <li>Both accounts must offer the <strong>same service category</strong> (e.g. both hotels or both tours).</li>
                <li>Admin will review and approve the request before the property moves.</li>
              </ul>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Select Property to Transfer *</Label>
                <Select
                  value={selectedPropertyId}
                  onValueChange={setSelectedPropertyId}
                >
                  <SelectTrigger className="h-10 text-xs rounded-xl">
                    <SelectValue placeholder="Choose property..." />
                  </SelectTrigger>
                  <SelectContent>
                    {properties.map((p: any) => (
                      <SelectItem key={p._id} value={p._id} className="text-xs">
                        {p.name} {p.city ? `(${p.city})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Receiver Vendor Email *</Label>
                <Input
                  type="email"
                  value={receiverEmail}
                  onChange={(e) => setReceiverEmail(e.target.value)}
                  placeholder="receiver.vendor@example.com"
                  className="h-10 text-xs rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Reason for Transfer (Optional)</Label>
              <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Account consolidation, business restructuring..."
                className="h-10 text-xs rounded-xl"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <Button
                type="submit"
                disabled={requestMutation.isPending || properties.length === 0}
                className="bg-[#0084ff] hover:bg-[#0074e8] text-white font-medium text-xs rounded-xl px-5 h-10 shadow-sm flex items-center gap-2"
              >
                {requestMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Submitting Request...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Submit Transfer Request</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* ── Transfer Requests History Card ── */}
      <Card className="rounded-3xl border border-border/60 bg-card/75 dark:bg-zinc-900/70 backdrop-blur-xl shadow-xs overflow-hidden">
        <CardHeader className="p-4 sm:p-6 pb-4 border-b border-border/40">
          <CardTitle className="text-base font-bold text-foreground">
            Transfer Requests History
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground mt-0.5">
            Track status of properties you have requested to transfer.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-4 sm:p-6">
          {isLoading ? (
            <div className="py-6 flex justify-center text-xs text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              Loading transfer history...
            </div>
          ) : sentRequests.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground">
              No property transfer requests raised yet.
            </div>
          ) : (
            <div className="divide-y divide-border/40">
              {sentRequests.map((req: any) => (
                <div
                  key={req._id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs text-foreground">
                        {req.propertyName}
                      </span>
                      {getStatusBadge(req.status)}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Target Account: <span className="font-medium text-foreground">{req.receiverEmail}</span> • Service: <span className="capitalize">{req.serviceType}</span>
                    </p>
                    {req.adminRemark && (
                      <p className="text-[11px] text-zinc-500 italic">
                        Admin Note: {req.adminRemark}
                      </p>
                    )}
                  </div>

                  {req.status === "pending" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCancel(req._id)}
                      disabled={cancelMutation.isPending}
                      className="text-xs h-8 border-rose-500/30 text-rose-500 hover:bg-rose-500/10 self-start sm:self-center"
                    >
                      <X className="w-3.5 h-3.5 mr-1" />
                      Cancel Request
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default PropertyTransferSection;
