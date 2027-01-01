import { PhotosPage } from "@/components/vendor/services/PhotosPage";
import { useLocalSearchParams } from "expo-router";
import React from "react";

export default function Screen() {
  const { serviceId = "" } = useLocalSearchParams<{ serviceId: string }>();
  return <PhotosPage serviceId={serviceId} />;
}
