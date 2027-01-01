import { create } from "zustand";

import { ApiError } from "@/services/apiClient";
import { bulkUpdateVendorProducts, createVendorProduct, deleteVendorProduct, fetchVendorProducts, findVendorProduct, patchVendorProductPrice, patchVendorProductStock, updateVendorProduct, updateVendorProductStatus } from "@/services/sellerProductsService";
import { VENDOR_MAX_PAGE } from "@/services/sellerRequest";
import { fetchVendorProductPerformance } from "@/services/sellerStockService";
import { fetchVendorStore, updateVendorStore } from "@/services/storeService";
import type { VendorProductPerformance } from "@/services/sellerStockService";
import type {
  ManagedStoreProfile,
  ManagedStoreUpdateInput,
  VendorProduct,
  VendorProductChanges,
  VendorProductInput,
} from "@/types/store";
import type { VendorSessionContext } from "@/types/vendor";
import { clearSellerAnswers } from "@/utils/sellerAnswers";

type StoreStoreState = {
  storeProfile: ManagedStoreProfile | null;
  products: VendorProduct[];
  /** Units and revenue per SKU over `performanceWindowDays`, keyed by product id. */
  productPerformance: Record<string, VendorProductPerformance>;
  performanceWindowDays: number;
  isLoadingPerformance: boolean;
  isLoadingStore: boolean;
  isSavingStore: boolean;
  isLoadingProducts: boolean;
  isSavingProduct: boolean;
  updatingProductId: string | null;
  /** Every product is in `products`. Until then, counts and filters cover part of the shop. */
  productsComplete: boolean;
  /** Why the last read of the products stopped, kept apart from other failures. */
  productsError: unknown;
  error: string | null;
  fetchStoreProfile: (session: VendorSessionContext) => Promise<void>;
  setStoreProfile: (profile: ManagedStoreProfile) => void;
  updateStoreProfile: (
    session: VendorSessionContext,
    input: ManagedStoreUpdateInput,
  ) => Promise<ManagedStoreProfile>;
  /** Reads the whole catalogue, showing each page as it lands. */
  fetchProducts: (session: VendorSessionContext) => Promise<void>;
  /** One product, looked up on the server when it isn't in the list yet. */
  fetchProduct: (session: VendorSessionContext, productId: string) => Promise<VendorProduct | null>;
  createProduct: (
    session: VendorSessionContext,
    input: VendorProductInput,
    idempotencyKey?: string,
  ) => Promise<VendorProduct>;
  patchProductPrice: (
    session: VendorSessionContext,
    productId: string,
    input: { price: number; oldPrice?: number },
  ) => Promise<VendorProduct>;
  updateProduct: (
    session: VendorSessionContext,
    productId: string,
    changes: VendorProductChanges,
  ) => Promise<VendorProduct>;
  deleteProduct: (session: VendorSessionContext, productId: string) => Promise<void>;
  setProductStatus: (
    session: VendorSessionContext,
    productId: string,
    status: "active" | "hidden",
  ) => Promise<VendorProduct>;
  patchProductStock: (
    session: VendorSessionContext,
    productId: string,
    stock: number,
    stockWas: number,
  ) => Promise<VendorProduct>;
  bulkUpdateProducts: (
    session: VendorSessionContext,
    input: {
      productIds: string[];
      stock?: number;
      status?: "active" | "hidden";
    },
  ) => Promise<VendorProduct[]>;
  fetchProductPerformance: (
    session: VendorSessionContext,
    options?: { days?: number },
  ) => Promise<void>;
  upsertRealtimeProduct: (product: VendorProduct) => void;
  clearStoreState: () => void;
};

const initialState = {
  storeProfile: null,
  products: [],
  productPerformance: {},
  performanceWindowDays: 30,
  isLoadingPerformance: false,
  isLoadingStore: false,
  isSavingStore: false,
  isLoadingProducts: false,
  isSavingProduct: false,
  updatingProductId: null,
  productsComplete: false,
  productsError: null,
  error: null,
};

/** The most products the seller lists read, as on the website. */
const CATALOGUE_BUDGET = 2000;

let catalogueRead: Promise<void> | null = null;
let catalogueReader: string | null = null;

/**
 * Lays a fresh read over what is on screen. A product changed here while the read
 * was under way keeps the newer copy, and products not read yet stay until the end.
 */
