import { BottomBar, Button, haptic, Notice, ScreenHeader, Txt, useReducedMotion } from "@/components/ui";
import { BusinessStep, KindStep, LookStep, PlaceStep, StoreStep, VerifyStep } from "@/components/vendor/application/ApplicationSteps";
import type { StepProps } from "@/components/vendor/application/parts";
import { WorkStep } from "@/components/vendor/application/WorkStep";
import { SaveButton, SellerScroll } from "@/components/vendor/SellerScreen";
import { StepBar } from "@/components/vendor/SellerSection";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useStepBack } from "@/hooks/useStepBack";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { useVendorSession } from "@/hooks/useVendorSession";
import { ApiError } from "@/services/apiClient";
import { getBusinessCategories } from "@/services/sellerApplicationService";
import { fetchServiceCategories } from "@/services/serviceMarketplaceService";
import { useVendorStore } from "@/stores/vendorStore";
import { useResponsive } from "@/styles/responsive";
import type { VendorApplication } from "@/types/vendor";
import { applicationForm, draftFrom, forgetApplication, keepApplication, keptApplication, missingFrom, newDraft, sells, stepsFor, type ApplicationDraft, type Missing, type StepId } from "@/utils/sellerApplication";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInRight, FadeInLeft } from "react-native-reanimated";

/** For the middle of a sentence. "Ghana Card" keeps its capitals. */
const named = ({ field, label }: Missing) => (field === "ghanaCard" ? label : label.charAt(0).toLowerCase() + label.slice(1));

