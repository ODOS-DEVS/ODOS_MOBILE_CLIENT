import type { HomeSectionProps } from "@/components/home/HomeSection";
import { CarouselDots, Icon, Media, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { usePromoBanners, type PromoBannerItem } from "@/hooks/usePromoBanners";
import { trackPromoClick, trackPromoImpression } from "@/services/promoTracking";
import { inkFor, relativeLuminance } from "@/utils/contrast";
import { pinned } from "@/utils/homeRows";
import { navigateFromPromoBanner } from "@/utils/promoNavigation";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

const HEIGHT = 184;

function Banner({ banner, width }: { banner: PromoBannerItem; width: number }) {
  const { colors } = useTheme();
  // The colour was chosen by whoever made the banner, so the words follow it.
  const coloured = Boolean(banner.accent && relativeLuminance(banner.accent) !== null);
  const fill = coloured ? banner.accent! : colors.accentSoft;
  const ink = coloured ? (inkFor(banner.accent) === "light" ? colors.onImage : colors.alwaysDark) : colors.foreground;

  useEffect(() => {
    void trackPromoImpression({ entityType: "banner", entityId: banner.id, sourceScreen: "home" });
  }, [banner.id]);

  return (
    <Press
      sink={0.99}
      onPress={() => {
        void trackPromoClick({ entityType: "banner", entityId: banner.id, sourceScreen: "home" });
        navigateFromPromoBanner(banner, () => router.push("/(root)/screens/deals"));
      }}
      accessibilityLabel={[banner.title, banner.subtitle].filter(Boolean).join(". ")}
      accessibilityHint={banner.ctaLabel}
      style={[styles.banner, { width, backgroundColor: fill }]}
    >
      <View style={styles.words}>
        <Txt variant="heading" accessibilityRole="none" numberOfLines={3} maxFontSizeMultiplier={1.3} style={{ color: ink }}>
          {banner.title}
        </Txt>
        {banner.subtitle ? (
          <Txt variant="small" numberOfLines={2} maxFontSizeMultiplier={1.3} style={{ color: ink }}>
            {banner.subtitle}
          </Txt>
        ) : null}
        <View style={styles.way}>
          <Txt variant="label" weight="semibold" numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ color: ink }}>
            {banner.ctaLabel}
          </Txt>
          <Icon name="chevron-right" size={16} color={ink} />
        </View>
      </View>
      {banner.imageUrl ? <Media source={banner.imageUrl} name={banner.title} width={width * 0.42} style={styles.art} /> : null}
    </Press>
  );
}

/** Banners an administrator has scheduled. They wait to be swiped: nothing moves on its own. */
export function HomePromos({ config, inset, width }: HomeSectionProps & { width: number }) {
  const { banners } = usePromoBanners();
  const [at, setAt] = useState(0);
  const shown = pinned(banners, config.featured, (banner) => banner.id).slice(0, config.limit ?? 6);
  if (!shown.length) return null;
  const card = width - inset * 2;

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
          <Banner key={banner.id} banner={banner} width={card} />
        ))}
      </ScrollView>
      <CarouselDots count={shown.length} activeIndex={at} />
    </View>
  );
}

const GAP = 12;

const styles = StyleSheet.create({
  section: { marginTop: 40 },
  banner: { minHeight: HEIGHT, flexDirection: "row", borderRadius: radius.xl, borderCurve: "continuous", overflow: "hidden" },
  words: { flex: 1, justifyContent: "center", gap: 4, padding: 20 },
  way: { flexDirection: "row", alignItems: "center", gap: 2, marginTop: 10 },
  art: { width: "42%", alignSelf: "stretch" },
});
