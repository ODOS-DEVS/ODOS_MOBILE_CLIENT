import { Icon, Media, Press, Txt, type IconName } from "@/components/ui";
import { clothFor, radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { MerchandisingCampaignItem } from "@/hooks/useMerchandisingCampaigns";
import { trackPromoClick } from "@/services/promoTracking";
import { campaignTiming } from "@/utils/campaignTiming";
import { inkFor } from "@/utils/contrast";
import { navigateToMerchandisingCampaign } from "@/utils/promoNavigation";
import React from "react";
import { StyleSheet, View } from "react-native";

/** The campaign's own colour, or a cloth when it has none, with words on it that can be read. */
export function useCampaignInk({ themeColor, slug }: Pick<MerchandisingCampaignItem, "themeColor" | "slug">) {
  const { colors } = useTheme();
  if (!themeColor) return clothFor(slug);
  return { fill: themeColor, ink: inkFor(themeColor) === "light" ? colors.onImage : colors.alwaysDark };
}

export function CampaignFact({ icon, ink, children }: { icon: IconName; ink: string; children: string }) {
  return (
    <View style={styles.fact}>
      <Icon name={icon} size={16} color={ink} />
      <Txt variant="small" weight="semibold" tabular style={{ color: ink }}>
        {children}
      </Txt>
    </View>
  );
}

export const productsWord = (count: number) => `${count} ${count === 1 ? "product" : "products"}`;

/** One shopping event as a poster: its art, then its name and how long it has left on its own colour. */
export function CampaignCard({ campaign, width, sourceScreen }: { campaign: MerchandisingCampaignItem; width: number; sourceScreen: string }) {
  const { fill, ink } = useCampaignInk(campaign);
  const timing = campaignTiming(campaign);
  return (
    <Press
      sink={0.98}
      onPress={() => {
        void trackPromoClick({ entityType: "campaign", entityId: campaign.id, sourceScreen });
        navigateToMerchandisingCampaign(campaign.slug, campaign.title);
      }}
      accessibilityLabel={[campaign.title, timing?.label].filter(Boolean).join(", ")}
      accessibilityHint="Opens the campaign"
      style={[styles.poster, { width, backgroundColor: fill }]}
    >
      <Media source={campaign.bannerImageUrl ?? campaign.thumbnailImageUrl} name={campaign.title} width={width} style={styles.art} />
      <View style={[styles.sign, { backgroundColor: fill }]}>
        <Txt variant="title" accessibilityRole="none" numberOfLines={2} maxFontSizeMultiplier={1.3} style={[styles.title, { color: ink }]}>
          {campaign.title}
        </Txt>
        {campaign.subtitle ? (
          <Txt variant="label" weight="medium" numberOfLines={2} style={{ color: ink }}>
            {campaign.subtitle}
          </Txt>
        ) : null}
        <View style={styles.facts}>
          {timing ? (
            <CampaignFact icon="clock" ink={ink}>
              {timing.label}
            </CampaignFact>
          ) : null}
          {campaign.productCount > 0 ? (
            <CampaignFact icon="package" ink={ink}>
              {productsWord(campaign.productCount)}
            </CampaignFact>
          ) : null}
        </View>
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  poster: { borderRadius: radius.xl, borderCurve: "continuous", overflow: "hidden" },
  art: { aspectRatio: 16 / 11 },
  sign: { flexGrow: 1, gap: 4, marginTop: -radius.xl, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderCurve: "continuous", padding: 20 },
  title: { fontSize: 25, lineHeight: 30 },
  facts: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 4, marginTop: 6 },
  fact: { flexDirection: "row", alignItems: "center", gap: 6 },
});
