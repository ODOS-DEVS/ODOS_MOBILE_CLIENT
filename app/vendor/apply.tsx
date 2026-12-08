import StoreLocationPicker, {
  type StoreLocationValue,
} from "@/components/location/StoreLocationPicker";
import KeyboardAwareScreen from "@/components/layout/KeyboardAwareScreen";
import KeyboardAwareScrollView from "@/components/layout/KeyboardAwareScrollView";
import TextInputField from "@/components/TextInputField";
import {
  AccountActionButton,
  AccountListCard,
  StatusBadge,
  VendorPageIntro,
  VendorScreenShell,
  vendorStyles,
} from "@/components/vendor/VendorUi";
import Fonts from "@/constants/Fonts";
import type { ThemeColors } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useMarkets } from "@/hooks/useCommerce";
import { useVendorSession } from "@/hooks/useVendorSession";
import {
  GHANA_CARD_DIGITS,
  formatGhanaCard,
  ghanaCardError,
  isCompleteGhanaCard,
  visibleGhanaCardDigits,
} from "@/utils/ghanaCard";
import { fetchBusinessCategories, type BusinessCategoryOption } from "@/services/vendorService";
import { useVendorStore } from "@/stores/vendorStore";
import { rMS, rS, rV, useResponsive } from "@/styles/responsive";
import type { VendorApplicationInput } from "@/types/vendor";
import { getStoreLocationValidationError } from "@/utils/location";
import { pickChatImage, pickCroppedImage } from "@/utils/imagePicker";
import { resolveImageSource } from "@/utils/media";
import CommerceImage from "@/components/media/CommerceImage";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type FormErrors = Partial<Record<keyof VendorApplicationInput, string>>;

const initialForm = (phoneNumber?: string | null): VendorApplicationInput => ({
  businessName: "",
  businessCategory: "",
  businessDescription: "",
  phoneNumber: phoneNumber ?? "",
  region: "",
  city: "",
  marketId: "",
  storeLocation: "",
  storeLatitude: null,
  storeLongitude: null,
  storeName: "",
  storeDescription: "",
});

function validateForm(values: VendorApplicationInput) {
  const errors: FormErrors = {};

  if (!values.businessName.trim()) {
    errors.businessName = "Enter the registered or trading business name.";
  }
  if (!values.businessCategory.trim()) {
    errors.businessCategory = "Choose or enter a business category.";
  }
  if (values.businessDescription.trim().length < 20) {
    errors.businessDescription = "Describe the business in at least 20 characters.";
  }
  if (values.phoneNumber.replace(/\D/g, "").length < 10) {
    errors.phoneNumber = "Enter a valid phone number.";
  }
  if (!values.region.trim()) {
    errors.region = "Enter the operating region.";
  }
  if (!values.city.trim()) {
    errors.city = "Enter the operating city.";
  }
  if (!values.storeName.trim()) {
    errors.storeName = "Enter the store name customers will see.";
  }

  const storeLocationError = getStoreLocationValidationError(
    values.storeLocation,
    values.storeLatitude,
    values.storeLongitude,
  );
  if (storeLocationError) {
    errors.storeLocation = storeLocationError;
  }

  // Optional, so blank is fine -- but half a card number is not. The server
  // rejects anything that is not exactly ten digits with a 422, and losing a
  // filled-in form to that is a worse way to find out.
  if (values.ghanaCardNumber?.trim() && !isCompleteGhanaCard(values.ghanaCardNumber)) {
    errors.ghanaCardNumber =
      "Enter all ten digits from your card, or clear the field to skip it.";
  }

  return errors;
}

