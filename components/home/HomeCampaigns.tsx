import { CampaignCard } from "@/components/campaign/CampaignCard";
import { HomeSection, Shelf, type HomeSectionProps } from "@/components/home/HomeSection";
import { useMerchandisingCampaigns } from "@/hooks/useMerchandisingCampaigns";
import { HERO_CAMPAIGNS, pinned } from "@/utils/homeRows";
import { router } from "expo-router";
import React from "react";

/** The shopping events that are not already at the top of Home. */
export function HomeCampaigns({ config, inset, width, afterHero }: HomeSectionProps & { width: number; afterHero: boolean }) {
  const { campaigns } = useMerchandisingCampaigns({ limit: 8 });
  const shown = pinned(campaigns.slice(afterHero ? HERO_CAMPAIGNS : 0), config.featured, (campaign) => campaign.slug).slice(0, config.limit ?? 6);
  if (!shown.length) return null;
  const card = shown.length === 1 ? Math.min(width - inset * 2, 420) : 264;
  return (
    <HomeSection config={config} inset={inset} title="Campaigns" onAction={() => router.push("/(root)/screens/campaigns")}>
      <Shelf inset={inset}>
        {shown.map((campaign) => (
          <CampaignCard key={campaign.id} campaign={campaign} width={card} sourceScreen="home" />
        ))}
      </Shelf>
    </HomeSection>
  );
}
