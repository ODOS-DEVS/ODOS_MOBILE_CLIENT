import { CampaignCard } from "@/components/campaign/CampaignCard";
import { HomeSection, SectionWaiting, Shelf, type HomeSectionProps } from "@/components/home/HomeSection";
import { useMerchandisingCampaigns } from "@/hooks/useMerchandisingCampaigns";
import { CAMPAIGN_POSTERS, pinned } from "@/utils/homeRows";
import { router } from "expo-router";
import React from "react";
import { View } from "react-native";

const openAll = () => router.push("/(root)/screens/campaigns");

export function HomeCampaigns({ config, inset, width }: HomeSectionProps & { width: number }) {
  const { campaigns, isLoading, problem } = useMerchandisingCampaigns({ limit: 6 });
  const inner = width - inset * 2;
  if (isLoading) return <SectionWaiting inset={inset} height={(inner * 9) / 16} label="campaigns" />;
  const shown = pinned(campaigns.slice(CAMPAIGN_POSTERS), config.featured, (campaign) => campaign.slug).slice(0, config.limit ?? 6);
  if (problem || !shown.length) return null;

  if (shown.length === 1) {
    return (
      <HomeSection config={config} inset={inset} title="On now" actionLabel="See all" onAction={openAll}>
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
      title="On now"
      actionLabel="See all"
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
