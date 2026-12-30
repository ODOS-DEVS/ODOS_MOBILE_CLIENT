import { Badge, Button, EmptyState, ErrorState, Icon, ListRow, Media, Notice, Press, RowGroup, ToggleRow, Txt } from "@/components/ui";
import { SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useVendorSession } from "@/hooks/useVendorSession";
import { getProviderState, listMyServices, setWorksAlone, switchServicesOn, worksAlone } from "@/services/vendorServicesService";
import { useStoreStore } from "@/stores/storeStore";
import type { ProviderState, ServiceSummary } from "@/types/service";
import { listingStatus, ownPrice } from "@/utils/ownServices";
import { problemText } from "@/utils/problemText";
import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const go = (path: string) => router.push(path as never);

/** The work a business offers: whether it may take bookings, and each listing. */
export function ServicesHome() {
  const standing = useSellerQuery("provider-state", getProviderState);
  const on = standing.data?.servicesEnabled === true;
  const listings = useSellerQuery(on ? "my-services" : null, listMyServices);
  const refresh = async () => {
    await Promise.all([standing.refresh(), on ? listings.refresh() : null]);
  };

  if (!standing.data) return standing.error ? <ErrorState error={standing.error} onRetry={() => void standing.refresh()} retrying={standing.isRefreshing} /> : <SellerSkeleton rows={4} />;
  if (!on) return <SwitchOn state={standing.data} onDone={(state) => standing.setData(() => state)} />;

  const rows = listings.data;
  return (
    <SellerScroll onRefresh={() => void refresh()} isRefreshing={standing.isRefreshing || listings.isRefreshing}>
      <StandingNotice state={standing.data} />
      {!rows ? (
        listings.error ? (
          <ErrorState compact error={listings.error} title="We couldn’t load your services" retrying={listings.isRefreshing} onRetry={() => void listings.refresh()} />
        ) : (
          <SellerSkeleton rows={3} />
        )
      ) : rows.length ? (
        <View style={styles.list}>
          {rows.map((service) => (
            <ListingLine key={service.id} service={service} />
          ))}
        </View>
      ) : (
        <EmptyState
          compact
          icon="wrench"
          title="No services listed yet"
          message="Add your first service and customers can find and book it on ODOS."
          action={{ label: "Add your first service", onPress: () => go("/vendor/services/new") }}
        />
      )}
      <RowGroup>
        <ListRow icon="images" title="Past work" description="Finished jobs customers look at before they book" divider onPress={() => go("/vendor/projects")} />
        <ListRow icon="users" title="Your team" description="Who can be sent to a job" onPress={() => go("/vendor/team")} />
      </RowGroup>
      <WorkingStyle />
    </SellerScroll>
  );
}

/** Whether two of this provider's services may be booked for the same time. */
function WorkingStyle() {
  const { accessToken } = useVendorSession();
  const { showErrorToast } = useToast();
  const style = useSellerQuery("working-style", worksAlone);
  const alone = style.data;
  if (alone === undefined) return null;

  const change = async (next: boolean) => {
    if (!accessToken) return;
    style.setData(() => next);
    try {
      await setWorksAlone(accessToken, next);
    } catch (error) {
      style.setData(() => alone);
      showErrorToast(problemText(error, "We couldn’t save that. Check your connection and try again."));
    }
  };

  return (
    <RowGroup>
      <ToggleRow
        icon="calendar-clock"
        title="I work alone"
        description={
          alone
            ? "One booking takes that time for all your services, so you’re never booked twice at once."
            : "Different services can be booked for the same time. Turn this on if you do every job yourself."
        }
        value={alone}
        onChange={(next) => void change(next)}
      />
    </RowGroup>
  );
}

