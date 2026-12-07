"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getVendorBankDetails,
  updateVendorBankDetails,
  BankPayload,
} from "./bank.service";

export const useVendorBank = () => {
  return useQuery({
    queryKey: ["vendor-bank-details"],
    queryFn: getVendorBankDetails,
    staleTime: 30000,
    refetchOnWindowFocus: false,
    retry: false,
  });
};

export const useUpdateVendorBank = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: BankPayload) => updateVendorBankDetails(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-bank-details"] });
      queryClient.invalidateQueries({ queryKey: ["current_user"] });
    },
  });
};
