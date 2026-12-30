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

/** One shopping event: its picture, its name, and how long it has left. */
export function CampaignCard({ campaign, width, sourceScreen }: { campaign: MerchandisingCampaignItem; width: number; sourceScreen: string }) {
  const { colors } = useTheme();
  const timing = campaignTiming(campaign);
  const facts = [timing?.label, campaign.productCount > 0 ? productsWord(campaign.productCount) : null].filter(Boolean).join(", ");
  return (
    <Press
      sink={0.98}
      onPress={() => {
        void trackPromoClick({ entityType: "campaign", entityId: campaign.id, sourceScreen });
        navigateToMerchandisingCampaign(campaign.slug, campaign.title);
      }}
      accessibilityLabel={[campaign.title, facts].filter(Boolean).join(", ")}
      accessibilityHint="Opens the campaign"
      style={[styles.card, { width, borderColor: colors.line }]}
    >
      <Media source={campaign.bannerImageUrl ?? campaign.thumbnailImageUrl} name={campaign.title} width={width} style={styles.art} />
      <View style={styles.words}>
        <Txt variant="subheading" numberOfLines={1}>
          {campaign.title}
        </Txt>
        {campaign.subtitle ? (
          <Txt variant="small" color="muted" numberOfLines={1}>
            {campaign.subtitle}
          </Txt>
        ) : null}
        {facts ? (
          <Txt variant="caption" weight="semibold" color="accentInk" numberOfLines={1} tabular style={styles.facts}>
            {facts}
          </Txt>
        ) : null}
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", overflow: "hidden" },
  art: { aspectRatio: 2 },
  words: { gap: 1, padding: 12 },
  facts: { marginTop: 4 },
  fact: { flexDirection: "row", alignItems: "center", gap: 6 },
});