function SwitchOn({ state, onDone }: { state: ProviderState; onDone: (state: ProviderState) => void }) {
  const { session, accessToken } = useVendorSession();
  const { showSuccessToast, showErrorToast } = useToast();
  const fetchStoreProfile = useStoreStore((store) => store.fetchStoreProfile);
  const [busy, setBusy] = useState(false);

  const start = async () => {
    if (!accessToken) return;
    setBusy(true);
    try {
      onDone(await switchServicesOn(accessToken));
      showSuccessToast("Services are on. Create your first listing.");
      // The seller menu reads what the shop offers from its profile.
      void fetchStoreProfile(session);
    } catch (error) {
      showErrorToast(problemText(error, "We couldn’t switch services on. Check your connection and try again."));
    } finally {
      setBusy(false);
    }
  };

  return state.hasStore ? (
    <EmptyState
      icon="wrench"
      title="Start offering services"
      message="Your shop is set up for products. Switch services on to list the work you do and take bookings. Your products carry on exactly as they are."
      action={{ label: "Switch services on", loading: busy, onPress: () => void start() }}
    />
  ) : (
    <EmptyState icon="store" title="Set up your shop first" message="You need a shop before you can list services." action={{ label: "Set up your shop", onPress: () => go("/vendor/store") }} />
  );
}

/** What stands between this provider and going live. Nothing at all once ODOS has approved them. */
export function StandingNotice({ state }: { state: ProviderState }) {
  const apply = (label: string) => <Button size="sm" label={label} onPress={() => go("/vendor/services/apply")} style={styles.start} />;
  // A question from a reviewer is not a refusal, so it comes first and never in red.
  if (state.verification === "changes_requested") {
    return (
      <Notice
        tone="warning"
        title="ODOS needs one more thing before approving you"
        message={`${state.changesRequested ? `${state.changesRequested}\n` : ""}Update your application and send it again. Your listings and drafts are untouched.`}
        action={apply("Update application")}
      />
    );
  }
  if (state.rejectionReason) {
    return (
      <Notice
        tone="danger"
        title="ODOS couldn’t approve you as a service provider yet"
        message={`${state.rejectionReason}\nPut that right and send it again. Your drafts are untouched.`}
        action={apply("Apply again")}
      />
    );
  }
  if (state.verification === "pending" && state.applied) {
    return (
      <Notice
        title="ODOS is checking your trade details"
        message="You don’t need to send anything again. Keep building your listings, and submit them for review once this is approved."
      />
    );
  }
  if (state.canSubmitListings) return null;
  return (
    <Notice
      title="One step before customers can see your work"
      message={
        state.profileOnly
          ? "Your shop is already approved, so we only need to know about the work itself."
          : "ODOS checks every service provider. It’s short: you’re already an approved vendor, so we only need your service details."
      }
      action={apply("Apply to offer services")}
    />
  );
}

/** One listing: its photo, its price, how it is doing and where it stands. */
function ListingLine({ service }: { service: ServiceSummary }) {
  const { colors } = useTheme();
  const status = listingStatus(service.status);
  const doing = [
    service.bookingCount > 0 ? `${service.bookingCount} ${service.bookingCount === 1 ? "job" : "jobs"} done` : null,
    service.rating !== null && service.reviewCount > 0 ? `${service.rating.toFixed(1)} from ${service.reviewCount} ${service.reviewCount === 1 ? "review" : "reviews"}` : null,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <Press sink={0.98} onPress={() => go(`/vendor/services/${service.id}`)} accessibilityLabel={[service.title, status.label, ownPrice(service), doing].filter(Boolean).join(", ")} style={styles.row}>
      <Media source={service.imageUrl} name={service.title} width={68} style={styles.photo} />
      <View style={styles.words}>
        <Txt variant="label" numberOfLines={2}>
          {service.title}
        </Txt>
        <Txt variant="label" weight="bold" tabular>
          {ownPrice(service)}
        </Txt>
        {doing ? (
          <Txt variant="small" color="muted">
            {doing}
          </Txt>
        ) : null}
        <View style={styles.badges}>
          <Badge label={status.label} tone={status.tone} />
          {service.imageUrl ? null : <Badge icon="camera" label="Add a photo" tone="warning" />}
        </View>
      </View>
      <Icon name="chevron-right" size={18} color={colors.muted} />
    </Press>
  );
}

const styles = StyleSheet.create({
  start: { alignSelf: "flex-start" },
  list: { gap: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 9 },
  photo: { width: 68, height: 68, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0, gap: 2 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 3 },
});
