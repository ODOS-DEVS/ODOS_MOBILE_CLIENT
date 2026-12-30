import { Button, Chip, Icon, IconButton, ListRow, Media, Notice, RowGroup, Skeleton, TextField, Txt } from "@/components/ui";
import { Ask, BigChoice, type StepProps } from "@/components/vendor/application/parts";
import { PhotoSourceSheet } from "@/components/vendor/PhotoSourceSheet";
import { RegionCityFields } from "@/components/vendor/RegionCityFields";
import { SelectField } from "@/components/vendor/SelectField";
import { StoreBrandingFields } from "@/components/vendor/StoreBrandingFields";
import StoreLocationPicker from "@/components/location/StoreLocationPicker";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useMarkets } from "@/hooks/useCommerce";
import { formatGhanaCard, ghanaCardError, visibleGhanaCardDigits } from "@/utils/ghanaCard";
import { formatPhoneInput } from "@/utils/phone";
import { sells, serves, WAYS_TO_SELL, type Missing, type StepId } from "@/utils/sellerApplication";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

export function KindStep({ draft, change, servicesOpen }: StepProps & { servicesOpen: boolean }) {
  return (
    <View style={styles.kinds} accessibilityRole="radiogroup">
      {WAYS_TO_SELL.filter((way) => servicesOpen || way.id === "products").map((way) => (
        <BigChoice
          key={way.id}
          icon={way.icon}
          title={way.label}
          description={way.examples}
          selected={draft.offerings.length === way.offerings.length && way.offerings.every((value) => draft.offerings.includes(value))}
          onPress={() => change({ offerings: [...way.offerings] })}
        />
      ))}
      <Txt variant="small" color="muted">
        It takes about five minutes, and your answers are kept as you go. Have your Ghana Card near you.
      </Txt>
    </View>
  );
}

type Categories = { data?: { slug: string; title: string; subtitle: string | null }[]; error?: unknown; refresh: () => Promise<void> };

export function BusinessStep({ draft, change, problem, categories }: StepProps & { categories: Categories }) {
  return (
    <View>
      <TextField label="Business name" value={draft.businessName} onChangeText={(businessName) => change({ businessName })} maxLength={160} placeholder="Irma Fashion House" autoCapitalize="words" errorMessage={problem("businessName")} />
      {sells(draft) ? (
        categories.error && !categories.data ? (
          <View style={styles.gap}>
            <Notice tone="warning" message="We couldn’t load the categories. Your answers are safe." />
            <Button label="Try again" variant="outline" onPress={() => void categories.refresh()} />
          </View>
        ) : (
          <SelectField
            label="Business category"
            value={draft.category}
            placeholder="Choose what you mostly sell"
            options={(categories.data ?? []).map((entry) => ({ value: entry.slug, label: entry.title, description: entry.subtitle ?? undefined }))}
            loading={!categories.data}
            onChange={(category) => change({ category })}
            helperText="Where shoppers will find your shop when they browse."
            errorMessage={problem("category")}
          />
        )
      ) : null}
      <TextField
        label="Business description"
        value={draft.description}
        onChangeText={(description) => change({ description })}
        multiline
        numberOfLines={4}
        maxLength={1000}
        placeholder={serves(draft) && !sells(draft) ? "What work you do, who you do it for, and how you work." : "What you sell and how your business operates."}
        helperText="Only ODOS reads this."
        errorMessage={problem("description")}
      />
      <TextField label="Phone number" value={draft.phone} onChangeText={(text) => change({ phone: formatPhoneInput(text) })} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" maxLength={24} placeholder="024 123 4568" errorMessage={problem("phone")} />
    </View>
  );
}

export function StoreStep({ draft, change, problem }: StepProps) {
  const { markets, isLoading, error, refresh } = useMarkets();
  const shop = sells(draft);
  return (
    <View>
      <TextField
        label={shop ? "Shop name" : "Trading name"}
        value={draft.storeName}
        onChangeText={(storeName) => change({ storeName })}
        maxLength={160}
        autoCapitalize="words"
        placeholder="The name customers will see"
        errorMessage={problem("storeName")}
      />
      <TextField
        label={shop ? "Shop description" : "Short introduction"}
        value={draft.storeDescription}
        onChangeText={(storeDescription) => change({ storeDescription })}
        multiline
        numberOfLines={3}
        maxLength={255}
        placeholder={shop ? "What shoppers will find in your shop" : "One or two lines a customer reads before they contact you"}
        errorMessage={problem("storeDescription")}
      />
      <RegionCityFields region={draft.region} city={draft.city} onChange={change} errors={{ region: problem("region"), city: problem("city") }} />
      {shop ? (
        <Ask label="Preferred market" hint="Shoppers can browse shops by market." error={problem("marketId")}>
          {markets.length ? (
            <View style={styles.chips}>
              {markets.map((market) => (
                <Chip key={market.id} label={market.title} selected={draft.marketId === market.id} onPress={() => change({ marketId: market.id })} />
              ))}
            </View>
          ) : isLoading ? (
            <Skeleton height={96} />
          ) : error ? (
            <Button label="Load the markets again" variant="outline" onPress={() => void refresh()} />
          ) : (
            <Txt variant="label" weight="regular" color="muted">There are no markets to choose from yet.</Txt>
          )}
        </Ask>
      ) : null}
    </View>
  );
}

