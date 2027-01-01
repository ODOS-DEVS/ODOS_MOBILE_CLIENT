import { HomeSection, SectionWaiting, Shelf, type HomeSectionProps } from "@/components/home/HomeSection";
import { Media, Press, Txt } from "@/components/ui";
import { useStockedCategories, type StockedCategory } from "@/hooks/useStockedCategories";
import { initialsFrom, openCategory } from "@/utils/categoryNavigation";
import { pinned } from "@/utils/homeRows";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";

const ROUND = 64;
/** A taste of them. The Categories tab has them all. */
const SHOWN = 8;

/** A category as a round photo with its name under it. */
export function CategoryTile({ category, size = ROUND, style }: { category: StockedCategory; size?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Press onPress={() => openCategory(category)} sink={0.95} accessibilityLabel={category.title} accessibilityHint="Opens the category" style={[styles.tile, { width: size + 12 }, style]}>
      <Media source={category.imageUrl ?? category.productPhoto} name={initialsFrom(category.title)} width={size} style={{ width: size, height: size, borderRadius: size / 2 }} />
      <Txt variant="caption" align="center" numberOfLines={2} maxFontSizeMultiplier={1.3}>
        {category.title}
      </Txt>
    </Press>
  );
}

export function HomeCategories({ config, inset }: HomeSectionProps) {
  const { categories, isLoading } = useStockedCategories();
  if (isLoading) return <SectionWaiting inset={inset} height={92} label="categories" />;
  if (!categories.length) return null;
  const shown = pinned(categories, config.featured, (category) => category.slug).slice(0, config.limit ?? SHOWN);

  return (
    <HomeSection config={config} inset={inset} title="Categories" onAction={() => router.push("/(root)/(tabs)/category")}>
      <Shelf inset={inset} gap={8}>
        {shown.map((category) => (
          <CategoryTile key={category.id} category={category} />
        ))}
      </Shelf>
    </HomeSection>
  );
}

const styles = StyleSheet.create({ tile: { alignItems: "center", gap: 6 } });
