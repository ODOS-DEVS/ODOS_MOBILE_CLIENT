import { formatMoney } from "@/components/ui/formatMoney";
import type { Order } from "@/types/order";
import { onDayAt } from "@/utils/orderDates";
import { orderView, packageTotal, refundedTotal } from "@/utils/orderView";

/** A receipt as plain text, for messages and email. */
export function receiptText(order: Order): string {
  const { packages } = orderView(order);
  const refunded = refundedTotal(order);
  return [
    `ODOS receipt for order ${order.order_number}`,
    `Placed ${onDayAt(order.placed_at)}`,
    order.paid_at ? `Paid ${onDayAt(order.paid_at)}, ${order.payment_label}` : null,
    "",
    ...order.items.map((item) => `${item.quantity} × ${item.title}: ${formatMoney(item.line_total)}`),
    "",
    `Subtotal: ${formatMoney(order.subtotal_amount)}`,
    order.discount_amount > 0 ? `Discount: −${formatMoney(order.discount_amount)}` : null,
    `Delivery: ${order.shipping_amount ? formatMoney(order.shipping_amount) : "Free"}`,
    `Total paid: ${formatMoney(order.total_amount)}`,
    refunded > 0 ? `Refunded: −${formatMoney(refunded)}` : null,
    ...(packages.length > 1 ? ["", ...packages.map((pkg) => `${pkg.storeName}: ${formatMoney(packageTotal(pkg))}`)] : []),
  ]
    .filter((line) => line !== null)
    .join("\n");
}
