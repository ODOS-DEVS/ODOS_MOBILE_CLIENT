import { HomeSection, SectionWaiting, Shelf, type HomeSectionProps } from "@/components/home/HomeSection";
import { ProductColumns, ProductGrid, ProductShelf, SmallTile } from "@/components/home/ProductForms";
import { Media, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useHomeFeed, type FeedSection } from "@/hooks/useHomeFeed";
import { useStockedCategories } from "@/hooks/useStockedCategories";
import { initialsFrom, openCategory } from "@/utils/categoryNavigation";
import { shelf } from "@/utils/homeRows";
import { openProductDetail } from "@/utils/productNavigation";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const ROWS_SHOWN = 3;

function CategoryStall({ section, inset, limit }: { section: FeedSection; inset: number; limit: number | null }) {
  const { colors } = useTheme();
  const { categories } = useStockedCategories();
  const category = categories.find((item) => item.title === section.category);
  const products = shelf(section.products, limit);
  const photo = category?.imageUrl ?? category?.productPhoto;
  return (
    <ProductShelf
      products={products}
      inset={inset}
      sourceScreen="home_category"
      lead={
        category ? (
          <Press onPress={() => openCategory(category)} accessibilityLabel={`All ${category.title}`} accessibilityRole="link" style={styles.stall}>
            <Media source={photo} name={initialsFrom(category.title)} width={156} style={styles.photo}>
              <View style={[styles.sign, { backgroundColor: colors.surface }]}>
                <Txt variant="label" weight="semibold" numberOfLines={2}>
                  All {category.title}
                </Txt>
              </View>
            </Media>
          </Press>
        ) : null
      }
    />
  );
}

/** Rows ODOS picks. Each kind has a shape of its own, because each is read differently. */
export function HomeFeed({ config, inset, width }: HomeSectionProps & { width: number }) {
  const { sections, isLoading } = useHomeFeed();
  if (isLoading) return <SectionWaiting inset={inset} height={260} label="picks for you" />;

  return sections.slice(0, ROWS_SHOWN).map((section, index) => {
    // The administrator's words belong to the first row. The rest are named by what is in them.
    const words = index === 0 ? config : { ...config, title: null, subtitle: null };
    const products = shelf(section.products, config.limit);
    const all = () => router.push("/(root)/screens/products");
    const heading = { config: words, inset, title: section.title, subtitle: section.subtitle };

    switch (section.key) {
      case "trending":
        return (
          <HomeSection key={section.key} {...heading} onAction={all} actionLabel="All products">
            <ProductColumns products={section.products.slice(0, config.limit ?? 6)} inset={inset} width={width} sourceScreen="home_trending" />
          </HomeSection>
        );
      case "category_spotlight":
        return (
          <HomeSection key={section.key} {...heading}>
            <CategoryStall section={section} inset={inset} limit={config.limit} />
          </HomeSection>
        );
      case "recently_viewed":
      case "wishlist":
        return (
          <HomeSection
            key={section.key}
            {...heading}
            actionLabel="Saved items"
            onAction={section.key === "wishlist" ? () => router.push("/(root)/(tabs)/wishlist") : undefined}
          >
            <Shelf inset={inset}>
              {section.products.map((product) => (
                <SmallTile
                  key={product.id}
                  title={product.title}
                  image={product.image}
                  onPress={() => openProductDetail(product, { sourceScreen: `home_${section.key}`, storeId: product.storeId })}
                />
              ))}
            </Shelf>
          </HomeSection>
        );
      default:
        return (
          <HomeSection key={section.key} {...heading} onAction={all} actionLabel="All products">
            {products.length > 1 ? (
              <ProductGrid products={products} inset={inset} width={width} sourceScreen="home_recommended" />
            ) : (
              // One card alone in a grid leaves a hole beside it.
              <ProductColumns products={products} inset={inset} width={width} sourceScreen="home_recommended" />
            )}
          </HomeSection>
        );
    }
  });
}

const styles = StyleSheet.create({
  stall: { width: 156 },
  photo: { width: 156, height: 156, borderRadius: radius.lg },
  sign: { position: "absolute", left: 8, right: 8, bottom: 8, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 6 },
});
