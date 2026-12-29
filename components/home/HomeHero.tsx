import { Button, Icon, Media, Press, Skeleton, Txt } from "@/components/ui";
import type { HomeSectionProps } from "@/components/home/HomeSection";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useMerchandisingCampaigns } from "@/hooks/useMerchandisingCampaigns";
import { useStockedCategories, type StockedCategory } from "@/hooks/useStockedCategories";
import { initialsFrom, openCategory } from "@/utils/categoryNavigation";
import { pinned } from "@/utils/homeRows";
import { navigateToMerchandisingCampaign } from "@/utils/promoNavigation";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

const LINES = ["Everything you love.", "Every store.", "One marketplace."];

function Stall({ category, width, style }: { category: StockedCategory; width: number; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <Press onPress={() => openCategory(category)} sink={0.985} accessibilityLabel={category.title} accessibilityHint="Opens the category" style={style}>
      <Media source={category.imageUrl ?? category.productPhoto} name={initialsFrom(category.title)} width={width} style={styles.fill}>
        <View style={[styles.sign, { backgroundColor: colors.surface }]}>
          <Txt variant="label" weight="semibold" numberOfLines={2} maxFontSizeMultiplier={1.4}>
            {category.title}
          </Txt>
        </View>
      </Media>
    </Press>
  );
}

/** What ODOS is, over three categories that have something in them today. */
export function HomeHero({ config, inset, width }: HomeSectionProps & { width: number }) {
  const { colors } = useTheme();
  const { categories, isLoading } = useStockedCategories();
  const { campaigns } = useMerchandisingCampaigns({ limit: 6 });
  const campaign = campaigns[0];
  const hasPhoto = (category: StockedCategory) => Boolean(category.imageUrl ?? category.productPhoto);
  const pictured = [...categories.filter(hasPhoto), ...categories.filter((category) => !hasPhoto(category))];
  const [first, second, third] = pinned(pictured, config.featured, (category) => category.slug);
  const inner = width - inset * 2;
  const height = Math.min(Math.round(inner * 0.72), 380);
  const lead = Math.round((inner - GAP) * 0.56);
  const words = config.title ? [config.title] : LINES;

  return (
    <View style={[styles.hero, { paddingHorizontal: inset }]}>
      <View accessible accessibilityRole="header" accessibilityLabel={words.join(" ")}>
        {words.map((line) => (
          <Txt key={line} variant="title" maxFontSizeMultiplier={1.5} style={styles.line}>
            {line}
          </Txt>
        ))}
      </View>
      <Txt color="muted" style={styles.about}>
        {config.subtitle ?? "Products from Ghanaian shops and markets, in one cart and one checkout."}
      </Txt>

      {isLoading ? (
        <Skeleton height={height} round={radius.lg} style={styles.stalls} />
      ) : first ? (
        <View style={[styles.stalls, styles.row, { height }]}>
          <Stall category={first} width={second ? lead : inner} style={second ? { width: lead } : styles.grow} />
          {second ? (
            <View style={styles.column}>
              <Stall category={second} width={inner - lead - GAP} style={styles.grow} />
              {third ? <Stall category={third} width={inner - lead - GAP} style={styles.grow} /> : null}
            </View>
          ) : null}
        </View>
      ) : null}

      {campaign ? (
        <Press
          sink={0.99}
          onPress={() => navigateToMerchandisingCampaign(campaign.slug, campaign.title)}
          accessibilityLabel={`Now on: ${campaign.title}`}
          style={styles.now}
        >
          <View style={[styles.dot, { backgroundColor: colors.accent }]} />
          <Txt variant="label" numberOfLines={1} style={styles.shrink}>
            Now on: {campaign.title}
          </Txt>
          <Icon name="chevron-right" size={16} color={colors.muted} />
        </Press>
      ) : null}

      <View style={styles.actions}>
        <Button label="Start shopping" variant="accent" size="lg" style={styles.grow} onPress={() => router.push("/(root)/screens/products")} />
        <Button label="Browse stores" variant="outline" size="lg" style={styles.grow} onPress={() => router.push("/(root)/screens/stores/stores")} />
      </View>
    </View>
  );
}

const GAP = 8;

const styles = StyleSheet.create({
  hero: { paddingTop: 16 },
  line: { fontSize: 32, lineHeight: 37, letterSpacing: -1.1 },
  about: { marginTop: 10, maxWidth: 460 },
  stalls: { marginTop: 20 },
  row: { flexDirection: "row", gap: GAP },
  column: { flex: 1, gap: GAP },
  fill: { flex: 1, borderRadius: radius.lg },
  grow: { flex: 1 },
  shrink: { flexShrink: 1 },
  sign: { position: "absolute", left: 8, bottom: 8, maxWidth: "88%", borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 5 },
  now: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 48, marginTop: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  actions: { flexDirection: "row", gap: 10, marginTop: 14 },
});
