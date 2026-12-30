import { BottomBar, Button, confirm, ErrorState, formatMoney, haptic, ListRow, Media, RowGroup, Txt, type IconName } from "@/components/ui";
import { SellerScreen, SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { StateCard } from "@/components/vendor/SellerSection";
import { StandingNotice } from "@/components/vendor/services/ServicesHome";
import { useListing, useListingMenu, useListingPhotos, useListingWeek } from "@/components/vendor/services/useListing";
import { radius } from "@/constants/theme";
import { useToast } from "@/context/ToastContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useVendorSession } from "@/hooks/useVendorSession";
import { getProviderState, setServiceStatus } from "@/services/vendorServicesService";
import type { ServiceStatus } from "@/types/service";
import { listingStep, ownPrice } from "@/utils/ownServices";
import { problemText } from "@/utils/problemText";
import { isQuoted } from "@/utils/serviceBookings";
import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** Whether shoppers can book this, and what is left to do. */
function standingOf(status: ServiceStatus, todo: string[], reason: string | null): { title: string; body: string } {
  const left = todo.length ? `Still to do: ${todo.join(", ")}.` : "";
  switch (status) {
    case "active":
      return { title: "Taking bookings", body: left || "Shoppers can find and book this." };
    case "pending_review":
      return { title: "With ODOS", body: "We’re looking at this listing. You can still change it while you wait." };
    case "rejected":
      return { title: "Needs a change", body: reason ? `${reason}\nPut that right and send it again.` : "Change what ODOS asked for and send it again." };
    case "paused":
      return { title: "Paused", body: "Shoppers can’t see it. Bookings you already have carry on." };
    case "archived":
      return { title: "Archived", body: "It’s off your shop page and kept here in case you want it again." };
    default:
      return { title: todo.length ? `${todo.length} ${todo.length === 1 ? "thing" : "things"} left` : "Ready to send", body: left || "Send it to ODOS and it goes live once it’s checked." };
  }
}

/** One listing: where it stands, what it still needs, and the page for each part of it. */
export function ListingHub({ serviceId }: { serviceId: string }) {
  const { accessToken } = useVendorSession();
  const { showSuccessToast, showErrorToast } = useToast();
  const listing = useListing(serviceId);
  const menu = useListingMenu(serviceId);
  const photos = useListingPhotos(serviceId);
  const week = useListingWeek(serviceId);
  const standing = useSellerQuery("provider-state", getProviderState);
  const [busy, setBusy] = useState(false);
  const service = listing.data;
  const refresh = async () => {
    await Promise.all([listing.refresh(), menu.refresh(), photos.refresh(), week.refresh(), standing.refresh()]);
  };

  if (!service) {
    return (
      <SellerScreen title="Service">
        {listing.error ? <ErrorState error={listing.error} title="We couldn’t open that listing" retrying={listing.isRefreshing} onRetry={() => void listing.refresh()} /> : <SellerSkeleton rows={5} />}
      </SellerScreen>
    );
  }

  const step = listingStep(service.status);
  const packages = menu.data?.packages.filter((pack) => pack.isActive) ?? [];
  const cheapest = packages.length ? Math.min(...packages.map((pack) => pack.price)) : null;
  const extras = menu.data?.addons.filter((addon) => addon.isActive).length ?? 0;
  const openDays = new Set(week.data?.map((rule) => rule.weekday)).size;
  const quoted = isQuoted(service);
  const needsPackages = service.pricingModel === "package" && Boolean(menu.data) && !packages.length;
  const needsPhotos = Boolean(photos.data) && !photos.data!.length;
  const needsHours = Boolean(week.data) && !openDays && !quoted;
  const blocked = step.needsApproval && standing.data ? !standing.data.canSubmitListings : false;
  const go = (part: string) => router.push(`/vendor/services/${service.id}/${part}` as never);

  const parts: { icon: IconName; title: string; description: string; todo: boolean; part: string }[] = [
    { icon: "square-pen", title: "Details", description: "Name, words, how it’s charged and booked", todo: false, part: "edit" },
    {
      icon: "tag",
      title: "Packages and extras",
      description: !menu.data
        ? "What customers choose from"
        : packages.length
          ? `${packages.length} ${packages.length === 1 ? "package" : "packages"}, from ${formatMoney(cheapest!)}${extras ? `, and ${extras} ${extras === 1 ? "extra" : "extras"}` : ""}`
          : extras
            ? `${extras} ${extras === 1 ? "extra" : "extras"}`
            : "None yet",
      todo: needsPackages,
      part: "prices",
    },
    {
      icon: "images",
      title: "Photos",
      description: photos.data ? (photos.data.length ? `${photos.data.length} ${photos.data.length === 1 ? "photo" : "photos"}` : "Customers choose by looking") : "Work you’ve finished",
      todo: needsPhotos,
      part: "photos",
    },
    {
      icon: "calendar-clock",
      title: "Hours and days off",
      description: !week.data ? "When you can be booked" : openDays ? `Open ${openDays} ${openDays === 1 ? "day" : "days"} a week` : "No hours set, so no times are offered",
      todo: needsHours,
      part: "hours",
    },
  ];

  const todo = parts.filter((part) => part.todo).map((part) => part.title.toLowerCase());

  const move = async () => {
    if (!accessToken) return;
    if (service.status === "active") {
      const agreed = await confirm({ title: "Pause this service?", message: "Shoppers won’t see it until you put it back. Bookings you already have carry on.", confirmLabel: "Pause" });
      if (!agreed) return;
    }
    setBusy(true);
    try {
      await setServiceStatus(accessToken, service.id, step.to);
      haptic.success();
      showSuccessToast(step.done);
      await listing.refresh();
    } catch (error) {
      haptic.error();
      showErrorToast(problemText(error, "We couldn’t change that. Check your connection and try again."));
    } finally {
      setBusy(false);
    }
  };

  const archive = async () => {
    if (!accessToken) return;
    const agreed = await confirm({ title: "Archive this service?", message: "It leaves your shop page and stays here in case you want it again. Bookings you already have carry on.", confirmLabel: "Archive", destructive: true });
    if (!agreed) return;
    try {
      await setServiceStatus(accessToken, service.id, "archived");
      showSuccessToast("Service archived.");
      await listing.refresh();
    } catch (error) {
      showErrorToast(problemText(error, "We couldn’t archive that. Check your connection and try again."));
    }
  };

  return (
    <SellerScreen
      title="Service"
      footer={
        <BottomBar note={blocked ? <Txt variant="small" color="muted">ODOS needs to approve you as a service provider first.</Txt> : undefined}>
          <Button full size="lg" label={step.label} variant={step.needsApproval ? "accent" : "outline"} disabled={blocked} loading={busy} onPress={() => void move()} style={styles.fill} />
        </BottomBar>
      }
    >
      <SellerScroll onRefresh={() => void refresh()} isRefreshing={listing.isRefreshing} gap={18}>
        <Media source={photos.data?.[0]?.imageUrl ?? service.imageUrl} name={service.title} style={styles.photo} />
        <View style={styles.words}>
          <Txt variant="heading">{service.title}</Txt>
          <Txt variant="label" weight="regular" color="muted" tabular>
            {`${service.pricingModel === "package" && cheapest !== null ? `From ${formatMoney(cheapest)}` : ownPrice(service)}, ${quoted ? "priced per job" : service.bookingType === "instant" ? "booked instantly" : "booked by request"}`}
          </Txt>
        </View>
        <StateCard {...standingOf(service.status, todo, service.rejectionReason)} />
        {blocked && standing.data ? <StandingNotice state={standing.data} /> : null}
        <RowGroup>
          {parts.map((part, index) => (
            <ListRow key={part.part} divider={index < parts.length - 1} icon={part.icon} title={part.title} description={part.description} badge={part.todo ? { label: "To do", tone: "warning" } : undefined} onPress={() => go(part.part)} />
          ))}
        </RowGroup>
        <RowGroup>
          {service.status === "active" ? (
            <ListRow icon="eye" title="See it as shoppers do" divider onPress={() => router.push({ pathname: "/(root)/screens/services/[serviceId]", params: { serviceId: service.id } })} />
          ) : null}
          {service.status !== "archived" ? <ListRow icon="archive" title="Archive this service" destructive onPress={() => void archive()} /> : null}
        </RowGroup>
      </SellerScroll>
    </SellerScreen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  photo: { aspectRatio: 2, borderRadius: radius.lg, borderCurve: "continuous" },
  words: { gap: 2 },
});
