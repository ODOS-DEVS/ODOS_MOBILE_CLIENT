import { Badge, BottomBar, Button, confirm, ErrorState, formatMoney, haptic, ListRow, Media, Notice, Txt, type IconName } from "@/components/ui";
import { SellerScreen, SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { StandingNotice } from "@/components/vendor/services/ServicesHome";
import { useListing, useListingMenu, useListingPhotos, useListingWeek } from "@/components/vendor/services/useListing";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useVendorSession } from "@/hooks/useVendorSession";
import { getProviderState, setServiceStatus } from "@/services/vendorServicesService";
import { listingStatus, listingStep, ownPrice } from "@/utils/ownServices";
import { problemText } from "@/utils/problemText";
import { isQuoted } from "@/utils/serviceBookings";
import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** One listing: where it stands, what it still needs, and the page for each part of it. */
export function ListingHub({ serviceId }: { serviceId: string }) {
  const { colors } = useTheme();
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

  const status = listingStatus(service.status);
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
    const agreed = await confirm({ title: "Archive this service?", message: "It leaves your storefront and stays here in case you want it again. Bookings you already have carry on.", confirmLabel: "Archive", destructive: true });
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
      <SellerScroll onRefresh={() => void refresh()} isRefreshing={listing.isRefreshing} gap={22}>
        <View style={styles.head}>
          <Media source={photos.data?.[0]?.imageUrl ?? service.imageUrl} name={service.title} width={84} style={styles.photo} />
          <View style={styles.words}>
            <Txt variant="heading">{service.title}</Txt>
            <Txt tabular>{service.pricingModel === "package" && cheapest !== null ? `From ${formatMoney(cheapest)}` : ownPrice(service)}</Txt>
            <View style={styles.badges}>
              <Badge label={status.label} tone={status.tone} />
              <Badge label={quoted ? "Quote first" : service.bookingType === "instant" ? "Instant booking" : "By request"} />
            </View>
          </View>
        </View>
        {service.status === "rejected" ? (
          <Notice tone="danger" title="ODOS asked for changes" message="Change what was asked for and submit it again." />
        ) : service.status === "pending_review" ? (
          <Notice message="ODOS is looking at this listing. You can still change it while you wait." />
        ) : null}
        {blocked && standing.data ? <StandingNotice state={standing.data} /> : null}
        <View style={{ marginHorizontal: -16, borderTopWidth: 1, borderTopColor: colors.line }}>
          {parts.map((part) => (
            <ListRow
              key={part.part}
              icon={part.icon}
              title={part.title}
              description={part.description}
              badge={part.todo ? { label: "To do", tone: "accent" } : undefined}
              divider
              onPress={() => go(part.part)}
            />
          ))}
          {service.status === "active" ? (
            <ListRow icon="eye" title="See it as shoppers do" divider onPress={() => router.push({ pathname: "/(root)/screens/services/[serviceId]", params: { serviceId: service.id } })} />
          ) : null}
          {service.status !== "archived" ? <ListRow icon="archive" title="Archive this service" destructive onPress={() => void archive()} /> : null}
        </View>
      </SellerScroll>
    </SellerScreen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  head: { flexDirection: "row", gap: 16 },
  photo: { width: 84, height: 84, borderRadius: radius.lg },
  words: { flex: 1, minWidth: 0, gap: 3 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 5 },
});
