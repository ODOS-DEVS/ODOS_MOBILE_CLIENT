import type { HomeSectionProps } from "@/components/home/HomeSection";
import { Icon, Media, Press, Skeleton, Txt } from "@/components/ui";
import { clothFor, radius } from "@/constants/theme";
import { useMerchandisingCampaigns } from "@/hooks/useMerchandisingCampaigns";
import { useStockedCategories } from "@/hooks/useStockedCategories";
import { initialsFrom, openCategory } from "@/utils/categoryNavigation";
import { CAMPAIGN_POSTERS, pinned } from "@/utils/homeRows";
import { navigateToMerchandisingCampaign } from "@/utils/promoNavigation";
import React from "react";
import { StyleSheet, View } from "react-native";
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from "react-native-reanimated";

const GAP = 12;
const MOST = 6;

type Poster = { key: string; title: string; line: string; photo?: string | null; open: () => void };

/** One tall poster. Its photo drifts against the swipe, and the next one waits a little smaller. */
function PosterCard({ poster, index, x, width, height }: { poster: Poster; index: number; x: SharedValue<number>; width: number; height: number }) {
  const { fill, ink } = clothFor(poster.key, index);
  const step = width + GAP;
  const card = useAnimatedStyle(() => {
    const away = x.value / step - index;
    return { transform: [{ scale: interpolate(away, [-1, 0, 1], [0.94, 1, 0.94], "clamp") }] };
  });
  const drift = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(x.value / step - index, [-1, 0, 1], [-width * 0.09, 0, width * 0.09], "clamp") }],
  }));
  return (
    <Animated.View style={[{ width, height }, card]}>
      <Press onPress={poster.open} sink={0.98} accessibilityLabel={`${poster.title}. ${poster.line}`} style={[styles.poster, { backgroundColor: fill }]}>
        <Animated.View style={[styles.photo, { left: -width * 0.1, right: -width * 0.1 }, drift]}>
          <Media source={poster.photo} name={initialsFrom(poster.title)} width={width * 1.2} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <View style={[styles.sign, { backgroundColor: fill }]}>
          <View style={styles.words}>
            <Txt variant="title" accessibilityRole="none" numberOfLines={2} maxFontSizeMultiplier={1.25} style={[styles.title, { color: ink }]}>
              {poster.title}
            </Txt>
            <Txt variant="small" numberOfLines={1} maxFontSizeMultiplier={1.25} style={{ color: ink }}>
              {poster.line}
            </Txt>
          </View>
          <View style={[styles.go, { backgroundColor: ink }]}>
            <Icon name="arrow-right" size={22} strokeWidth={2.6} color={fill} />
          </View>
        </View>
      </Press>
    </Animated.View>
  );
}

/** What is on now, then the aisles with the most in them: big enough to stop for. */
export function HomeHero({ config, inset, width }: HomeSectionProps & { width: number }) {
  const { categories, isLoading } = useStockedCategories();
  const { campaigns } = useMerchandisingCampaigns({ limit: 6 });
  const x = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    x.value = event.contentOffset.x;
  });

  const card = Math.min(Math.round((width - inset * 2) * 0.86), 380);
  const height = Math.round(card * 1.22);
  if (isLoading) {
    return (
      <View style={[styles.row, { paddingHorizontal: inset }]}>
        <Skeleton width={card} height={height} round={radius.xl} />
        <Skeleton width={card} height={height} round={radius.xl} />
      </View>
    );
  }

  const photoOf = (category: (typeof categories)[number]) => category.imageUrl ?? category.productPhoto;
  const aisles = pinned(categories.filter(photoOf), config.featured, (category) => category.slug);
  const posters: Poster[] = [
    ...campaigns
      .slice(0, CAMPAIGN_POSTERS)
      .filter((campaign) => campaign.bannerImageUrl)
      .map((campaign) => ({
        key: `campaign-${campaign.id}`,
        title: campaign.title,
        line: "On now",
        photo: campaign.bannerImageUrl,
        open: () => navigateToMerchandisingCampaign(campaign.slug, campaign.title),
      })),
    ...aisles.map((category) => ({
      key: category.id,
      title: category.title,
      line: "Shop the aisle",
      photo: photoOf(category),
      open: () => openCategory(category),
    })),
  ].slice(0, MOST);
  if (!posters.length) return null;

  return (
    <Animated.ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={card + GAP}
      onScroll={onScroll}
      scrollEventThrottle={16}
      contentContainerStyle={{ paddingHorizontal: inset, gap: GAP, paddingTop: 8 }}
    >
      {posters.map((poster, index) => (
        <PosterCard key={poster.key} poster={poster} index={index} x={x} width={card} height={height} />
      ))}
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: GAP, paddingTop: 8, overflow: "hidden" },
  poster: { flex: 1, borderRadius: radius.xl, borderCurve: "continuous", overflow: "hidden" },
  photo: { position: "absolute", top: 0, bottom: 74 },
  sign: { position: "absolute", left: 0, right: 0, bottom: 0, minHeight: 96, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingVertical: 16, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl },
  words: { flex: 1, gap: 2 },
  title: { fontSize: 26, lineHeight: 30 },
  go: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
});
