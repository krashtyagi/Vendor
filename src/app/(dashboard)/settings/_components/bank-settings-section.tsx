"use client";

import React, { useState, useEffect } from "react";
import { useVendorBank, useUpdateVendorBank } from "@/services/bank.query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CreditCard,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  Loader2,
  Save,
  ShieldCheck,
  Building,
} from "lucide-react";
import { toast } from "sonner";

export function BankSettingsSection() {
  const { data: bankRes, isLoading, refetch } = useVendorBank();
  const updateMutation = useUpdateVendorBank();

  const bank = bankRes?.data;
  const verificationStatus = bank?.verificationStatus || "not_added";

  const [accountHolderName, setAccountHolderName] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [branchName, setBranchName] = useState("");
  const [upiId, setUpiId] = useState("");

  useEffect(() => {
    if (bank) {
      setAccountHolderName(bank.accountHolderName || "");
      setBankName(bank.bankName || "");
      setAccountNumber(bank.accountNumber || "");
      setIfscCode(bank.ifscCode || "");
      setBranchName(bank.branchName || "");
      setUpiId(bank.upiId || "");
    }
  }, [bank]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!accountHolderName.trim()) {
      toast.error("Please enter Account Holder Name");
      return;
    }
    if (!bankName.trim()) {
      toast.error("Please enter Bank Name");
      return;
    }
    if (!accountNumber.trim()) {
      toast.error("Please enter Account Number");
      return;
    }
    if (!ifscCode.trim()) {
      toast.error("Please enter IFSC Code");
      return;
    }

    try {
      await updateMutation.mutateAsync({
        accountHolderName: accountHolderName.trim(),
        bankName: bankName.trim(),
        accountNumber: accountNumber.trim(),
        ifscCode: ifscCode.trim().toUpperCase(),
        branchName: branchName.trim(),
        upiId: upiId.trim(),
      });
      toast.success("Bank details saved successfully! Submitted for verification.");
      refetch();
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || err?.message || "Failed to save bank details"
      );
    }
  };

  const getStatusBadge = () => {
    switch (verificationStatus) {
      case "verified":
        return (
          <Badge className="bg-emerald-500/15 text-emerald-500 border-emerald-500/30 gap-1.5 text-xs py-1 px-3">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Verified for Payouts</span>
          </Badge>
        );
      case "rejected":
        return (
          <Badge className="bg-rose-500/15 text-rose-500 border-rose-500/30 gap-1.5 text-xs py-1 px-3">
            <XCircle className="w-3.5 h-3.5" />
            <span>Rejected - Update Required</span>
          </Badge>
        );
      case "pending":
        return (
          <Badge className="bg-amber-500/15 text-amber-500 border-amber-500/30 gap-1.5 text-xs py-1 px-3">
            <Clock className="w-3.5 h-3.5" />
            <span>Verification Pending</span>
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-zinc-400 border-zinc-700 gap-1.5 text-xs py-1 px-3">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Not Configured</span>
          </Badge>
        );
    }
  };

  if (isLoading) {
    return (
      <Card className="rounded-3xl border border-border/60 p-8 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
        <span className="ml-2 text-xs text-muted-foreground">Loading bank details...</span>
      </Card>
    );
  }

  return (
    <Card className="rounded-3xl border border-border/60 bg-card/75 dark:bg-zinc-900/70 backdrop-blur-xl shadow-xs overflow-hidden">
      <CardHeader className="p-4 sm:p-6 pb-4 border-b border-border/40">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div>
            <CardTitle className="text-base sm:text-lg font-bold flex items-center gap-2.5 text-foreground">
              <div className="h-8 w-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <CreditCard className="h-4 w-4" />
              </div>
              <span>Settlement Bank Account</span>
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-1">
              Configure your bank account for booking payouts and financial settlements.
            </CardDescription>
          </div>
          <div>{getStatusBadge()}</div>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-6 space-y-6">
        {verificationStatus === "rejected" && bank?.adminRemark && (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-400 mt-0.5" />
            <div>
              <p className="font-semibold text-rose-200">Rejection Reason:</p>
              <p className="mt-0.5 leading-relaxed">{bank.adminRemark}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Account Holder Name *</Label>
              <Input
                value={accountHolderName}
                onChange={(e) => setAccountHolderName(e.target.value)}
                placeholder="e.g. John Doe"
                className="h-10 text-xs rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Bank Name *</Label>
              <Input
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="e.g. HDFC Bank, State Bank of India"
                className="h-10 text-xs rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Account Number *</Label>
              <Input
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="Enter bank account number"
                className="h-10 text-xs rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">IFSC Code *</Label>
              <Input
                value={ifscCode}
                onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                placeholder="e.g. HDFC0001234"
                className="h-10 text-xs rounded-xl uppercase"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Branch Name</Label>
              <Input
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="e.g. Connaught Place Branch"
                className="h-10 text-xs rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">UPI ID (Optional)</Label>
              <Input
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="e.g. username@upi"
                className="h-10 text-xs rounded-xl"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <Button
              type="submit"
              disabled={updateMutation.isPending}
              className="bg-[#0084ff] hover:bg-[#0074e8] text-white font-medium text-xs rounded-xl px-5 h-10 shadow-sm flex items-center gap-2"
            >
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Bank Details</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export default BankSettingsSection;
