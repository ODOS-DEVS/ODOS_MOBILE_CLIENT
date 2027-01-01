import type { HomeSectionProps } from "@/components/home/HomeSection";
import { CarouselDots, Media, Press, Skeleton, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useMerchandisingCampaigns } from "@/hooks/useMerchandisingCampaigns";
import { usePromoBanners } from "@/hooks/usePromoBanners";
import { trackPromoClick, trackPromoImpression } from "@/services/promoTracking";
import { HERO_CAMPAIGNS } from "@/utils/homeRows";
import { navigateFromPromoBanner, navigateToMerchandisingCampaign } from "@/utils/promoNavigation";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

const GAP = 10;
const MOST = 6;

type Banner = { id: string; kind: "banner" | "campaign"; title: string; line?: string | null; action: string; photo?: string | null; open: () => void };

/** What is on now, one slim banner at a time. They wait to be swiped: nothing moves on its own. */
export function HomeHero({ config, inset, width, campaigns: withCampaigns, banners: withBanners }: HomeSectionProps & { width: number; campaigns: boolean; banners: boolean }) {
  const { colors } = useTheme();
  const { banners } = usePromoBanners();
  const { campaigns, isLoading } = useMerchandisingCampaigns({ limit: 8 });
  const [at, setAt] = useState(0);
  const card = Math.min(width - inset * 2, 560);
  const height = Math.round(Math.min(card * 0.42, 210));

  if (isLoading) {
    return (
      <View style={[styles.section, { paddingHorizontal: inset }]}>
        <Skeleton width={card} height={height} round={radius.lg} />
      </View>
    );
  }

  const shown: Banner[] = [
    ...(withCampaigns ? campaigns.slice(0, HERO_CAMPAIGNS) : []).map((campaign) => ({
      id: campaign.id,
      kind: "campaign" as const,
      title: campaign.title,
      line: campaign.subtitle,
      action: "Shop now",
      photo: campaign.bannerImageUrl ?? campaign.thumbnailImageUrl,
      open: () => navigateToMerchandisingCampaign(campaign.slug, campaign.title),
    })),
    ...(withBanners ? banners : []).map((banner) => ({
      id: banner.id,
      kind: "banner" as const,
      title: banner.title,
      line: banner.subtitle,
      action: banner.ctaLabel,
      photo: banner.imageUrl,
      open: () => navigateFromPromoBanner(banner, () => router.push("/(root)/screens/deals")),
    })),
  ].slice(0, config.limit ?? MOST);
  if (!shown.length) return null;

  return (
    <View style={styles.section}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={card + GAP}
        contentContainerStyle={{ paddingHorizontal: inset, gap: GAP }}
        onMomentumScrollEnd={(event) => setAt(Math.round(event.nativeEvent.contentOffset.x / (card + GAP)))}
      >
        {shown.map((banner) => (
          <Slide key={`${banner.kind}-${banner.id}`} banner={banner} width={card} height={height} dark={colors.alwaysDark} />
        ))}
      </ScrollView>
      {shown.length > 1 ? <CarouselDots count={shown.length} activeIndex={at} /> : null}
    </View>
  );
}

function Slide({ banner, width, height, dark }: { banner: Banner; width: number; height: number; dark: string }) {
  const { colors } = useTheme();
  useEffect(() => {
    void trackPromoImpression({ entityType: banner.kind, entityId: banner.id, sourceScreen: "home" });
  }, [banner.id, banner.kind]);
  return (
    <Press
      sink={0.99}
      onPress={() => {
        void trackPromoClick({ entityType: banner.kind, entityId: banner.id, sourceScreen: "home" });
        banner.open();
      }}
      accessibilityLabel={[banner.title, banner.line].filter(Boolean).join(". ")}
      accessibilityHint={banner.action}
      style={[styles.slide, { width, minHeight: height, backgroundColor: dark }]}
    >
      <View style={styles.words}>
        <Txt variant="heading" weight="extrabold" color="onImage" accessibilityRole="none" numberOfLines={2} maxFontSizeMultiplier={1.25} style={styles.title}>
          {banner.title}
        </Txt>
        {banner.line ? (
          <Txt variant="small" color="onImageMuted" numberOfLines={2} maxFontSizeMultiplier={1.25}>
            {banner.line}
          </Txt>
        ) : null}
        <View style={[styles.action, { backgroundColor: colors.accent }]}>
          <Txt variant="caption" weight="bold" color="accentForeground" numberOfLines={1} maxFontSizeMultiplier={1.25}>
            {banner.action}
          </Txt>
        </View>
      </View>
      {banner.photo ? <Media source={banner.photo} name={banner.title} width={width * 0.46} style={styles.photo} /> : null}
    </Press>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 18 },
  slide: { flexDirection: "row", borderRadius: radius.lg, borderCurve: "continuous", overflow: "hidden" },
  words: { flex: 1, justifyContent: "center", gap: 3, padding: 16 },
  title: { fontSize: 18, lineHeight: 23 },
  action: { alignSelf: "flex-start", borderRadius: 8, paddingHorizontal: 11, paddingVertical: 6, marginTop: 8 },
  photo: { width: "46%", alignSelf: "stretch" },
});
