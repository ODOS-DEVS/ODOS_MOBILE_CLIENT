import { ErrorState } from "@/components/ui";
import { SellerScreen, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { ServiceForm } from "@/components/vendor/services/ServiceForm";
import { useListing } from "@/components/vendor/services/useListing";
import { useLocalSearchParams } from "expo-router";
import React from "react";

/** The form fills in once, so it waits for the whole listing. */
export default function EditServiceScreen() {
  const { serviceId = "" } = useLocalSearchParams<{ serviceId: string }>();
  const { data, error, refresh, isRefreshing } = useListing(serviceId);
  if (data) return <ServiceForm key={data.id} service={data} />;
  return (
    <SellerScreen title="Edit service">
      {error ? <ErrorState error={error} title="We couldn’t open that listing" retrying={isRefreshing} onRetry={() => void refresh()} /> : <SellerSkeleton rows={5} />}
    </SellerScreen>
  );
}
