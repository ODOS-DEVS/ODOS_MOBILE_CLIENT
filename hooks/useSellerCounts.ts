import type { SellerCountKey } from "@/constants/sellerMenu";
import { useChat } from "@/context/ChatContext";
import { useActivityFeed } from "@/hooks/useActivityFeed";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { getSellerTotals, getServiceWork } from "@/services/sellerInsightsService";
import { listVendorReturns } from "@/services/vendorMoneyService";
import { useStoreStore } from "@/stores/storeStore";
import { useVendorStore } from "@/stores/vendorStore";
import { vendorReturnNeedsShop } from "@/utils/vendorReturns";

/** The numbers beside the seller menu. A count that can't be read is left out, not shown as zero work. */
export function useSellerCounts(): Record<SellerCountKey, number> {
  const offerings = useStoreStore((state) => state.storeProfile?.offerings);
  const openOrders = useVendorStore((state) => state.vendorDashboardStats?.pendingOrders ?? 0);
  const { vendorThreads } = useChat();
  const { unreadCount } = useActivityFeed();
  const products = !offerings || offerings.includes("products");
  const totals = useSellerQuery("totals", getSellerTotals);
  const returns = useSellerQuery(products ? "returns" : null, listVendorReturns);
  const work = useSellerQuery(offerings?.includes("services") ? "service-work" : null, getServiceWork);
  return {
    orders: openOrders,
    returns: (returns.data ?? []).filter((entry) => vendorReturnNeedsShop(entry.status)).length,
    chats: vendorThreads.reduce((sum, thread) => sum + thread.unreadCount, 0),
    lowStock: totals.data?.lowStockCount ?? 0,
    notifications: unreadCount,
    bookings: work.data?.awaitingAnswer ?? 0,
  };
}