function mergeCatalogue(shown: VendorProduct[], read: VendorProduct[], complete: boolean) {
  const kept = new Map(shown.map((product) => [product.id, product]));
  const merged = read.map((product) => {
    const mine = kept.get(product.id);
    kept.delete(product.id);
    return mine && mine.updatedAt > product.updatedAt ? mine : product;
  });
  return complete ? merged : [...merged, ...kept.values()];
}

/** After a refusal that says this phone is behind: another phone deleted the product, or a sale changed its stock. */
async function catchUp(session: VendorSessionContext, productId: string, error: unknown) {
  const status = error instanceof ApiError ? error.status : 0;
  if (status !== 404 && status !== 409) return;
  const fresh = status === 409 ? await findVendorProduct(session, productId).catch(() => undefined) : null;
  if (fresh) useStoreStore.getState().upsertRealtimeProduct(fresh);
  else if (fresh === null) useStoreStore.setState((state) => ({ products: state.products.filter((product) => product.id !== productId) }));
}

export const useStoreStore = create<StoreStoreState>((set, get) => ({
  ...initialState,

  fetchStoreProfile: async (session) => {
    const hasCache = Boolean(get().storeProfile);
    if (!hasCache) {
      set({ isLoadingStore: true, error: null });
    } else {
      set({ error: null });
    }
    try {
      const storeProfile = await fetchVendorStore(session);
      set({ storeProfile, isLoadingStore: false });
    } catch (error) {
      set({
        isLoadingStore: false,
        error:
          error instanceof Error
            ? error.message
            : "We couldn't load the store profile right now.",
      });
    }
  },

  setStoreProfile: (storeProfile) => set({ storeProfile }),

  updateStoreProfile: async (session, input) => {
    set({ isSavingStore: true, error: null });
    try {
      const storeProfile = await updateVendorStore(session, input);
      set({ storeProfile, isSavingStore: false });
      return storeProfile;
    } catch (error) {
      const nextMessage =
        error instanceof Error
          ? error.message
          : "We couldn't update the store profile right now.";
      set({
        isSavingStore: false,
        error: nextMessage,
      });
      throw error;
    }
  },

  fetchProducts: async (session) => {
    if (catalogueRead) return catalogueRead;
    catalogueRead = (async () => {
      const reader = session.userId;
      set({ isLoadingProducts: true, productsError: null });
      const read: VendorProduct[] = [];
      try {
        for (let offset = 0; offset < CATALOGUE_BUDGET; offset += VENDOR_MAX_PAGE) {
          const page = await fetchVendorProducts(session, { limit: VENDOR_MAX_PAGE, offset });
          if (catalogueReader !== reader) return;
          read.push(...page);
          const last = page.length < VENDOR_MAX_PAGE;
          set((state) => ({
            products: mergeCatalogue(state.products, read, last),
            productsComplete: last || state.productsComplete,
          }));
          if (last) break;
        }
      } catch (error) {
        if (catalogueReader === reader) set({ productsError: error });
      } finally {
        if (catalogueReader === reader) set({ isLoadingProducts: false });
      }
    })();
    catalogueReader = session.userId;
    try {
      await catalogueRead;
    } finally {
      catalogueRead = null;
    }
  },

  fetchProduct: async (session, productId) => {
    const kept = get().products.find((product) => product.id === productId);
    if (kept) return kept;
    return findVendorProduct(session, productId);
  },

  /**
   * Load per-SKU sales performance.
   *
   * Deliberately does not touch `error` or any loading flag the lists key off:
   * performance is an annotation on rows that are already useful without it,
   * so a failed or slow fetch must leave the catalog readable rather than
   * blocking it behind a spinner or an error banner.
   */
  fetchProductPerformance: async (session, options = {}) => {
    const days = options.days ?? get().performanceWindowDays;
    set({ isLoadingPerformance: true });
    try {
      const byProductId = await fetchVendorProductPerformance(session, { days });
      set({
        productPerformance: byProductId,
        performanceWindowDays: days,
        isLoadingPerformance: false,
      });
    } catch {
      set({ isLoadingPerformance: false });
    }
  },

  patchProductPrice: async (session, productId, input) => {
    set({ updatingProductId: productId, error: null });
    try {
      const updatedProduct = await patchVendorProductPrice(session, productId, input);
      set((state) => ({
        products: state.products.map((product) =>
          product.id === updatedProduct.id ? updatedProduct : product,
        ),
      }));
      return updatedProduct;
    } catch (error) {
      await catchUp(session, productId, error);
      throw error;
    } finally {
      set({ updatingProductId: null });
    }
  },

  createProduct: async (session, input, idempotencyKey) => {
    set({ isSavingProduct: true, error: null });
    try {
      const nextProduct = await createVendorProduct(session, input, idempotencyKey);
      set((state) => ({
        products: [nextProduct, ...state.products.filter((product) => product.id !== nextProduct.id)],
        isSavingProduct: false,
      }));
      return nextProduct;
    } catch (error) {
      const nextMessage =
        error instanceof Error
          ? error.message
          : "We couldn't save the product right now.";
      set({
        isSavingProduct: false,
        error: nextMessage,
      });
      throw error;
    }
  },

  updateProduct: async (session, productId, changes) => {
    set({ isSavingProduct: true, error: null });
    try {
      const updatedProduct = await updateVendorProduct(session, productId, changes);
      set((state) => ({
        products: state.products.map((product) =>
          product.id === updatedProduct.id ? updatedProduct : product,
        ),
        isSavingProduct: false,
      }));
      return updatedProduct;
    } catch (error) {
      await catchUp(session, productId, error);
      const nextMessage =
        error instanceof Error
          ? error.message
          : "We couldn't update the product right now.";
      set({
        isSavingProduct: false,
        error: nextMessage,
      });
      throw error;
    }
  },

  deleteProduct: async (session, productId) => {
    set({ updatingProductId: productId, error: null });
    try {
      await deleteVendorProduct(session, productId);
      set((state) => ({
        products: state.products.filter((product) => product.id !== productId),
        updatingProductId: null,
      }));
    } catch (error) {
      await catchUp(session, productId, error);
      const nextMessage =
        error instanceof Error
          ? error.message
          : "We couldn't remove that product right now.";
      set({
        updatingProductId: null,
        error: nextMessage,
      });
      throw error;
    }
  },

  setProductStatus: async (session, productId, status) => {
    set({ updatingProductId: productId, error: null });
    try {
      const updatedProduct = await updateVendorProductStatus(session, productId, status);
      set((state) => ({
        products: state.products.map((product) =>
          product.id === updatedProduct.id ? updatedProduct : product,
        ),
        updatingProductId: null,
      }));
      return updatedProduct;
    } catch (error) {
      await catchUp(session, productId, error);
      const nextMessage =
        error instanceof Error
          ? error.message
          : "We couldn't update that product right now.";
      set({
        updatingProductId: null,
        error: nextMessage,
      });
      throw error;
    }
  },

  patchProductStock: async (session, productId, stock, stockWas) => {
    set({ updatingProductId: productId, error: null });
    try {
      const updatedProduct = await patchVendorProductStock(session, productId, stock, stockWas);
      set((state) => ({
        products: state.products.map((product) =>
          product.id === updatedProduct.id ? updatedProduct : product,
        ),
        updatingProductId: null,
      }));
      return updatedProduct;
    } catch (error) {
      await catchUp(session, productId, error);
      const nextMessage =
        error instanceof Error
          ? error.message
          : "We couldn't update stock right now.";
      set({
        updatingProductId: null,
        error: nextMessage,
      });
      throw error;
    }
  },

  bulkUpdateProducts: async (session, input) => {
    set({ updatingProductId: "bulk", error: null });
    try {
      const updatedProducts = await bulkUpdateVendorProducts(session, input);
      const byId = new Map(updatedProducts.map((product) => [product.id, product]));
      set((state) => ({
        products: state.products.map((product) => byId.get(product.id) ?? product),
        updatingProductId: null,
      }));
      return updatedProducts;
    } catch (error) {
      const nextMessage =
        error instanceof Error
          ? error.message
          : "We couldn't update those products right now.";
      set({
        updatingProductId: null,
        error: nextMessage,
      });
      throw error;
    }
  },

  upsertRealtimeProduct: (product) => {
    set((state) => {
      const existingIndex = state.products.findIndex((item) => item.id === product.id);
      if (existingIndex < 0) {
        return { products: [product, ...state.products] };
      }

      const next = [...state.products];
      next[existingIndex] = product;
      return { products: next };
    });
  },

  clearStoreState: () => {
    // A read still under way belongs to whoever was signed in before.
    catalogueReader = null;
    catalogueRead = null;
    clearSellerAnswers();
    set({ ...initialState });
  },
}));
