import { BottomBar, Button, ScreenHeader, Txt, useReducedMotion } from "@/components/ui";
import { BusinessStep, KindStep, LookStep, PlaceStep, StoreStep, VerifyStep } from "@/components/vendor/application/ApplicationSteps";
import type { StepProps } from "@/components/vendor/application/parts";
import { WorkStep } from "@/components/vendor/application/WorkStep";
import { SaveButton, SellerScroll } from "@/components/vendor/SellerScreen";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { useVendorSession } from "@/hooks/useVendorSession";
import { ApiError } from "@/services/apiClient";
import { getBusinessCategories } from "@/services/sellerApplicationService";
import { fetchServiceCategories } from "@/services/serviceMarketplaceService";
import { useVendorStore } from "@/stores/vendorStore";
import type { VendorApplication } from "@/types/vendor";
import { applicationForm, draftFrom, missingFrom, newDraft, sells, stepsFor, type ApplicationDraft, type StepId } from "@/utils/sellerApplication";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import Animated, { FadeInRight, FadeInLeft, useAnimatedStyle, withTiming } from "react-native-reanimated";

/** The application a page at a time, so no page asks for more than a phone screen holds. */
export function ApplicationForm({ previous }: { previous: VendorApplication | null }) {
  const { colors } = useTheme();
  const calm = useReducedMotion();
  const { refreshCurrentUser } = useAuth();
  const { session, user } = useVendorSession();
  const { showSuccessToast, showErrorToast, showInfoToast } = useToast();
  const submit = useVendorStore((state) => state.submitVendorApplication);
  const refreshVendorState = useVendorStore((state) => state.refreshVendorState);
  const categories = useSellerQuery("application-categories", getBusinessCategories);
  const trades = useSellerQuery("service-categories", fetchServiceCategories);

  const [start] = useState(() => (previous ? draftFrom(previous) : newDraft(user?.phone_number)));
  const [draft, setDraft] = useState<ApplicationDraft>(start);
  const [stepId, setStepId] = useState<StepId>("kind");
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
  useUnsavedGuard(draft !== start && !sent, "Your application hasn’t been sent, and your answers will be lost.");

  useEffect(() => {
    if (sent) router.replace("/vendor/application-status" as never);
  }, [sent]);

  const go = (id: StepId, backwards: boolean) => {
    setBack(backwards);
    setStepId(id);
  };
  const goBack = () => {
    if (at > 0) go(steps[at - 1].id, true);
    else if (router.canGoBack()) router.back();
    else router.replace("/(root)/(tabs)/profile" as never);
  };
  const latestBack = useRef(goBack);
  useEffect(() => {
    latestBack.current = goBack;
  });
  useEffect(() => {
    if (at === 0) return;
    const press = BackHandler.addEventListener("hardwareBackPress", () => {
      latestBack.current();
      return true;
    });
    return () => press.remove();
  }, [at]);

  const next = () => {
    if (missing.some((entry) => entry.step === step.id)) {
      setTried((now) => new Set(now).add(step.id));
      const count = missing.filter((entry) => entry.step === step.id).length;
      showErrorToast(count === 1 ? "One thing on this page still needs an answer." : `${count} things on this page still need an answer.`);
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
      return entry && tried.has(entry.step) ? `Needed: ${entry.label.charAt(0).toLowerCase()}${entry.label.slice(1)}.` : undefined;
    },
  };

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <ScreenHeader title={previous ? "Apply again" : "Sell on ODOS"} onBack={goBack} />
      <Progress part={(at + 1) / steps.length} label={`Step ${at + 1} of ${steps.length}`} />
      <View style={styles.fill}>
        <SellerScroll key={step.id} gap={20}>
          <Animated.View entering={calm ? undefined : (back ? FadeInLeft : FadeInRight).duration(220)} style={styles.step}>
            <View style={styles.title}>
              <Txt variant="small" color="muted">{`Step ${at + 1} of ${steps.length}`}</Txt>
              <Txt variant="title" accessibilityRole="header">
                {step.title}
              </Txt>
            </View>
            {step.id === "kind" ? <KindStep {...props} servicesOpen={trades.data?.length !== 0} /> : null}
            {step.id === "business" ? <BusinessStep {...props} categories={categories} /> : null}
            {step.id === "store" ? <StoreStep {...props} /> : null}
            {step.id === "work" ? <WorkStep {...props} trades={trades} /> : null}
            {step.id === "place" ? <PlaceStep {...props} /> : null}
            {step.id === "verify" ? <VerifyStep {...props} /> : null}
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

function Progress({ part, label }: { part: number; label: string }) {
  const { colors } = useTheme();
  const calm = useReducedMotion();
  const fill = useAnimatedStyle(() => ({ width: withTiming(`${part * 100}%`, { duration: calm ? 0 : 260 }) }), [calm, part]);
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} style={[styles.track, { backgroundColor: colors.line }]}>
      <Animated.View style={[styles.bar, { backgroundColor: colors.accent }, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  step: { gap: 20, paddingTop: 8 },
  title: { gap: 4 },
  track: { height: 3 },
  bar: { height: 3 },
});