/** The application a page at a time, so no page asks for more than a phone screen holds. */
export function ApplicationForm({ previous }: { previous: VendorApplication | null }) {
  const { colors } = useTheme();
  const calm = useReducedMotion();
  const { horizontalPadding } = useResponsive();
  const { refreshCurrentUser } = useAuth();
  const { session, user } = useVendorSession();
  const { showSuccessToast, showErrorToast, showInfoToast } = useToast();
  const submit = useVendorStore((state) => state.submitVendorApplication);
  const refreshVendorState = useVendorStore((state) => state.refreshVendorState);
  const categories = useSellerQuery("application-categories", getBusinessCategories);
  const trades = useSellerQuery("service-categories", fetchServiceCategories);

  const [start] = useState(() => (previous ? draftFrom(previous) : newDraft(user?.phone_number)));
  const [kept] = useState(() => (user?.id ? keptApplication(user.id) : null));
  const [draft, setDraft] = useState<ApplicationDraft>(() => (kept ? { ...start, ...kept.answers } : start));
  const [stepId, setStepId] = useState<StepId>(kept?.step ?? "kind");
  const [back, setBack] = useState(false);
  const [tried, setTried] = useState<Set<StepId>>(new Set());
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  // An application on file keeps the category's name; the list goes by its slug.
  const known = categories.data?.find((entry) => entry.title.toLowerCase() === draft.category.toLowerCase());
  const shown = known && known.slug !== draft.category ? { ...draft, category: known.slug } : draft;

  const steps = stepsFor(shown);
  const at = Math.max(0, steps.findIndex((step) => step.id === stepId));
  const step = steps[at];
  const last = at === steps.length - 1;
  const missing = missingFrom(shown);
  const userId = user?.id;
  // Written a moment after the typing stops, so it can be picked up again another day.
  useEffect(() => {
    if (!userId || sent || (draft === start && stepId === "kind")) return;
    const wait = setTimeout(() => keepApplication(userId, stepId, draft), 300);
    return () => clearTimeout(wait);
  }, [draft, sent, start, stepId, userId]);
  // Only what isn't kept on the phone can be lost by leaving.
  const unkept = Boolean(draft.certificate || draft.logo?.file || draft.banner?.file || draft.shopPhoto?.file || draft.portfolio.some((photo) => photo.file) || draft.ghanaCard !== start.ghanaCard || draft.address !== start.address);
  useUnsavedGuard(unkept && !sent, "Your answers are kept on this phone, but you’ll need to add your phone number, address, photos, certificate and Ghana Card number again.");

  useEffect(() => {
    if (!sent) return;
    if (userId) forgetApplication(userId);
    router.replace("/vendor/application-status" as never);
  }, [sent, userId]);

  const go = (id: StepId, backwards: boolean) => {
    setBack(backwards);
    setStepId(id);
  };
  const goBack = () => {
    if (at > 0) go(steps[at - 1].id, true);
    else if (router.canGoBack()) router.back();
    else router.replace("/(root)/(tabs)/profile" as never);
  };
  useStepBack(at > 0, goBack);

  const next = () => {
    const here = missing.filter((entry) => entry.step === step.id);
    if (here.length) {
      haptic.warning();
      setTried((now) => new Set(now).add(step.id));
      // Named when it is only one, which may be scrolled out of sight.
      showErrorToast(here.length === 1 ? `Still needed: ${named(here[0])}.` : `${here.length} things on this page still need an answer.`);
      return;
    }
    go(steps[at + 1].id, false);
  };
  const send = async () => {
    setSending(true);
    try {
      await submit(session, await applicationForm(shown));
      await refreshCurrentUser().catch(() => null);
      showSuccessToast("Application sent. We’ll email you once it’s reviewed.");
      setSent(true);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        showInfoToast("You’ve already applied. Here’s where your application stands.");
        await refreshVendorState(session, { force: true });
        setSent(true);
        return;
      }
      showErrorToast(error instanceof Error ? error.message : "We couldn’t send your application. Try again.");
    } finally {
      setSending(false);
    }
  };

  const props: StepProps = {
    draft: shown,
    change: (patch) => setDraft((now) => ({ ...now, ...patch })),
    problem: (field) => {
      const entry = missing.find((item) => item.field === field);
      return entry && tried.has(entry.step) ? `Needed: ${named(entry)}.` : undefined;
    },
  };

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <ScreenHeader title={previous ? "Apply again" : "Sell on ODOS"} onBack={goBack} />
      <View style={{ paddingHorizontal: horizontalPadding, paddingVertical: 6 }}>
        <StepBar done={at + 1} of={steps.length} label={`Step ${at + 1} of ${steps.length}`} />
      </View>
      <View style={styles.fill}>
        <SellerScroll key={step.id} gap={20}>
          <Animated.View entering={calm ? undefined : (back ? FadeInLeft : FadeInRight).duration(220)} style={styles.step}>
            <Txt variant="heading">{step.title}</Txt>
            {kept && step.id === kept.step && !unkept ? <Notice message="Welcome back. We kept your answers, but not your phone number, address, Ghana Card number or photos, so check those again." /> : null}
            {previous?.rejectionReason ? <Notice tone="warning" title="ODOS asked for changes" message={previous.rejectionReason} /> : null}
            {step.id === "kind" ? <KindStep {...props} servicesOpen={trades.data?.length !== 0} /> : null}
            {step.id === "business" ? <BusinessStep {...props} categories={categories} /> : null}
            {step.id === "store" ? <StoreStep {...props} /> : null}
            {step.id === "work" ? <WorkStep {...props} trades={trades} /> : null}
            {step.id === "place" ? <PlaceStep {...props} /> : null}
            {step.id === "verify" ? <VerifyStep {...props} again={Boolean(previous)} /> : null}
            {step.id === "look" ? (
              <LookStep
                {...props}
                missing={missing}
                onFix={(id) => {
                  setTried((now) => new Set(now).add(id));
                  go(id, true);
                }}
              />
            ) : null}
          </Animated.View>
        </SellerScroll>
      </View>
      <BottomBar>
        {last ? (
          <SaveButton label={sells(shown) ? "Send application" : "Send provider application"} saving={sending} disabled={missing.length > 0} onPress={() => void send()} />
        ) : (
          <Button label="Continue" size="lg" onPress={next} style={styles.fill} />
        )}
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  step: { gap: 16, paddingTop: 10 },
});
