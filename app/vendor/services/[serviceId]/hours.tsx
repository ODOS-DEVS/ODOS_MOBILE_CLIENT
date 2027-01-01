import { HoursPage } from "@/components/vendor/services/HoursPage";
import { useLocalSearchParams } from "expo-router";
import React from "react";

export default function Screen() {
  const { serviceId = "" } = useLocalSearchParams<{ serviceId: string }>();
  return <HoursPage serviceId={serviceId} />;
}
