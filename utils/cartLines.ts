import { cleanOptions, missingChoice } from "@/utils/variantChoice";

/** The arithmetic of a cart, with the website's rules (web_odos/libs/cart.ts). */
export const MAX_LINE_QUANTITY = 20;

export type AgreedPrice = {
  unitPrice: number;
  reference: string;
  /** How many the seller agreed to sell at this price. */
  quantity: number;
};

export type CartLine = {
  /** The product, its colour and its size together: two sizes of a shoe are two lines. */
  key: string;
  /** The product. */
  id: string;
  title: string;
  category?: string;
  price: number;
  image?: any;
  imageKey?: string;
  imageUrl?: string;
  quantity: number;
  /** As the seller wrote it, which is what the order and an agreed price are matched on. */
  selectedColor?: string | null;
  selectedSize?: string | null;
  storeId?: string | null;
  storeName?: string | null;
  /** Null or missing when the shop's count is not known. */
  stock?: number | null;
  /**
   * The price this shopper agreed with the seller. Only shown here: the server
   * works it out again from the signed-in shopper and the product.
   */
  negotiatedUnitPrice?: number | null;
  agreementReference?: string | null;
  agreedQuantity?: number | null;
  /** The shop no longer sells it. */
  gone?: boolean;
  /** Set when it was added without a size or colour it needs, as a button label. */
  toChoose?: string | null;
};

export type CartLineInput = Omit<CartLine, "key" | "quantity"> & { key?: string; quantity?: number };

export const lineKey = (productId: string, size?: string | null, color?: string | null) =>
  [productId, size ?? "", color ?? ""].join("|");

export const keyOf = (line: { id: string; selectedSize?: string | null; selectedColor?: string | null }) =>
  lineKey(line.id, line.selectedSize, line.selectedColor);

/** What one of these costs: the agreed price when there is one, else the list price. */
export const cartLineUnitPrice = (line: Pick<CartLine, "price" | "negotiatedUnitPrice">) =>
  line.negotiatedUnitPrice ?? line.price;

/** Rounded to pesewas, so 3 x 33.33 never shows or sends a stray fraction. */
export const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export const cartSubtotal = (lines: CartLine[]) =>
  roundMoney(lines.reduce((sum, line) => sum + cartLineUnitPrice(line) * line.quantity, 0));

export const cartCount = (lines: CartLine[]) => lines.reduce((sum, line) => sum + line.quantity, 0);

/**
 * The most of this line that can be bought. An agreed price covers a set number;
 * the server refuses the whole order for one more.
 */
export function maxQuantity(line: Pick<CartLine, "stock" | "negotiatedUnitPrice" | "agreedQuantity">) {
  const agreed = line.negotiatedUnitPrice != null && line.agreedQuantity ? line.agreedQuantity : MAX_LINE_QUANTITY;
  return Math.max(1, Math.min(line.stock || MAX_LINE_QUANTITY, agreed, MAX_LINE_QUANTITY));
}

/** Puts one product in the cart, joining a line that already holds the same size and colour. */
export function addLine(lines: CartLine[], input: CartLineInput): CartLine[] {
  const incoming = { ...input, id: String(input.id) };
  const key = keyOf(incoming);
  const quantity = Math.max(1, Math.floor(input.quantity ?? 1));
  const at = lines.findIndex((line) => line.key === key);
  if (at < 0) {
    const line: CartLine = { ...incoming, key, quantity };
    return [...lines, { ...line, quantity: Math.min(quantity, maxQuantity(line)) }];
  }
  const held = lines[at];
  const joined: CartLine = {
    ...held,
    // Blank details on a quick add must not wipe what the line already knows.
    ...(Object.fromEntries(Object.entries(incoming).filter(([, value]) => value != null)) as Partial<CartLine>),
    key,
    quantity: held.quantity,
  };
  joined.quantity = Math.min(held.quantity + quantity, maxQuantity(joined));
  return lines.map((line, index) => (index === at ? joined : line));
}

export function setLineQuantity(lines: CartLine[], key: string, quantity: number): CartLine[] {
  return lines.map((line) =>
    line.key === key ? { ...line, quantity: Math.max(1, Math.min(Math.floor(quantity), maxQuantity(line))) } : line,
  );
}

/** A line by its own key, or by product when only that is known. */
export const findLine = (lines: CartLine[], keyOrId: string) =>
  lines.find((line) => line.key === keyOrId) ?? lines.find((line) => line.id === keyOrId);

/** The seller's side of a line, read again from the catalogue. */
export type FreshProduct =
  | {
      id: string;
      gone?: false;
      title: string;
      price: number;
      stock?: number | null;
      storeId?: string | null;
      imageUrl?: string;
      imageKey?: string;
      sizes?: string[] | null;
      colors?: string[] | null;
    }
  | { id: string; gone: true };

