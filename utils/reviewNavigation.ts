import type { Order } from "@/types/order";
import { orderView } from "@/utils/orderView";

export type ReviewableItem = {
  /** One product in one order, which is how reviews are kept. */
  key: string;
  orderId: string;
  orderNumber: string;
  productId: string;
  title: string;
  imageUrl: string | null;
  deliveredAt: string;
};

export const reviewKey = (orderId: string, productId: string) => `${orderId}:${productId}`;

/** What has arrived, package by package: one shop's bag can be reviewed while another's is on its way. */
export function reviewableItems(orders: Order[]): ReviewableItem[] {
  const found = new Map<string, ReviewableItem>();
  for (const order of orders) {
    for (const pkg of orderView(order).packages) {
      if (pkg.status !== "delivered") continue;
      for (const item of pkg.items) {
        const key = reviewKey(order.id, item.product_id);
        // Two sizes of one product in one order share a review.
        if (found.has(key)) continue;
        found.set(key, {
          key,
          orderId: order.id,
          orderNumber: order.order_number,
          productId: item.product_id,
          title: item.title,
          imageUrl: item.image_url,
          deliveredAt: pkg.deliveredAt ?? order.delivered_at ?? order.placed_at,
        });
      }
    }
  }
  return [...found.values()].sort((a, b) => b.deliveredAt.localeCompare(a.deliveredAt));
}

/** Opens the review form for one thing that was bought. */
export function buildReviewComposerRoute(target: { orderId?: string; productId: string }) {
  return {
    pathname: "/(root)/screens/profileScreens/Account/Reviews" as const,
    params: { ...(target.orderId ? { orderId: target.orderId } : {}), productId: target.productId, openComposer: "1" },
  };
}