export default function VendorApplyScreen() {
  const insets = useSafeAreaInsets();
  const { contentMaxWidth } = useResponsive();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { showSuccessToast, showWarningToast, showErrorToast } = useToast();
  const { isHydrating, session, user } = useVendorSession();
  const { markets: availableMarkets } = useMarkets();
  const {
    error,
    isLoading,
    isSubmitting,
    refreshVendorState,
    submitVendorApplication,
    vendorApplication,
    vendorProfile,
    vendorStatus,
  } = useVendorStore();

  const [form, setForm] = useState<VendorApplicationInput>(initialForm(user?.phone_number));
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  // The categories a shopper can actually browse. This screen used to offer
  // eight labels from `constants/vendor.ts` that existed nowhere in the
  // catalogue, so an approved shop was filed under a heading no shopper could
  // reach. There are far more than eight, hence the filter.
  const [categories, setCategories] = useState<BusinessCategoryOption[]>([]);
  const [categoriesFailed, setCategoriesFailed] = useState(false);
  const [categoryQuery, setCategoryQuery] = useState("");

  useEffect(() => {
    if (isHydrating) {
      return;
    }

    if (!user) {
      router.replace("/(root)/(auth)/signin");
      return;
    }

    void refreshVendorState(session);
  }, [isHydrating, refreshVendorState, session, user]);

  useEffect(() => {
    if (isHydrating || !session?.accessToken) {
      return;
    }

    let cancelled = false;
    fetchBusinessCategories(session)
      .then((rows) => {
        if (cancelled) {
          return;
        }
        setCategories(rows);
        setCategoriesFailed(false);
        // A saved application stores the category's title, while this form holds
        // its slug. Without this, reopening a draft would show nothing selected
        // and quietly clear a choice already made.
        setForm((current) => {
          const saved = current.businessCategory.trim();
          if (!saved || rows.some((row) => row.slug === saved)) {
            return current;
          }
          const match = rows.find(
            (row) => row.title.toLowerCase() === saved.toLowerCase(),
          );
          return match ? { ...current, businessCategory: match.slug } : current;
        });
      })
      .catch(() => {
        // Surfaced in the form rather than as a toast: nothing is lost, the
        // applicant just cannot choose a category until it loads.
        if (!cancelled) {
          setCategoriesFailed(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isHydrating, session]);

  const visibleCategories = useMemo(() => {
    const term = categoryQuery.trim().toLowerCase();
    if (!term) {
      return categories;
    }
    return categories.filter(
      (category) =>
        category.title.toLowerCase().includes(term) ||
        category.subtitle.toLowerCase().includes(term),
    );
  }, [categories, categoryQuery]);

  const chosenCategoryTitle =
    categories.find((category) => category.slug === form.businessCategory)?.title ?? null;

  useEffect(() => {
    if (user?.phone_number) {
      setForm((current) => ({
        ...current,
        phoneNumber: current.phoneNumber || user.phone_number || "",
      }));
    }
  }, [user?.phone_number]);

  useEffect(() => {
    if (!vendorApplication || vendorStatus !== "rejected") {
      return;
    }

    setForm({
      businessName: vendorApplication.businessName,
      businessCategory: vendorApplication.businessCategory,
      businessDescription: vendorApplication.businessDescription,
      phoneNumber: vendorApplication.phoneNumber,
      region: vendorApplication.region,
      city: vendorApplication.city,
      marketId: vendorApplication.marketId ?? "",
      storeLocation: vendorApplication.storeLocation ?? "",
      storeLatitude: vendorApplication.storeLatitude ?? null,
      storeLongitude: vendorApplication.storeLongitude ?? null,
      storeName: vendorApplication.storeName,
      storeDescription: vendorApplication.storeDescription ?? "",
      ghanaCardNumber: vendorApplication.ghanaCardNumber ?? "",
      businessRegistrationNumber:
        vendorApplication.businessRegistrationNumber ?? "",
      logoImage: vendorApplication.logoImage ?? "",
      bannerImage: vendorApplication.bannerImage ?? "",
      shopImage: vendorApplication.shopImage ?? "",
    });
  }, [vendorApplication, vendorStatus]);

  const titleCopy = useMemo(() => {
    if (vendorStatus === "approved") {
      return {
        headline: "Vendor access is already active",
        body: "Your ODOS account already has vendor access. You can go straight to your dashboard and manage your store.",
      };
    }

    if (vendorStatus === "pending" || vendorStatus === "under_review") {
      return {
        headline: "Application already submitted",
        body: "Your application is in the queue. You can check status updates any time without filling the form again.",
      };
    }

    if (vendorStatus === "suspended") {
      return {
        headline: "Vendor access is suspended",
        body: "This account was previously approved, but vendor access is currently paused. Review the status details before reapplying or contacting support.",
      };
    }

    if (vendorStatus === "rejected") {
      return {
        headline: "You can apply again",
        body: "Update your business details and resubmit when you're ready. Rejected applications stay visible on the status screen for reference.",
      };
    }

    return {
      headline: "Sell on ODOS",
      body: "Submit your business and store details once. Customers keep the same account, and approved vendors unlock store management in the same app.",
    };
  }, [vendorStatus]);

  const handleChange = <K extends keyof VendorApplicationInput>(
    key: K,
    value: VendorApplicationInput[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: undefined }));
  };

  const handleSubmit = async () => {
    const nextErrors = validateForm(form);
    setFieldErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      showWarningToast("Please complete the required vendor details.");
      return;
    }

    try {
      await submitVendorApplication(session, {
        ...form,
        marketId: form.marketId?.trim() || undefined,
        storeLocation: form.storeLocation?.trim() || undefined,
        storeLatitude: form.storeLatitude ?? undefined,
        storeLongitude: form.storeLongitude ?? undefined,
        storeDescription: form.storeDescription?.trim() || undefined,
      });
      showSuccessToast("Vendor application submitted.");
      router.replace("/vendor/application-status" as any);
    } catch (submitError) {
      showErrorToast(
        submitError instanceof Error
          ? submitError.message
          : "We couldn't submit your application right now.",
      );
    }
  };

  const handlePickImage = async (
    field: "logoImage" | "bannerImage" | "shopImage",
  ) => {
    const result = await pickCroppedImage();
    if (!result.granted) {
      showWarningToast("Allow photo access to upload store images.");
      return;
    }
    if (result.tooLarge) {
      showWarningToast("That photo is too large. Please choose one under 18MB.");
      return;
    }
    if (result.canceled || !result.uri) {
      return;
    }
    handleChange(field, result.uri);
  };

  // A reapply keeps whatever was stored last time. Without this the row looks
  // empty and invites someone to re-photograph a document we already hold.
  const alreadyOnFile = Boolean(vendorApplication?.hasBusinessCertificate);

  const handlePickCertificate = async () => {
    // Uncropped, unlike the store images above: cropping a document is how you
    // cut the registration number off it.
    const result = await pickChatImage();
    if (!result.granted) {
      showWarningToast("Allow photo access to add your certificate.");
      return;
    }
    if (result.tooLarge) {
      showWarningToast("That photo is too large. Please choose one under 10MB.");
      return;
    }
    if (result.canceled || !result.asset?.uri) {
      return;
    }
    handleChange("businessCertificate", result.asset.uri);
  };

  const topCard = (
    <View style={styles.heroCard}>
      <View style={styles.heroRow}>
        <View style={styles.heroTextWrap}>
          <Text style={styles.heroTitle}>{titleCopy.headline}</Text>
          <Text style={styles.heroBody}>{titleCopy.body}</Text>
        </View>
        <StatusBadge status={vendorStatus} />
      </View>
      {(vendorApplication?.storeName || vendorProfile?.storeName) ? (
        <Text style={styles.heroMeta}>
          Store: {vendorApplication?.storeName || vendorProfile?.storeName}
        </Text>
      ) : null}
      {error ? <Text style={styles.inlineError}>{error}</Text> : null}
    </View>
  );

  if (isLoading && !vendorApplication && !vendorProfile && vendorStatus === "none") {
    return (
      <VendorScreenShell
        title="Become a Vendor"
        showSettings={false}
        loading
        loadingLabel="Loading vendor details..."
      />
    );
  }

  if (vendorStatus === "approved" || vendorStatus === "pending" || vendorStatus === "under_review" || vendorStatus === "suspended") {
    return (
      <VendorScreenShell title="Become a Vendor" showSettings={false}>
        <KeyboardAwareScrollView
          showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={[
            vendorStyles.content,
            { paddingBottom: insets.bottom + rV(28) },
          ]}
        >
          <View style={[vendorStyles.contentWrap, { maxWidth: contentMaxWidth }]}>
            {topCard}
            <AccountActionButton
              label={
                vendorStatus === "approved"
                  ? "Open Vendor Dashboard"
                  : "View Application Status"
              }
              variant="primary"
              onPress={() =>
                router.push(
                  vendorStatus === "approved"
                    ? ("/vendor/dashboard" as any)
                    : ("/vendor/application-status" as any),
                )
              }
            />
          </View>
        </KeyboardAwareScrollView>
      </VendorScreenShell>
    );
  }

  return (
    <VendorScreenShell title="Become a Vendor" showSettings={false}>
      <KeyboardAwareScreen
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + rV(36) },
        ]}
      >
          <View style={[styles.contentWrap, { maxWidth: contentMaxWidth }]}>
            {topCard}

            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Business information</Text>
              <TextInputField
                label="Business Name *"
                icon="business-outline"
                placeholder="e.g. Ama Fashion House"
                value={form.businessName}
                onChangeText={(text) => handleChange("businessName", text)}
                errorMessage={fieldErrors.businessName}
              />

              <Text style={styles.fieldLabel}>Business Category *</Text>
              {categoriesFailed ? (
                <Text style={styles.fieldError}>
                  We couldn&apos;t load the categories. Pull down to retry — your application is not
                  submitted until you press the button at the bottom.
                </Text>
              ) : categories.length === 0 ? (
                <Text style={styles.fieldHint}>Loading categories…</Text>
              ) : (
                <>
                  {categories.length > 8 ? (
                    <TextInput
                      value={categoryQuery}
                      onChangeText={setCategoryQuery}
                      placeholder="Search categories — hair, phones, baby…"
                      placeholderTextColor={colors.textSecondary}
                      style={styles.categorySearch}
                      autoCorrect={false}
                      returnKeyType="search"
                    />
                  ) : null}
                  <View style={styles.chipsRow}>
                    {visibleCategories.map((category) => {
                      const isSelected = form.businessCategory === category.slug;
                      return (
                        <TouchableOpacity
                          key={category.slug}
                          style={[styles.chip, isSelected && styles.chipSelected]}
                          onPress={() => handleChange("businessCategory", category.slug)}
                          activeOpacity={0.82}
                        >
                          <Text
                            style={[styles.chipLabel, isSelected && styles.chipLabelSelected]}
                          >
                            {category.title}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  {visibleCategories.length === 0 ? (
                    <Text style={styles.fieldHint}>
                      Nothing matches that. Clear the search to browse them all.
                    </Text>
                  ) : null}
                  {chosenCategoryTitle ? (
                    <Text style={styles.fieldHint}>
                      Shoppers will find your shop under {chosenCategoryTitle}.
                    </Text>
                  ) : null}
                </>
              )}
              {fieldErrors.businessCategory ? (
                <Text style={styles.fieldError}>{fieldErrors.businessCategory}</Text>
              ) : null}

              <TextInputField
                label="Business Description *"
                icon="document-text-outline"
                placeholder="Tell ODOS what you sell and how your store operates."
                value={form.businessDescription}
                onChangeText={(text) => handleChange("businessDescription", text)}
                errorMessage={fieldErrors.businessDescription}
                multiline
                numberOfLines={4}
              />

              <TextInputField
                label="Phone Number *"
                icon="call-outline"
                placeholder="Enter your business contact number"
                value={form.phoneNumber}
                onChangeText={(text) => handleChange("phoneNumber", text)}
                errorMessage={fieldErrors.phoneNumber}
                keyboardType="phone-pad"
              />

            </View>

            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Store setup</Text>
              <TextInputField
                label="Store Name *"
                icon="storefront-outline"
                placeholder="The name customers will see"
                value={form.storeName}
                onChangeText={(text) => handleChange("storeName", text)}
                errorMessage={fieldErrors.storeName}
              />

              <TextInputField
                label="Store Description"
                icon="albums-outline"
                placeholder="Optional storefront summary"
                value={form.storeDescription}
                onChangeText={(text) => handleChange("storeDescription", text)}
                multiline
                numberOfLines={3}
              />

              <TextInputField
                label="Region *"
                icon="map-outline"
                placeholder="e.g. Greater Accra"
                value={form.region}
                onChangeText={(text) => handleChange("region", text)}
                errorMessage={fieldErrors.region}
              />

              <TextInputField
                label="City *"
                icon="location-outline"
                placeholder="e.g. Accra"
                value={form.city}
                onChangeText={(text) => handleChange("city", text)}
                errorMessage={fieldErrors.city}
              />

              <StoreLocationPicker
                value={{
                  address: form.storeLocation ?? "",
                  latitude: form.storeLatitude ?? null,
                  longitude: form.storeLongitude ?? null,
                }}
                onChange={(value: StoreLocationValue) => {
                  setForm((current) => ({
                    ...current,
                    storeLocation: value.address,
                    storeLatitude: value.latitude,
                    storeLongitude: value.longitude,
                  }));
                  setFieldErrors((current) => ({
                    ...current,
                    storeLocation: undefined,
                  }));
                }}
                errorMessage={fieldErrors.storeLocation}
                city={form.city}
                region={form.region}
              />

              <Text style={styles.fieldLabel}>Preferred Market</Text>
              <View style={styles.chipsRow}>
                {availableMarkets.map((market) => {
                  const isSelected = form.marketId === market.id;
                  return (
                    <TouchableOpacity
                      key={market.id}
                      style={[styles.chip, isSelected && styles.chipSelected]}
                      onPress={() => handleChange("marketId", market.id)}
                      activeOpacity={0.82}
                    >
                      <Text
                        style={[
                          styles.chipLabel,
                          isSelected && styles.chipLabelSelected,
                        ]}
                      >
                        {market.title}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Optional, and said so plainly. The backend treats an absent Ghana
                Card as absent rather than invalid, and an application without one
                still goes through -- so demanding it here would block people the
                server would have accepted. What it buys them is named instead. */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Verification</Text>
              <Text style={styles.helperText}>
                Optional, but it speeds up your review. We only use these to confirm who you are.
              </Text>

              <TextInputField
                label="Ghana Card Number"
                icon="card-outline"
                prefix="GHA-"
                placeholder="123456789-0"
                keyboardType="number-pad"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={GHANA_CARD_DIGITS + 1}
                value={visibleGhanaCardDigits(form.ghanaCardNumber ?? "")}
                onChangeText={(text) =>
                  handleChange("ghanaCardNumber", formatGhanaCard(text))
                }
                errorMessage={
                  fieldErrors.ghanaCardNumber ?? ghanaCardError(form.ghanaCardNumber ?? "")
                }
                helperText="The ten digits printed on your card."
              />

              <TextInputField
                label="Business Registration Number"
                icon="document-text-outline"
                placeholder="e.g. CS123456789"
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={120}
                value={form.businessRegistrationNumber ?? ""}
                onChangeText={(text) =>
                  handleChange("businessRegistrationNumber", text)
                }
                errorMessage={fieldErrors.businessRegistrationNumber}
                helperText="If you are registered. You can upload the certificate itself once your shop is open."
              />

              {/* A photo rather than a file: this app has an image picker and no
                  document picker, and photographing the paper copy is how the
                  certificate usually arrives. The web takes a PDF too. */}
              <Text style={styles.fieldLabel}>Business Certificate</Text>
              <TouchableOpacity
                style={styles.certificateRow}
                onPress={handlePickCertificate}
                activeOpacity={0.82}
                accessibilityRole="button"
                accessibilityLabel={
                  form.businessCertificate
                    ? "Replace the business certificate photo"
                    : "Add a photo of your business certificate"
                }
              >
                <Ionicons
                  name={form.businessCertificate || alreadyOnFile ? "checkmark-circle" : "camera-outline"}
                  size={20}
                  color={form.businessCertificate || alreadyOnFile ? colors.successText : colors.iconMuted}
                />
                <Text style={styles.certificateLabel} numberOfLines={1}>
                  {form.businessCertificate
                      ? "Photo added — tap to replace"
                      : alreadyOnFile
                        ? "Already on file — tap to replace"
                        : "Add a photo of your certificate"}
                </Text>
                {form.businessCertificate ? (
                  <TouchableOpacity
                    onPress={() => handleChange("businessCertificate", "")}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Remove the certificate photo"
                  >
                    <Ionicons name="close-circle" size={18} color={colors.iconMuted} />
                  </TouchableOpacity>
                ) : null}
              </TouchableOpacity>
              <Text style={styles.fieldHint}>
                Optional, and only ODOS sees it. Supplying it is what lets us verify your shop.
              </Text>
            </View>

            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Store visuals</Text>
              <Text style={styles.helperText}>
                Upload a clean store logo and banner so your storefront feels trustworthy from day one.
              </Text>

              <View style={styles.uploadGrid}>
                {[
                  {
                    key: "logoImage" as const,
                    label: "Store Logo",
                    actionLabel: "Upload Logo",
                    value: form.logoImage,
                  },
                  {
                    key: "bannerImage" as const,
                    label: "Store Banner",
                    actionLabel: "Upload Banner",
                    value: form.bannerImage,
                  },
                  {
                    key: "shopImage" as const,
                    label: "Shop Photo",
                    actionLabel: "Upload Shop Photo",
                    value: form.shopImage,
                  },
                ].map((upload) => (
                  <View key={upload.key} style={styles.uploadCard}>
                    <Text style={styles.uploadTitle}>{upload.label}</Text>
                    <View style={styles.uploadPreview}>
                      <CommerceImage
                        source={resolveImageSource(upload.value, "bag")}
                        style={styles.uploadPreviewImage}
                        contentFit="cover"
                        trackingId={`vendor-apply-${upload.key}`}
                        recyclingKey={upload.value || upload.key}
                        placeholderColor={colors.imagePlaceholder}
                      />
                    </View>
                    <TouchableOpacity
                      style={styles.uploadButton}
                      onPress={() => handlePickImage(upload.key)}
                      activeOpacity={0.82}
                    >
                      <Text style={styles.uploadButtonLabel}>{upload.actionLabel}</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </View>

            <TouchableOpacity
              style={[styles.primaryButton, isSubmitting && styles.buttonDisabled]}
              onPress={handleSubmit}
              disabled={isSubmitting}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryButtonLabel}>
                {isSubmitting ? "Submitting..." : "Submit Vendor Application"}
              </Text>
            </TouchableOpacity>
          </View>
      </KeyboardAwareScreen>
    </VendorScreenShell>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    flex: {
      flex: 1,
    },
    screen: {
      flex: 1,
      backgroundColor: colors.screen,
    },
    scrollContent: {
      paddingHorizontal: rS(16),
      paddingTop: rV(18),
    },
    contentWrap: {
      width: "100%",
      alignSelf: "center",
    },
    heroCard: {
      backgroundColor: colors.card,
      borderRadius: rMS(24),
      paddingHorizontal: rS(18),
      paddingVertical: rV(18),
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.cardBorder,
      marginBottom: rV(16),
    },
    heroRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: rS(12),
    },
    heroTextWrap: {
      flex: 1,
    },
    heroTitle: {
      color: colors.text,
      fontFamily: Fonts.titleBold,
      fontSize: rMS(18),
    },
    heroBody: {
      marginTop: rV(8),
      color: colors.textSecondary,
      fontFamily: Fonts.text,
      fontSize: rMS(13),
      lineHeight: rMS(20),
    },
    heroMeta: {
      marginTop: rV(12),
      color: colors.text,
      fontFamily: Fonts.textBold,
      fontSize: rMS(12.5),
    },
    inlineError: {
      marginTop: rV(10),
      color: colors.dangerText,
      fontFamily: Fonts.text,
      fontSize: rMS(12),
    },
    sectionCard: {
      backgroundColor: colors.card,
      borderRadius: rMS(24),
      paddingHorizontal: rS(18),
      paddingTop: rV(18),
      paddingBottom: rV(6),
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.cardBorder,
      marginBottom: rV(16),
    },
    sectionTitle: {
      marginBottom: rV(14),
      color: colors.text,
      fontFamily: Fonts.title,
      fontSize: rMS(15),
    },
    helperText: {
      marginBottom: rV(14),
      color: colors.textSecondary,
      fontFamily: Fonts.text,
      fontSize: rMS(12.5),
      lineHeight: rMS(19),
    },
    fieldLabel: {
      marginBottom: rV(10),
      color: colors.primary,
      fontFamily: Fonts.textBold,
      fontSize: rMS(13),
      paddingLeft: rS(8),
    },
    chipsRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: rS(8),
      marginBottom: rV(12),
    },
    chip: {
      borderRadius: rMS(999),
      paddingHorizontal: rS(14),
      paddingVertical: rV(10),
      backgroundColor: colors.pill,
    },
    chipSelected: {
      backgroundColor: colors.primary,
    },
    chipLabel: {
      color: colors.pillText,
      fontFamily: Fonts.textBold,
      fontSize: rMS(12),
    },
    chipLabelSelected: {
      color: colors.onPrimary,
    },
    fieldHint: {
      marginTop: rV(6),
      marginBottom: rV(12),
      paddingLeft: rS(8),
      color: colors.textSecondary,
      fontFamily: Fonts.text,
      fontSize: rMS(12),
    },
    certificateRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: rS(10),
      marginBottom: rV(4),
      borderRadius: rMS(12),
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: colors.inputBorder,
      paddingHorizontal: rS(14),
      paddingVertical: rV(12),
      backgroundColor: colors.inputBg,
    },
    certificateLabel: {
      flex: 1,
      color: colors.text,
      fontFamily: Fonts.text,
      fontSize: rMS(14),
    },
    categorySearch: {
      marginBottom: rV(10),
      borderRadius: rMS(12),
      paddingHorizontal: rS(14),
      paddingVertical: rV(10),
      backgroundColor: colors.pill,
      color: colors.text,
      fontFamily: Fonts.text,
      fontSize: rMS(14),
    },
    fieldError: {
      marginTop: -rV(4),
      marginBottom: rV(12),
      paddingLeft: rS(8),
      color: colors.dangerText,
      fontFamily: Fonts.text,
      fontSize: rMS(12),
    },
    uploadGrid: {
      gap: rV(12),
      marginBottom: rV(14),
    },
    uploadCard: {
      borderRadius: rMS(18),
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      padding: rS(12),
      backgroundColor: colors.surfaceSubtle,
    },
    uploadTitle: {
      color: colors.text,
      fontFamily: Fonts.textBold,
      fontSize: rMS(13),
      marginBottom: rV(10),
    },
    uploadPreview: {
      height: rV(132),
      borderRadius: rMS(16),
      overflow: "hidden",
      backgroundColor: colors.imagePlaceholder,
      marginBottom: rV(10),
    },
    uploadPreviewImage: {
      width: "100%",
      height: "100%",
    },
    uploadButton: {
      borderRadius: rMS(999),
      backgroundColor: colors.segmentBg,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: rV(12),
    },
    uploadButtonLabel: {
      color: colors.primary,
      fontFamily: Fonts.textBold,
      fontSize: rMS(12.5),
    },
    primaryButton: {
      backgroundColor: colors.primary,
      borderRadius: rMS(999),
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: rV(16),
      marginBottom: rV(8),
    },
    buttonDisabled: {
      opacity: 0.7,
    },
    primaryButtonLabel: {
      color: colors.onPrimary,
      fontFamily: Fonts.textBold,
      fontSize: rMS(14),
    },
  });
}
