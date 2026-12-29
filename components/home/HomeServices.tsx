import ServiceCard from "@/components/cards/ServiceCard";
import { HomeSection, Shelf, type HomeSectionProps } from "@/components/home/HomeSection";
import { Txt } from "@/components/ui";
import { useSectionServices } from "@/hooks/useSectionServices";
import { pinned } from "@/utils/homeRows";
import { router } from "expo-router";
import React from "react";
import { StyleSheet } from "react-native";

export function HomeServices({ config, inset }: HomeSectionProps) {
  const services = useSectionServices();
  if (!services.length) return null;
  const shown = pinned(services, config.featured, (service) => service.id).slice(0, config.limit ?? 8);
  return (
    <HomeSection
      config={config}
      inset={inset}
      title="Need a hand? Book a pro."
      subtitle="Local providers for repairs, events, beauty, lessons and more, booked and paid for through ODOS."
      actionLabel="All services"
      onAction={() => router.push("/(root)/screens/services")}
    >
      <Shelf inset={inset} gap={14}>
        {shown.map((service) => (
          <ServiceCard key={service.id} service={service} width={236} />
        ))}
      </Shelf>
      <Txt variant="small" color="muted" style={[styles.note, { paddingHorizontal: inset }]}>
        Providers are paid only when the job is done.
      </Txt>
    </HomeSection>
  );
}

const styles = StyleSheet.create({ note: { marginTop: 14 } });
