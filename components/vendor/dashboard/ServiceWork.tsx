import { formatMoney, ListRow, RowGroup, Txt } from "@/components/ui";
import { FigureGroup, SellerSection } from "@/components/vendor/SellerSection";
import type { ServiceWork } from "@/services/sellerInsightsService";
import { router } from "expo-router";
import React from "react";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** The day's jobs, the quotes to price and the state of the listings. */
export function ServiceWorkSections({ work }: { work: ServiceWork }) {
  const toBookings = () => router.push("/vendor/bookings" as never);
  const count = (status: string) => work.listings.filter((listing) => listing.status === status).length;
  return (
    <>
      <SellerSection title="Coming up" actionLabel="All bookings" onAction={toBookings}>
        {work.diary.length ? (
          <RowGroup>
            {work.diary.slice(0, 4).map((job, index, shown) => (
              <ListRow
                key={job.id}
                icon="calendar"
                title={when(job.startsAt)}
                description={[job.title, job.customer, job.city].filter(Boolean).join(", ")}
                value={formatMoney(job.amount)}
                divider={index < shown.length - 1}
                onPress={() => router.push(`/vendor/bookings/${job.id}` as never)}
              />
            ))}
          </RowGroup>
        ) : (
          <Txt variant="label" weight="regular" color="muted">Nothing booked in. Confirmed bookings with a date show up here, soonest first.</Txt>
        )}
      </SellerSection>
      {work.quotesToPrice.length ? (
        <SellerSection title="Quote requests" actionLabel="All quotes" onAction={() => router.push("/vendor/bookings?queue=quotes" as never)}>
          <RowGroup>
            {work.quotesToPrice.slice(0, 3).map((quote, index, shown) => (
              <ListRow key={quote.id} divider={index < shown.length - 1} title={quote.title} description={quote.brief} onPress={() => router.push(`/vendor/quotes/${quote.id}` as never)} />
            ))}
          </RowGroup>
        </SellerSection>
      ) : null}
      <SellerSection title="Service listings" actionLabel="Manage" onAction={() => router.push("/vendor/services" as never)}>
        {work.listings.length ? (
          <FigureGroup
            figures={[
              { label: "Live", value: String(count("active")) },
              { label: "In review", value: String(count("pending_review")) },
              { label: "Paused", value: String(count("paused")) },
            ]}
          />
        ) : (
          <Txt variant="label" weight="regular" color="muted">You haven’t listed any work yet. ODOS reviews each listing before it goes live.</Txt>
        )}
      </SellerSection>
    </>
  );
}
