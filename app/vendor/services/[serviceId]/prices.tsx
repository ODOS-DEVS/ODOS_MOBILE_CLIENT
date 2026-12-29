import { MenuPage } from "@/components/vendor/services/MenuPage";
import { useLocalSearchParams } from "expo-router";
import React from "react";

export default function Screen() {
  const { serviceId = "" } = useLocalSearchParams<{ serviceId: string }>();
  return <MenuPage serviceId={serviceId} />;
}
