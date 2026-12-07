"use client";

import { useCurrentUser } from "@/services/queryes";
import { useVendorProperties } from "@/services/property.query";

export interface VendorProfileStatus {
  isLoading: boolean;
  isResolved: boolean;
  hasExistingProperty: boolean;
  hasNoProperty: boolean;
  isBankMissing: boolean;
  isProfileIncomplete: boolean;
  serviceType: string;
  daysRemaining: number | null | undefined;
  activeServiceId: string;
}

/**
 * Resolves whether the authenticated vendor has completed setting up a property/service
 * and settlement bank details.
 */
export function useVendorProfileStatus(): VendorProfileStatus {
  const { data: userRes, isLoading: userLoading } = useCurrentUser();
  const { data: propertiesData, isLoading: propsLoading } = useVendorProperties();

  const user = userRes?.data;
  const vendor = user?.vendor;
  const approvedData = user?.approvedData;
  const properties = propertiesData?.data?.properties || [];

  const isLoading = !user && (userLoading || propsLoading);
  const isResolved = Boolean(user) && !userLoading && !propsLoading;

  const activeServiceId = String(
    approvedData?.hotelId ||
      approvedData?.tourId ||
      approvedData?.cabId ||
      approvedData?.bikeId ||
      approvedData?.adventureId ||
      approvedData?.companyId ||
      user?.serviceDetails?.id ||
      user?.serviceDetails?._id ||
      propertiesData?.data?.activePropertyId ||
      ""
  );

  // Do NOT treat vendor.propertyId (6-digit account code) as an added property listing
  const hasExistingProperty =
    properties.length > 0 ||
    Boolean(activeServiceId) ||
    Boolean(vendor?.hasPropertyAdded);

  const hasNoProperty = isResolved && !hasExistingProperty;

  const bankStatus = user?.bankStatus || (user?.bankDetails ? "added" : "not_added");
  const isBankMissing = isResolved && bankStatus === "not_added" && !user?.bankDetails;

  const serviceType = vendor?.serviceType || approvedData?.serviceType || "hotel";
  const daysRemaining = vendor?.daysRemaining;

  return {
    isLoading,
    isResolved,
    hasExistingProperty,
    hasNoProperty,
    isBankMissing,
    isProfileIncomplete: hasNoProperty,
    serviceType,
    daysRemaining,
    activeServiceId,
  };
}
