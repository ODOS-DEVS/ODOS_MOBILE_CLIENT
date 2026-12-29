import { CampaignCard } from "@/components/campaign/CampaignCard";
import { HomeSection, SectionWaiting, Shelf, type HomeSectionProps } from "@/components/home/HomeSection";
import { Button } from "@/components/ui";
import { useMerchandisingCampaigns } from "@/hooks/useMerchandisingCampaigns";
import { pinned } from "@/utils/homeRows";
import { router } from "expo-router";
import React from "react";
import { View } from "react-native";

const openAll = () => router.push("/(root)/screens/campaigns");

export function HomeCampaigns({ config, inset, width }: HomeSectionProps & { width: number }) {
  const { campaigns, isLoading, problem } = useMerchandisingCampaigns({ limit: 6 });
  const inner = width - inset * 2;
  if (isLoading) return <SectionWaiting inset={inset} height={(inner * 9) / 16} label="campaigns" />;
  if (problem) return null;
  const shown = pinned(campaigns, config.featured, (campaign) => campaign.slug).slice(0, config.limit ?? 6);

  if (!shown.length) {
    return (
      <HomeSection
        config={config}
        inset={inset}
        title="Promotions"
        subtitle="Seasonal events and everyday reductions from vendors across ODOS."
      >
        <View style={{ paddingHorizontal: inset, alignItems: "flex-start" }}>
          <Button label="Browse today’s deals" variant="outline" icon="badge-percent" onPress={() => router.push("/(root)/screens/deals")} />
        </View>
      </HomeSection>
    );
  }

  if (shown.length === 1) {
    return (
      <HomeSection config={config} inset={inset} title="On now at ODOS" actionLabel="All campaigns" onAction={openAll}>
        <View style={{ paddingHorizontal: inset }}>
          <CampaignCard campaign={shown[0]} width={inner} sourceScreen="home" />
        </View>
      </HomeSection>
    );
  }

  const card = Math.min(Math.round(inner * 0.86), 420);
  return (
    <HomeSection
      config={config}
      inset={inset}
      title="Choose the event that suits you"
      subtitle="Seasonal sales and curated collections running on ODOS right now."
      actionLabel="All campaigns"
      onAction={openAll}
    >
      <Shelf inset={inset} gap={14}>
        {shown.map((campaign) => (
          <CampaignCard key={campaign.id} campaign={campaign} width={card} sourceScreen="home" />
        ))}
      </Shelf>
    </HomeSection>
  );
}
