/**
 * What a shop's page shows, from what it offers and what it has listed. Someone
 * who only sells services has no empty shelf and no delivery line; a shop with
 * nothing listed still says so.
 */
export function storefrontLayout({
  offerings,
  productCount,
  serviceCount,
  productsPending,
}: {
  offerings: string[];
  productCount: number;
  serviceCount: number;
  productsPending: boolean;
}) {
  const sellsGoods = offerings.includes("products") || productCount > 0;
  const hasServices = serviceCount > 0;
  const showProducts = productCount > 0 || (sellsGoods && (productsPending || !hasServices));
  const servicesOnly = !showProducts && (hasServices || offerings.includes("services"));
  return { showProducts, showTabs: productCount > 0 && hasServices, showDelivery: sellsGoods && !servicesOnly, servicesOnly };
}