export function PlaceStep({ draft, change, problem }: StepProps) {
  return (
    <View style={styles.choices}>
      <Txt variant="label" weight="regular" color="muted">Describe it in your own words, then pin it on the map if you can. ODOS reviewers and riders both use this.</Txt>
      <StoreLocationPicker
        value={{ address: draft.address, latitude: draft.latitude, longitude: draft.longitude }}
        onChange={(place) => change({ address: place.address, latitude: place.latitude, longitude: place.longitude })}
        city={draft.city}
        region={draft.region}
        errorMessage={problem("address")}
      />
    </View>
  );
}

export function VerifyStep({ draft, change, problem, again }: StepProps & { again: boolean }) {
  const [picking, setPicking] = useState(false);
  const { colors } = useTheme();
  return (
    <View>
      <Txt variant="label" weight="regular" color="muted" style={styles.lead}>
        Only the ODOS verification team sees this. It is never shown on your storefront, and we never ask for a photo of your card.
      </Txt>
      <TextField
        label="Ghana Card number"
        hint="As printed on your card"
        prefix="GHA-"
        value={visibleGhanaCardDigits(draft.ghanaCard)}
        onChangeText={(text) => change({ ghanaCard: formatGhanaCard(text) })}
        keyboardType="number-pad"
        autoComplete="off"
        placeholder="123456789-0"
        helperText={ghanaCardError(draft.ghanaCard)}
        errorMessage={problem("ghanaCard")}
      />
      <TextField
        label="Business registration number"
        hint="Optional"
        value={draft.registration}
        onChangeText={(text) => change({ registration: text.toUpperCase() })}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={120}
        placeholder="CS123456789"
        helperText="Leave it blank if you are not registered."
      />
      <Ask
        label="Business certificate"
        hint={
          again
            ? "Optional, and only ODOS sees it. If you sent one before we still have it, so add one only to replace it."
            : "Optional, and only ODOS sees it. It is what lets us verify your shop, which earns the verified badge and lifts the limits on new shops."
        }
      >
        {draft.certificate ? (
          <View style={[styles.file, { backgroundColor: colors.surfaceMuted }]}>
            <Icon name="file-text" size={20} color={colors.muted} />
            <Txt numberOfLines={1} style={styles.fill}>
              {draft.certificate.name}
            </Txt>
            <IconButton icon="x" label={`Remove ${draft.certificate.name}`} onPress={() => change({ certificate: null })} />
          </View>
        ) : (
          <Button label="Add the certificate" icon="file-up" variant="outline" onPress={() => setPicking(true)} />
        )}
      </Ask>
      <PhotoSourceSheet open={picking} onClose={() => setPicking(false)} title="Business certificate" certificate onPicked={(files) => change({ certificate: files[0] ?? null })} />
    </View>
  );
}

export function LookStep({ draft, change, missing, onFix }: StepProps & { missing: Missing[]; onFix: (step: StepId) => void }) {
  const [picking, setPicking] = useState(false);
  const shop = sells(draft);
  return (
    <View style={styles.choices}>
      <Txt variant="label" weight="regular" color="muted">
        {shop ? "This is the top of your shop. Tap to add a logo and a cover, or do it later." : "This is the top of your profile. Tap to add a logo and a cover, or do it later."}
      </Txt>
      <StoreBrandingFields
        name={draft.storeName}
        logo={draft.logo?.uri ?? ""}
        banner={draft.banner?.uri ?? ""}
        onPick={(which, uri, file) => change({ [which]: { uri, file } })}
        description={draft.storeDescription}
        facts={[[draft.city, draft.region].filter(Boolean).join(", ")]}
      />
      {shop ? (
        <Ask label="Shop photo" hint="Optional. The front of your shop, or your stall.">
          {draft.shopPhoto ? <Media source={draft.shopPhoto.uri} name={draft.storeName} style={styles.shop} /> : null}
          <Button label={draft.shopPhoto ? "Change the photo" : "Add a photo of your shop"} icon="camera" variant="outline" onPress={() => setPicking(true)} />
        </Ask>
      ) : null}
      {missing.length ? (
        <View style={styles.gap} accessibilityLiveRegion="polite">
          <Txt variant="subheading" accessibilityRole="header">
            {missing.length === 1 ? "One thing left" : `${missing.length} things left`}
          </Txt>
          <RowGroup>
            {missing.map((entry, index) => (
              <ListRow key={entry.field} title={entry.label} divider={index < missing.length - 1} onPress={() => onFix(entry.step)} />
            ))}
          </RowGroup>
        </View>
      ) : (
        <Notice tone="success" message="That’s everything we need. ODOS reviews it and emails you the decision." />
      )}
      <PhotoSourceSheet open={picking} onClose={() => setPicking(false)} title="Shop photo" onPicked={(files) => files[0] && change({ shopPhoto: { uri: files[0].uri, file: files[0] } })} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  choices: { gap: 16 },
  kinds: { gap: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  gap: { gap: 10, marginBottom: 16 },
  lead: { marginBottom: 16 },
  file: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: radius.md, paddingLeft: 16, minHeight: 50 },
  shop: { width: "100%", aspectRatio: 1.6, borderRadius: radius.lg },
});
