import StoreLocationPicker from "@/components/location/StoreLocationPicker";
import StoreSocialLinksEditor from "@/components/store/StoreSocialLinksEditor";
import { BottomBar, Button, Chip, ErrorState, ListRow, TextField, ToggleRow, Txt, type IconName } from "@/components/ui";
import { RegionCityFields } from "@/components/vendor/RegionCityFields";
import { SelectField } from "@/components/vendor/SelectField";
import { SaveButton, SellerScreen, SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { StoreBrandingFields } from "@/components/vendor/StoreBrandingFields";
import StoreHoursEditor from "@/components/vendor/StoreHoursEditor";
import { StoreVerificationCard } from "@/components/vendor/StoreVerificationCard";
import { STORE_AUDIENCE_OPTIONS } from "@/constants/storeAudience";
import { useToast } from "@/context/ToastContext";
import { useCatalogCategories } from "@/hooks/useCatalog";
import { useMarkets } from "@/hooks/useCommerce";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { useVendorSession } from "@/hooks/useVendorSession";
import { useStoreStore } from "@/stores/storeStore";
import type { ManagedStoreProfile } from "@/types/store";
import type { VendorSessionContext } from "@/types/vendor";
import {
  DEFAULT_HOURS,
  readStoreProfileForm,
  STORE_DESCRIPTION_MAX,
  storeProfileForm,
  VACATION_MESSAGE_MAX,
  type StoreProfileErrors,
  type StoreProfileForm,
} from "@/utils/storeProfileForm";
import { computeStoreOpenStatus, formatTimeLabel, type BusinessHoursMap } from "@/utils/storeHours";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

type Part = "about" | "contact" | "place" | "hours" | "links" | "break" | "verify";

/** Which page puts each answer right. */
const PART_OF: Partial<Record<keyof StoreProfileForm, Part>> = {
  name: "about",
  description: "about",
  category: "about",
  email: "contact",
  whatsappUrl: "contact",
  region: "place",
  city: "place",
  location: "place",
  businessHours: "hours",
  instagramUrl: "links",
  facebookUrl: "links",
  tiktokUrl: "links",
  twitterUrl: "links",
  websiteUrl: "links",
};

const TITLES: Record<Part, string> = {
  about: "Name and story",
  contact: "How to reach you",
  place: "Where you are",
  hours: "Opening hours",
  links: "Your other pages",
  break: "Take a break",
  verify: "Verification",
};

const openPart = (part: Part) => router.push({ pathname: "/vendor/store", params: { part } } as never);

/** "Open until 5:00 PM", or when it opens next. The preview says it as the shop page does. */
function hoursLine(hours: BusinessHoursMap | null | undefined) {
  const status = computeStoreOpenStatus(hours);
  if (!status) return null;
  return status.label.replace(" · Closes ", " until ").replace(" · Opens ", ". Opens ");
}

/** The shop page as shoppers see it, with one short page for each part of it (`?part=`). */
export default function VendorStoreScreen() {
  const { part } = useLocalSearchParams<{ part?: Part }>();
  const { session } = useVendorSession();
  const store = useStoreStore((state) => state.storeProfile);
  const error = useStoreStore((state) => state.error);
  const isLoading = useStoreStore((state) => state.isLoadingStore);
  const fetchStoreProfile = useStoreStore((state) => state.fetchStoreProfile);

  // Another phone or the website may have changed it since it was last read.
  useEffect(() => {
    if (session.accessToken) void fetchStoreProfile(session);
  }, [fetchStoreProfile, session]);

  if (store) return <StoreProfile key={store.id} store={store} session={session} part={part && part in TITLES ? part : undefined} />;
  return (
    <SellerScreen>
      {error && !isLoading ? (
        <ErrorState title="We couldn’t load your store" onRetry={() => void fetchStoreProfile(session)} />
      ) : (
        <SellerSkeleton />
      )}
    </SellerScreen>
  );
}

function StoreProfile({ store, session, part }: { store: ManagedStoreProfile; session: VendorSessionContext; part?: Part }) {
  const { showSuccessToast, showErrorToast } = useToast();
  const updateStoreProfile = useStoreStore((state) => state.updateStoreProfile);
  const saving = useStoreStore((state) => state.isSavingStore);
  const { categories } = useCatalogCategories();
  const { markets } = useMarkets();

  // Only what has been touched is kept, so a fresher copy of the store shows through.
  const [edits, setEdits] = useState<Partial<StoreProfileForm>>({});
  const [errors, setErrors] = useState<StoreProfileErrors>({});
  const form = useMemo(() => ({ ...storeProfileForm(store), ...edits }), [edits, store]);
  const dirty = Object.keys(edits).length > 0;

  const change = (patch: Partial<StoreProfileForm>) => {
    setEdits((now) => ({ ...now, ...patch }));
    setErrors((now) => {
      const next = { ...now };
      for (const key of Object.keys(patch)) delete next[key as keyof StoreProfileForm];
      return next;
    });
  };

  useUnsavedGuard(dirty, "Your changes to your shop page will be lost.");
  // Leaving waits for the guard to see there is nothing left to save.
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!saved || !part) return;
    if (router.canGoBack()) router.back();
    else router.replace("/vendor/store" as never);
  }, [part, saved]);

  const save = async () => {
    const { errors: problems, input } = readStoreProfileForm(form, store);
    setErrors(problems);
    const [field, first] = Object.entries(problems)[0] ?? [];
    if (first) {
      showErrorToast(first);
      // The whole page is saved at once, so what is missing may be on another part.
      const needs = PART_OF[field as keyof StoreProfileForm];
      if (needs && needs !== part) openPart(needs);
      return;
    }
    try {
      await updateStoreProfile(session, input);
      setEdits({});
      setSaved(true);
      showSuccessToast("Your shop page is updated");
    } catch (error) {
      showErrorToast(error instanceof Error ? error.message : "We couldn’t save your store. Try again.");
    }
  };

  const categoryOptions = useMemo(() => {
    const names = categories.map((category) => category.title);
    return (form.category && !names.includes(form.category) ? [form.category, ...names] : names).map((name) => ({ value: name, label: name }));
  }, [categories, form.category]);
  const marketOptions = useMemo(
    () => [{ value: "", label: "Not in a listed market" }, ...markets.map((market) => ({ value: market.id, label: market.title }))],
    [markets],
  );

  const place = [form.city, form.region].filter((entry, index, all) => entry && all.indexOf(entry) === index).join(", ");
  const today = hoursLine(form.businessHours);
  const linked = [form.instagramUrl, form.facebookUrl, form.tiktokUrl, form.twitterUrl, form.websiteUrl].filter(Boolean).length;
  const preview = (
    <StoreBrandingFields
      name={form.name}
      logo={form.logoImage || store.logoImage || ""}
      banner={form.bannerImage || store.bannerImage || ""}
      onPick={(which, uri) => change(which === "logo" ? { logoImage: uri } : { bannerImage: uri })}
      description={form.description}
      facts={[[form.category, place].filter(Boolean).join(", "), form.isOnVacation ? null : today, form.contactPublic ? [form.phone, form.email].filter(Boolean).join(", ") : null]}
      note={form.isOnVacation ? form.vacationMessage.trim() || "On a break, not taking orders" : null}
    />
  );
  const footer = dirty ? (
    <BottomBar>
      <SaveButton label="Save" saving={saving} onPress={() => void save()} />
    </BottomBar>
  ) : null;

  if (!part) {
    const rows: { part: Part; icon: IconName; now: string }[] = [
      { part: "about", icon: "store", now: form.category || "Say what you sell" },
      { part: "contact", icon: "phone", now: form.phone ? `${form.phone}, ${form.contactPublic ? "shown to shoppers" : "kept private"}` : "No phone number yet" },
      { part: "place", icon: "map-pin", now: form.location || place || "Add your address" },
      { part: "hours", icon: "clock", now: today ?? "Not set yet" },
      { part: "links", icon: "link", now: linked ? `${linked} added` : "Instagram, TikTok, your website" },
      { part: "break", icon: "calendar-off", now: form.isOnVacation ? "On. Shoppers can’t order" : "Close the shop for a while" },
      { part: "verify", icon: "badge-check", now: { verified: "Verified", pending: "ODOS is checking your certificate", unverified: "Add your business certificate" }[store.verificationStatus] },
    ];
    return (
      <SellerScreen footer={footer}>
        <SellerScroll gap={20}>
          <Txt variant="title">Your shop page</Txt>
          {preview}
          <Button label="Open it as a shopper" icon="eye" variant="outline" full onPress={() => router.push(`/screens/stores/${store.id}` as never)} />
          <View style={styles.rows}>
            {rows.map((row) => (
              <ListRow key={row.part} icon={row.icon} title={TITLES[row.part]} description={row.now} onPress={() => openPart(row.part)} />
            ))}
          </View>
        </SellerScroll>
      </SellerScreen>
    );
  }

  return (
    <SellerScreen footer={footer}>
      <SellerScroll gap={20}>
        <Txt variant="title">{TITLES[part]}</Txt>
        {part === "about" || part === "contact" || part === "break" ? preview : null}
        {part === "about" ? (
          <View>
            <TextField
              label="Store name"
              value={form.name}
              onChangeText={(name) => change({ name })}
              errorMessage={errors.name}
              maxLength={160}
              autoCapitalize="words"
            />
            <TextField
              label="Description"
              hint={`${form.description.length} of ${STORE_DESCRIPTION_MAX}`}
              value={form.description}
              onChangeText={(description) => change({ description })}
              errorMessage={errors.description}
              placeholder="What you sell, and what makes your shop worth a visit"
              multiline
              numberOfLines={4}
            />
            <SelectField
              label="Business category"
              value={form.category}
              placeholder="Choose a category"
              options={categoryOptions}
              onChange={(category) => change({ category })}
              errorMessage={errors.category}
            />
            <Txt variant="label">Who you sell to</Txt>
            <View style={styles.chips}>
              {STORE_AUDIENCE_OPTIONS.map((audience) => {
                const selected = form.audienceSlugs.includes(audience.value);
                return (
                  <Chip
                    key={audience.value}
                    label={audience.label}
                    selected={selected}
                    onPress={() =>
                      change({
                        audienceSlugs: selected
                          ? form.audienceSlugs.filter((slug) => slug !== audience.value)
                          : [...form.audienceSlugs, audience.value],
                      })
                    }
                  />
                );
              })}
            </View>
          </View>
        ) : null}
        {part === "contact" ? (
          <View>
            <TextField
              label="Business phone"
              icon="phone"
              value={form.phone}
              onChangeText={(phone) => change({ phone })}
              helperText="Use a shop number, not your personal one, if you plan to show it."
              keyboardType="phone-pad"
              maxLength={30}
            />
            <TextField
              label="WhatsApp"
              icon="message-circle"
              value={form.whatsappUrl}
              onChangeText={(whatsappUrl) => change({ whatsappUrl })}
              placeholder="024 123 4567 or wa.me link"
              errorMessage={errors.whatsappUrl}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={255}
            />
            <TextField
              label="Business email"
              icon="mail"
              hint="Optional"
              value={form.email}
              onChangeText={(email) => change({ email })}
              errorMessage={errors.email}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={255}
            />
            <ToggleRow
              title="Show these on my store page"
              description="Shoppers can always reach you in ODOS chat, which keeps your number private."
              value={form.contactPublic}
              onChange={(contactPublic) => change({ contactPublic })}
              style={styles.flushRow}
            />
          </View>
        ) : null}
        {part === "place" ? (
          <View>
            <RegionCityFields region={form.region} city={form.city} onChange={change} errors={errors} />
            <StoreLocationPicker
              value={{ address: form.location, latitude: form.latitude, longitude: form.longitude }}
              onChange={(place) => change({ location: place.address, latitude: place.latitude, longitude: place.longitude })}
              errorMessage={errors.location}
              city={form.city}
              region={form.region}
            />
            <SelectField
              label="Market"
              hint="Optional"
              value={form.marketId}
              placeholder="Not in a listed market"
              options={marketOptions}
              onChange={(marketId) => change({ marketId })}
              helperText="Shoppers looking at a market see the stores in it."
            />
          </View>
        ) : null}
        {part === "hours" ? (
          <View style={styles.hours}>
            <Txt color="muted">{form.businessHours ? weekLine(form.businessHours) : "Not set yet. Change a day to set them."}</Txt>
            <StoreHoursEditor value={form.businessHours ?? DEFAULT_HOURS} onChange={(businessHours) => change({ businessHours })} />
            {errors.businessHours ? (
              <Txt variant="small" color="danger">
                {errors.businessHours}
              </Txt>
            ) : null}
          </View>
        ) : null}
        {part === "links" ? (
          <StoreSocialLinksEditor value={form} errors={errors} onChange={(key, text) => change({ [key]: text })} />
        ) : null}
        {part === "break" ? (
          <View>
            <ToggleRow
              title="Close the shop for now"
              description="Shoppers can still see your store and products, but can’t order."
              value={Boolean(form.isOnVacation)}
              onChange={(isOnVacation) => change({ isOnVacation })}
              style={styles.flushRow}
            />
            {form.isOnVacation ? (
              <TextField
                label="Message to shoppers"
                hint="Optional"
                value={form.vacationMessage}
                onChangeText={(vacationMessage) => change({ vacationMessage })}
                placeholder="Back on the 14th. Thanks for your patience."
                helperText="Shown on your store page while you’re away."
                maxLength={VACATION_MESSAGE_MAX}
                multiline
              />
            ) : null}
          </View>
        ) : null}
        {part === "verify" ? <StoreVerificationCard store={store} session={session} /> : null}
      </SellerScroll>
    </SellerScreen>
  );
}

/** "Open 6 days a week, 8:00 AM to 6:00 PM." */
function weekLine(hours: BusinessHoursMap) {
  const open = Object.values(hours).filter((day) => !day.closed);
  if (!open.length) return "Closed all week.";
  const same = open.every((day) => day.open === open[0].open && day.close === open[0].close);
  return `Open ${open.length === 7 ? "every day" : `${open.length} ${open.length === 1 ? "day" : "days"} a week`}${same ? `, ${formatTimeLabel(open[0].open)} to ${formatTimeLabel(open[0].close)}` : ""}.`;
}

const styles = StyleSheet.create({
  rows: { marginHorizontal: -16 },
  hours: { gap: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  flushRow: { paddingHorizontal: 0 },
});
