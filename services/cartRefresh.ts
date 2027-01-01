import { API_BASE_URL } from "@/constants/auth";
import { mapProduct, sellable, type ProductApiItem } from "@/hooks/useCatalog";
import { liveAgreements } from "@/services/negotiationService";
import { applyAgreedPrices, refreshLines, type AgreedPrice, type CartLine, type FreshProduct } from "@/utils/cartLines";
import { CachedFetchError, fetchJsonCached } from "@/utils/fetchCache";
import { resolveImageSource } from "@/utils/media";

export type CartFacts = {
  products: Map<string, FreshProduct>;
  /** Null when they could not be read, which is not the same as having none. */
  agreed: Map<string, AgreedPrice> | null;
  /** Why a product could not be read, if one could not. */
  failure: unknown;
};

/** Today's price and stock of each product, and the prices this shopper has agreed. */
export async function readCartFacts(ids: string[], accessToken: string | null, signedIn: boolean): Promise<CartFacts> {
  const products = new Map<string, FreshProduct>();
  let failure: unknown = null;
  const reading = ids.map(async (id) => {
    try {
      const url = `${API_BASE_URL}/catalog/products/${encodeURIComponent(id)}`;
      const item = mapProduct(await fetchJsonCached<ProductApiItem>(url, { force: true }));
      products.set(id, {
        id,
        title: item.title,
        price: item.price ?? 0,
        stock: item.stock === undefined ? undefined : sellable(item),
        storeId: item.storeId,
        imageUrl: item.imageUrl,
        imageKey: item.imageKey,
        sizes: item.sizeOptions,
        colors: item.colorOptions,
      });
    } catch (error) {
      if (error instanceof CachedFetchError && error.status === 404) products.set(id, { id, gone: true });
      else failure = error;
    }
  });
  const agreements = signedIn ? liveAgreements(accessToken).catch(() => null) : Promise.resolve(new Map<string, AgreedPrice>());
  const [agreed] = await Promise.all([agreements, ...reading]);
  return { products, agreed, failure };
}

export const withPicture = (line: CartLine): CartLine => ({ ...line, image: resolveImageSource(line.imageUrl, line.imageKey) });

export function bringUpToDate(lines: CartLine[], { products, agreed }: CartFacts): CartLine[] {
  const fresh = refreshLines(lines, products);
  // Dropping agreed prices after a failed read would quote a price nobody is going to charge.
  return (agreed ? applyAgreedPrices(fresh, agreed) : fresh).map(withPicture);
}
