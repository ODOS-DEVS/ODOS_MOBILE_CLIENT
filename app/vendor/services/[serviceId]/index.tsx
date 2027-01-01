import { ListingHub } from "@/components/vendor/services/ListingHub";
import { useLocalSearchParams } from "expo-router";
import React from "react";

export default function Screen() {
  const { serviceId = "" } = useLocalSearchParams<{ serviceId: string }>();
  return <ListingHub serviceId={serviceId} />;
}
