import { HomeSection, SectionWaiting, type HomeSectionProps } from "@/components/home/HomeSection";
import { ProductShelf } from "@/components/home/ProductForms";
import { useCatalogProducts } from "@/hooks/useCatalog";
import { FULL_SHELF, pinned, shelf } from "@/utils/homeRows";
import { router } from "expo-router";
import React from "react";

/** Long enough that a quiet month still has something in it. */
const NEW_FOR_DAYS = 90;

export function HomeNewArrivals({ config, inset }: HomeSectionProps) {
  const { products, isLoading } = useCatalogProducts({ maxAgeDays: NEW_FOR_DAYS, limit: FULL_SHELF * 2 });
  if (isLoading) return <SectionWaiting inset={inset} height={280} label="new arrivals" />;
  const inStock = products.filter((product) => product.stock !== 0);
  if (!inStock.length) return null;
  return (
    <HomeSection
      config={config}
      inset={inset}
      title="New arrivals"
      actionLabel="All products"
      onAction={() => router.push("/(root)/screens/new-products")}
    >
      <ProductShelf
        products={shelf(pinned(inStock, config.featured, (product) => product.id), config.limit)}
        inset={inset}
        size={208}
        sourceScreen="home_new"
      />
    </HomeSection>
  );
}
