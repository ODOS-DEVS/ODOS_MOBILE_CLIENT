import { formatMoney, ListRow, RowGroup, Txt } from "@/components/ui";
import { FigureLine, SellerSection } from "@/components/vendor/SellerSection";
import type { ServiceWork } from "@/services/sellerInsightsService";
import { router } from "expo-router";
import React from "react";
import { View } from "react-native";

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
            {work.diary.slice(0, 4).map((job, index, list) => (
              <ListRow
                key={job.id}
                icon="calendar"
                title={when(job.startsAt)}
                description={[job.title, job.customer, job.city].filter(Boolean).join(", ")}
                value={formatMoney(job.amount)}
                divider={index < list.length - 1}
                onPress={toBookings}
              />
            ))}
          </RowGroup>
        ) : (
          <Txt color="muted">Nothing booked in. Confirmed bookings with a date show up here, soonest first.</Txt>
        )}
      </SellerSection>
      {work.quotesToPrice.length ? (
        <SellerSection title="Quote requests" actionLabel="View all" onAction={toBookings}>
          <RowGroup>
            {work.quotesToPrice.slice(0, 3).map((quote, index, list) => (
              <ListRow key={quote.id} title={quote.reference} description={quote.brief} divider={index < list.length - 1} onPress={toBookings} />
            ))}
          </RowGroup>
        </SellerSection>
      ) : null}
      <SellerSection title="Service listings" actionLabel="Manage" onAction={() => router.push("/vendor/services" as never)}>
        {work.listings.length ? (
          <View>
            <FigureLine label="Live" value={String(count("active"))} />
            <FigureLine label="Waiting for review" value={String(count("pending_review"))} />
            <FigureLine label="Paused" value={String(count("paused"))} last />
          </View>
        ) : (
          <Txt color="muted">You haven’t listed any work yet. ODOS reviews each listing before it goes live.</Txt>
        )}
      </SellerSection>
    </>
  );
}
