import { HomeSection, SectionWaiting, type HomeSectionProps } from "@/components/home/HomeSection";
import { ProductShelf } from "@/components/home/ProductForms";
import { useCatalogProducts } from "@/hooks/useCatalog";
import { pinned } from "@/utils/homeRows";
import { router } from "expo-router";
import React from "react";

/** Long enough that a quiet month still has something in it. */
const NEW_FOR_DAYS = 90;
const SHOWN = 10;

export function HomeNewArrivals({ config, inset }: HomeSectionProps) {
  const { products, isLoading } = useCatalogProducts({ maxAgeDays: NEW_FOR_DAYS, limit: SHOWN * 2 });
  if (isLoading) return <SectionWaiting inset={inset} height={230} label="new arrivals" />;
  const inStock = products.filter((product) => product.stock !== 0);
  if (!inStock.length) return null;
  const shown = pinned(inStock, config.featured, (product) => product.id).slice(0, config.limit ?? SHOWN);
  return (
    <HomeSection config={config} inset={inset} title="New arrivals" onAction={() => router.push("/(root)/screens/new-products")}>
      <ProductShelf products={shown} inset={inset} sourceScreen="home_new" />
    </HomeSection>
  );
}
