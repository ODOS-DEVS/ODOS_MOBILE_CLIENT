import ServiceCard from "@/components/cards/ServiceCard";
import { SectionHeader } from "@/components/ui";
import type { ServiceSummary } from "@/types/service";
import React from "react";
import { FlatList, View } from "react-native";

const WIDTH = 240;

export function ServiceRail({
  title,
  description,
  services,
  inset,
  showBooking,
  onSeeAll,
}: {
  title: string;
  description?: string;
  services: ServiceSummary[];
  inset: number;
  showBooking?: boolean;
  onSeeAll?: () => void;
}) {
  return (
    <View>
      <View style={{ paddingHorizontal: inset }}>
        <SectionHeader title={title} description={description} onAction={onSeeAll} />
      </View>
      <FlatList
        horizontal
        data={services}
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: inset, gap: 14 }}
        renderItem={({ item }) => <ServiceCard service={item} width={WIDTH} showBooking={showBooking} />}
      />
    </View>
  );
}
