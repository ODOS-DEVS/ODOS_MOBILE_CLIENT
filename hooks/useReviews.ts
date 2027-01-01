import { useAuth } from "@/context/AuthContext";
import { apiJson } from "@/services/apiClient";
import { resolveApiMediaUrl } from "@/utils/media";
import { useCallback, useEffect, useRef, useState } from "react";

export type ProductReview = {
  id: string;
  rating: number;
  comment: string;
  author: string;
  createdAt: string;
  vendorReply: string | null;
  isMine: boolean;
};

export type MyReview = {
  id: string;
  orderId: string;
  orderNumber: string;
  productId: string;
  title: string;
  imageUrl: string | null;
  rating: number;
  comment: string;
  updatedAt: string;
};

export type ReviewDraft = { orderId: string; productId: string; rating: number; comment: string };

export const REVIEW_COMMENT = { min: 8, max: 500 } as const;

type ProductReviewApi = {
  id: string;
  rating: number;
  comment: string;
  user_display_name: string;
  created_at: string;
  vendor_reply?: string | null;
};

type MyReviewApi = {
  id: string;
  order_id: string;
  order_number: string;
  product_id: string;
  title: string;
  image_url?: string | null;
  rating: number;
  comment: string;
  updated_at: string;
};

const mapProductReview = (row: ProductReviewApi): Omit<ProductReview, "isMine"> => ({
  id: row.id,
  rating: row.rating,
  comment: row.comment,
  author: row.user_display_name,
  createdAt: row.created_at,
  vendorReply: row.vendor_reply?.trim() || null,
});

const mapMyReview = (row: MyReviewApi): MyReview => ({
  id: row.id,
  orderId: row.order_id,
  orderNumber: row.order_number,
  productId: row.product_id,
  title: row.title,
  imageUrl: resolveApiMediaUrl(row.image_url) ?? null,
  rating: row.rating,
  comment: row.comment,
  updatedAt: row.updated_at,
});

/** Loads a list and keeps what it had when a later read fails. */
function useList<T>(read: (() => Promise<T[]>) | null) {
  const [items, setItems] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(read));
  const [error, setError] = useState<unknown>(null);
  const turn = useRef(0);

  const refresh = useCallback(async () => {
    const mine = ++turn.current;
    if (!read) {
      setItems([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const next = await read();
      if (mine !== turn.current) return;
      setItems(next);
      setError(null);
    } catch (problem) {
      if (mine === turn.current) setError(problem);
    } finally {
      if (mine === turn.current) setIsLoading(false);
    }
  }, [read]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- marks the list as loading before asking
    void refresh();
    return () => {
      turn.current += 1;
    };
  }, [refresh]);

  return { items, setItems, isLoading, error, refresh };
}

/** The reviews this shopper wrote. */
export function useReviews() {
  const { user, accessToken } = useAuth();
  const userId = user?.id;
  const read = useCallback(
    async () => (await apiJson<MyReviewApi[]>("/reviews/me", { accessToken: accessToken ?? undefined })).map(mapMyReview),
    [accessToken],
  );
  const { items: reviews, setItems, isLoading, error, refresh } = useList(userId && accessToken ? read : null);

  const submitReview = useCallback(
    async (draft: ReviewDraft) => {
      const saved = mapMyReview(
        await apiJson<MyReviewApi>("/reviews", {
          method: "POST",
          accessToken: accessToken ?? undefined,
          json: { order_id: draft.orderId, product_id: draft.productId, rating: draft.rating, comment: draft.comment.trim() },
        }),
      );
      setItems((current) => [saved, ...current.filter((review) => review.id !== saved.id)]);
      return saved;
    },
    [accessToken, setItems],
  );

  return { reviews, isLoadingReviews: isLoading, reviewsError: error, refreshReviews: refresh, submitReview };
}

/** What everyone said about a product. Signed in, people this shopper blocked are left out. */
export function useProductReviews(productId?: string, limit = 20) {
  const { accessToken } = useAuth();
  const read = useCallback(async () => {
    const auth = { accessToken: accessToken ?? undefined };
    const [rows, own] = await Promise.all([
      apiJson<ProductReviewApi[]>(`/reviews/products/${encodeURIComponent(productId ?? "")}?limit=${limit}`, auth),
      // The public list doesn't say whose a review is, and nobody should be asked to report their own.
      accessToken ? apiJson<MyReviewApi[]>("/reviews/me", auth).catch(() => []) : [],
    ]);
    const mine = new Set(own.map((row) => row.id));
    return rows.map((row) => ({ ...mapProductReview(row), isMine: mine.has(row.id) }));
  }, [accessToken, limit, productId]);
  const { items: reviews, isLoading, error, refresh } = useList(productId ? read : null);
  return { reviews, isLoadingProductReviews: isLoading, productReviewsError: error, refreshProductReviews: refresh };
}
