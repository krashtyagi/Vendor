import { axiosApi } from "@/lib/axios";

export interface BankPayload {
  accountHolderName: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  branchName?: string;
  upiId?: string;
  bankProof?: {
    url?: string;
    public_id?: string;
    resource_type?: string;
  };
}

// Get bank details for authenticated vendor
export const getVendorBankDetails = async () => {
  const res = await axiosApi.get("/vendor-bank");
  return res.data;
};

// Add or update bank details from settings
export const updateVendorBankDetails = async (payload: BankPayload) => {
  const res = await axiosApi.put("/vendor-bank", payload);
  return res.data;
};
