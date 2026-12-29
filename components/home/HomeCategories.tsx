import { HomeSection, SectionWaiting, Shelf, type HomeSectionProps } from "@/components/home/HomeSection";
import { Media, Press, Txt } from "@/components/ui";
import { useStockedCategories } from "@/hooks/useStockedCategories";
import { initialsFrom, openCategory } from "@/utils/categoryNavigation";
import { pinned } from "@/utils/homeRows";
import { router } from "expo-router";
import React from "react";
import { StyleSheet } from "react-native";

const SIZE = 76;

export function HomeCategories({ config, inset }: HomeSectionProps) {
  const { categories, isLoading } = useStockedCategories();
  if (isLoading) return <SectionWaiting inset={inset} height={SIZE + 28} label="categories" />;
  if (!categories.length) return null;
  const shown = pinned(categories, config.featured, (category) => category.slug).slice(0, config.limit ?? 12);

  return (
    <HomeSection
      config={config}
      inset={inset}
      title="Shop by category"
      actionLabel="All categories"
      onAction={() => router.push("/(root)/(tabs)/category")}
    >
      <Shelf inset={inset} gap={14}>
        {shown.map((category) => (
          <Press key={category.id} onPress={() => openCategory(category)} accessibilityLabel={category.title} accessibilityHint="Opens the category" style={styles.item}>
            <Media source={category.imageUrl ?? category.productPhoto} name={initialsFrom(category.title)} width={SIZE} style={styles.round} />
            <Txt variant="small" weight="medium" align="center" numberOfLines={2} maxFontSizeMultiplier={1.4}>
              {category.title}
            </Txt>
          </Press>
        ))}
      </Shelf>
    </HomeSection>
  );
}

const styles = StyleSheet.create({
  item: { width: SIZE + 10, alignItems: "center", gap: 8 },
  round: { width: SIZE, height: SIZE, borderRadius: SIZE / 2 },
});