/**
 * Brings each line up to today's price and stock. A line that asks for more than
 * is left keeps its quantity, so the cart can say so instead of changing it silently.
 */
export function refreshLines(lines: CartLine[], fresh: Map<string, FreshProduct>): CartLine[] {
  return lines.map((line) => {
    const now = fresh.get(line.id);
    if (!now) return line;
    if (now.gone) return { ...line, gone: true };
    return {
      ...line,
      gone: false,
      toChoose: missingChoice(
        { sizes: cleanOptions(now.sizes), colors: cleanOptions(now.colors) },
        line.selectedSize ?? null,
        line.selectedColor ?? null,
      ),
      title: now.title || line.title,
      price: now.price,
      stock: now.stock ?? null,
      storeId: now.storeId ?? line.storeId,
      imageUrl: now.imageUrl ?? line.imageUrl,
      imageKey: now.imageKey ?? line.imageKey,
    };
  });
}

/**
 * Applies agreed prices to exactly the size and colour they were agreed for, and drops spent ones.
 * A sale that has gone below the agreed price is the better one, and is what ODOS charges.
 */
export function applyAgreedPrices(lines: CartLine[], agreed: Map<string, AgreedPrice>): CartLine[] {
  return lines.map((line) => {
    const found = agreed.get(line.key);
    const deal = found && found.unitPrice < line.price ? found : undefined;
    if (!deal && line.negotiatedUnitPrice == null) return line;
    return {
      ...line,
      negotiatedUnitPrice: deal?.unitPrice ?? null,
      agreementReference: deal?.reference ?? null,
      agreedQuantity: deal?.quantity ?? null,
    };
  });
}

/** Why a line cannot be bought as it stands, or null. */
export function lineProblem(line: CartLine): string | null {
  if (line.gone) return "Not available right now";
  if (line.stock === 0) return "Sold out";
  if (line.stock != null && line.quantity > line.stock) return `Only ${line.stock} left`;
  if (line.negotiatedUnitPrice != null && line.agreedQuantity && line.quantity > line.agreedQuantity) {
    return `Your agreed price covers ${line.agreedQuantity}`;
  }
  return null;
}

/** Said when someone adds one more than there are. */
export const allInCart = (stock: number) =>
  stock === 1 ? "The last one is already in your cart." : `All ${stock} that are left are already in your cart.`;

export type CartGroup<S> = {
  storeId: string | null;
  store?: S;
  name: string;
  lines: CartLine[];
  subtotal: number;
  /** The shop is suspended, closed or on holiday, so nobody can fulfil these. */
  unavailable: boolean;
};

/** Lines by shop. Each shop packs and delivers its own. */
export function groupLines<S extends { title?: string; name?: string }>(
  lines: CartLine[],
  stores: Map<string, S>,
  // Until the shops have loaded every line looks as if its shop is gone.
  { storesLoaded = false }: { storesLoaded?: boolean } = {},
): CartGroup<S>[] {
  const groups = new Map<string, CartGroup<S>>();
  for (const line of lines) {
    const id = line.storeId ?? "unknown";
    const store = line.storeId ? stores.get(line.storeId) : undefined;
    const group = groups.get(id) ?? {
      storeId: line.storeId ?? null,
      store,
      name: store?.title ?? store?.name ?? line.storeName ?? "Shop",
      lines: [],
      subtotal: 0,
      unavailable: storesLoaded && Boolean(line.storeId) && !store,
    };
    group.lines.push(line);
    group.subtotal = roundMoney(group.subtotal + cartLineUnitPrice(line) * line.quantity);
    groups.set(id, group);
  }
  return [...groups.values()];
}

/** Lines as the order, quote and promo-code requests take them. */
export function toOrderItems(lines: CartLine[]) {
  return lines.map((line) => ({
    product_id: line.id,
    title: line.title,
    category: line.category ?? null,
    image_url: line.imageUrl ?? null,
    image_key: line.imageKey ?? null,
    quantity: line.quantity,
    unit_price: cartLineUnitPrice(line),
    selected_color: line.selectedColor ?? null,
    selected_size: line.selectedSize ?? null,
  }));
}

/** Reads saved lines back, dropping anything that is not one. */
export function readSavedLines(raw: string | null): CartLine[] {
  if (!raw) return [];
  try {
    const saved = JSON.parse(raw) as { lines?: unknown };
    if (!Array.isArray(saved?.lines)) return [];
    return saved.lines
      .filter(
        (line): line is CartLine =>
          typeof line?.id === "string" && typeof line?.title === "string" && Number.isFinite(line?.price) && line?.quantity > 0,
      )
      .map((line) => ({ ...line, key: keyOf(line) }));
  } catch {
    return [];
  }
}

/** What is worth keeping. A bundled picture is a number that changes with every build. */
export const saveLines = (lines: CartLine[]) => JSON.stringify({ lines: lines.map(({ image: _image, ...line }) => line) });
