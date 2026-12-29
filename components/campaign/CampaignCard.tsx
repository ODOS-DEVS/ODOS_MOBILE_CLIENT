import { Icon, Media, Press, Txt, type IconName } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { MerchandisingCampaignItem } from "@/hooks/useMerchandisingCampaigns";
import { trackPromoClick } from "@/services/promoTracking";
import { campaignTiming } from "@/utils/campaignTiming";
import { inkFor } from "@/utils/contrast";
import { navigateToMerchandisingCampaign } from "@/utils/promoNavigation";
import React from "react";
import { StyleSheet, View } from "react-native";

/** The campaign's own colour, with words on it that can be read. */
export function useCampaignInk(themeColor?: string) {
  const { colors } = useTheme();
  if (!themeColor) return { fill: colors.foreground, ink: colors.background };
  return { fill: themeColor, ink: inkFor(themeColor) === "light" ? colors.onImage : colors.alwaysDark };
}

export function CampaignFact({ icon, children }: { icon: IconName; children: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.fact}>
      <Icon name={icon} size={14} color={colors.muted} />
      <Txt variant="small" weight="medium" tabular>
        {children}
      </Txt>
    </View>
  );
}

export const productsWord = (count: number) => `${count} ${count === 1 ? "product" : "products"}`;

/** One shopping event: its art, how long it has left, and how much is in it. */
export function CampaignCard({ campaign, width, sourceScreen }: { campaign: MerchandisingCampaignItem; width: number; sourceScreen: string }) {
  const { fill, ink } = useCampaignInk(campaign.themeColor);
  const timing = campaignTiming(campaign);
  return (
    <Press
      sink={0.99}
      onPress={() => {
        void trackPromoClick({ entityType: "campaign", entityId: campaign.id, sourceScreen });
        navigateToMerchandisingCampaign(campaign.slug, campaign.title);
      }}
      accessibilityLabel={[campaign.title, timing?.label].filter(Boolean).join(", ")}
      accessibilityHint="Opens the campaign"
      style={{ width }}
    >
      <Media source={campaign.bannerImageUrl ?? campaign.thumbnailImageUrl} name={campaign.title} width={width} style={styles.art}>
        {timing ? (
          <View style={[styles.tag, { backgroundColor: fill }]}>
            <Txt variant="caption" weight="semibold" tabular style={{ color: ink }}>
              {timing.label}
            </Txt>
          </View>
        ) : null}
      </Media>
      <Txt variant="heading" accessibilityRole="none" numberOfLines={2} style={styles.title}>
        {campaign.title}
      </Txt>
      {campaign.subtitle ? (
        <Txt variant="label" weight="regular" color="muted" numberOfLines={2}>
          {campaign.subtitle}
        </Txt>
      ) : null}
      {campaign.productCount > 0 ? (
        <View style={styles.facts}>
          <CampaignFact icon="package">{productsWord(campaign.productCount)}</CampaignFact>
        </View>
      ) : null}
    </Press>
  );
}

const styles = StyleSheet.create({
  art: { aspectRatio: 16 / 9, borderRadius: radius.lg },
  tag: { position: "absolute", top: 12, left: 12, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 5 },
  title: { marginTop: 14 },
  facts: { flexDirection: "row", flexWrap: "wrap", gap: 14, marginTop: 8 },
  fact: { flexDirection: "row", alignItems: "center", gap: 6 },
});
