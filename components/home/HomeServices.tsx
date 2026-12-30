import ServiceCard from "@/components/cards/ServiceCard";
import { HomeSection, Shelf, type HomeSectionProps } from "@/components/home/HomeSection";
import { useSectionServices } from "@/hooks/useSectionServices";
import { pinned } from "@/utils/homeRows";
import { router } from "expo-router";
import React from "react";

export function HomeServices({ config, inset }: HomeSectionProps) {
  const services = useSectionServices();
  if (!services.length) return null;
  const shown = pinned(services, config.featured, (service) => service.id).slice(0, config.limit ?? 8);
  return (
    <HomeSection
      config={config}
      inset={inset}
      title="Book a pro"
      actionLabel="See all"
      onAction={() => router.push("/(root)/screens/services")}
    >
      <Shelf inset={inset} gap={14}>
        {shown.map((service) => (
          <ServiceCard key={service.id} service={service} width={236} />
        ))}
      </Shelf>
    </HomeSection>
  );
}
