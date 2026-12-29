import StoreLocationPicker from "@/components/location/StoreLocationPicker";
import StoreSocialLinksEditor from "@/components/store/StoreSocialLinksEditor";
import { BottomBar, Chip, ErrorState, IconButton, Notice, TextField, ToggleRow, Txt } from "@/components/ui";
import { RegionCityFields } from "@/components/vendor/RegionCityFields";
import { SelectField } from "@/components/vendor/SelectField";
import { SaveButton, SellerScreen, SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { SellerSection } from "@/components/vendor/SellerSection";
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
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

export default function VendorStoreScreen() {
  const { session } = useVendorSession();
  const store = useStoreStore((state) => state.storeProfile);
  const error = useStoreStore((state) => state.error);
  const isLoading = useStoreStore((state) => state.isLoadingStore);
  const fetchStoreProfile = useStoreStore((state) => state.fetchStoreProfile);

  // Another phone or the website may have changed it since it was last read.
  useEffect(() => {
    if (session.accessToken) void fetchStoreProfile(session);
  }, [fetchStoreProfile, session]);

  if (store) return <StoreProfile key={store.id} store={store} session={session} />;
  return (
    <SellerScreen title="Store profile">
      {error && !isLoading ? (
        <ErrorState title="We couldn’t load your store" onRetry={() => void fetchStoreProfile(session)} />
      ) : (
        <SellerSkeleton />
      )}
    </SellerScreen>
  );
}

function StoreProfile({ store, session }: { store: ManagedStoreProfile; session: VendorSessionContext }) {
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

  useUnsavedGuard(dirty, "Your changes to the store profile will be lost.");

  const save = async () => {
    const { errors: problems, input } = readStoreProfileForm(form, store);
    setErrors(problems);
    const first = Object.values(problems)[0];
    if (first) {
      showErrorToast(first);
      return;
    }
    try {
      await updateStoreProfile(session, input);
      setEdits({});
      showSuccessToast("Store profile saved");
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

  return (
    <SellerScreen
      title="Store profile"
      subtitle="Changes go live as soon as you save"
      actions={
        <IconButton
          icon="external-link"
          label="View my store"
          onPress={() => router.push(`/screens/stores/${store.id}` as never)}
        />
      }
      footer={
        dirty ? (
          <BottomBar>
            <SaveButton label="Save store profile" saving={saving} onPress={() => void save()} />
          </BottomBar>
        ) : null
      }
    >
      <SellerScroll>
        {form.isOnVacation ? (
          <Notice
            tone="warning"
            title={store.isOnVacation ? "Vacation mode is on" : "Vacation mode goes on when you save"}
            message="Shoppers can see your store and products, but can’t order until you turn it off."
          />
        ) : null}

        <StoreBrandingFields
          name={form.name}
          logo={form.logoImage || store.logoImage || ""}
          banner={form.bannerImage || store.bannerImage || ""}
          onPick={(which, uri) => change(which === "logo" ? { logoImage: uri } : { bannerImage: uri })}
        />

        <SellerSection title="Business details">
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
        </SellerSection>

        <SellerSection title="Contact details">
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
              description="Off until you turn it on. Shoppers can always reach you through ODOS chat, which keeps your number private."
              value={form.contactPublic}
              onChange={(contactPublic) => change({ contactPublic })}
              style={styles.flushRow}
            />
          </View>
        </SellerSection>

        <SellerSection title="Where you are">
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
        </SellerSection>

        <SellerSection
          title="Opening hours"
          description={form.businessHours ? undefined : "Not set yet. Change a day to set them, and shoppers see when you are open."}
        >
          <StoreHoursEditor value={form.businessHours ?? DEFAULT_HOURS} onChange={(businessHours) => change({ businessHours })} />
          {errors.businessHours ? (
            <Txt variant="small" color="danger">
              {errors.businessHours}
            </Txt>
          ) : null}
        </SellerSection>

        <SellerSection title="Links" description="Your pages elsewhere. A name or a full link both work.">
          <StoreSocialLinksEditor value={form} errors={errors} onChange={(key, text) => change({ [key]: text })} />
        </SellerSection>

        <SellerSection title="Availability">
          <View>
            <ToggleRow
              title="Vacation mode"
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
        </SellerSection>

        <StoreVerificationCard store={store} session={session} />
      </SellerScroll>
    </SellerScreen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  flushRow: { paddingHorizontal: 0 },
});
