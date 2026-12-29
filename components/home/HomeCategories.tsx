import { HomeSection, SectionWaiting, Shelf, type HomeSectionProps } from "@/components/home/HomeSection";
import { Media, Press, Txt } from "@/components/ui";
import { clothFor, radius } from "@/constants/theme";
import { useStockedCategories, type StockedCategory } from "@/hooks/useStockedCategories";
import { initialsFrom, openCategory } from "@/utils/categoryNavigation";
import { pinned } from "@/utils/homeRows";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";

const WIDTH = 124;
const HEIGHT = 148;

/** An aisle: its name on cloth, and a round window onto what is in it. */
export function CategoryTile({ category, index, width = WIDTH, height = HEIGHT, style }: { category: StockedCategory; index: number; width?: number; height?: number; style?: StyleProp<ViewStyle> }) {
  const { fill, ink } = clothFor(category.slug, index);
  const window = Math.round(Math.min(width, height) * 0.78);
  return (
    <Press onPress={() => openCategory(category)} sink={0.95} accessibilityLabel={category.title} accessibilityHint="Opens the category" style={[styles.tile, { width, height, backgroundColor: fill }, style]}>
      <Txt variant="label" weight="bold" numberOfLines={2} maxFontSizeMultiplier={1.25} style={[styles.name, { color: ink }]}>
        {category.title}
      </Txt>
      <Media
        source={category.imageUrl ?? category.productPhoto}
        name={initialsFrom(category.title)}
        width={window}
        style={{ position: "absolute", right: -window * 0.16, bottom: -window * 0.16, width: window, height: window, borderRadius: window / 2 }}
      />
    </Press>
  );
}

export function HomeCategories({ config, inset }: HomeSectionProps) {
  const { categories, isLoading } = useStockedCategories();
  if (isLoading) return <SectionWaiting inset={inset} height={HEIGHT} label="categories" />;
  if (!categories.length) return null;
  const shown = pinned(categories, config.featured, (category) => category.slug).slice(0, config.limit ?? 12);

  return (
    <HomeSection config={config} inset={inset} title="Aisles" actionLabel="See all" onAction={() => router.push("/(root)/(tabs)/category")}>
      <Shelf inset={inset} gap={10}>
        {shown.map((category, index) => (
          <CategoryTile key={category.id} category={category} index={index} />
        ))}
      </Shelf>
    </HomeSection>
  );
}

const styles = StyleSheet.create({
  tile: { borderRadius: radius.lg, borderCurve: "continuous", overflow: "hidden" },
  name: { padding: 14, paddingBottom: 0 },
});
