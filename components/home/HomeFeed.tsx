import { HomeSection, SectionWaiting, type HomeSectionProps } from "@/components/home/HomeSection";
import { ProductColumns, ProductShelf } from "@/components/home/ProductForms";
import { useHomeFeed } from "@/hooks/useHomeFeed";
import { useStockedCategories } from "@/hooks/useStockedCategories";
import { openCategory } from "@/utils/categoryNavigation";
import { router } from "expo-router";
import React from "react";

/** What everyone wants now comes first, then what suits this shopper, then one department. */
const ROWS = ["trending", "recommended", "category_spotlight"];

export function HomeFeed({ config, inset, width }: HomeSectionProps & { width: number }) {
  const { sections, isLoading } = useHomeFeed();
  const { categories } = useStockedCategories();
  if (isLoading) return <SectionWaiting inset={inset} height={220} label="trending products" />;

  const rows = ROWS.flatMap((key) => sections.filter((section) => section.key === key));
  return rows.map((section, index) => {
    // The administrator's words belong to the first row. The rest are named by what is in them.
    const words = index === 0 ? config : { ...config, title: null, subtitle: null };
    const products = section.products.slice(0, config.limit ?? 9);
    const category = section.key === "category_spotlight" ? categories.find((item) => item.title === section.category) : undefined;
    const seeAll = category
      ? () => openCategory(category)
      : () => router.push(section.key === "recommended" ? "/(root)/screens/recommendation" : section.key === "trending" ? "/(root)/screens/popular" : "/(root)/screens/products");
    return (
      <HomeSection key={section.key} config={words} inset={inset} title={category?.title ?? section.title} onAction={seeAll}>
        {section.key === "trending" ? (
          <ProductColumns products={products} inset={inset} width={width} sourceScreen="home_trending" />
        ) : (
          <ProductShelf products={products} inset={inset} sourceScreen={`home_${section.key}`} />
        )}
      </HomeSection>
    );
  });
}
