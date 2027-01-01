import { servicePriceParts } from "@/components/cards/ServiceCard";
import { useBottomChrome } from "@/components/product/useBottomChrome";
import { AtAGlance } from "@/components/services/AtAGlance";
import { MeetProvider } from "@/components/services/MeetProvider";
import { PackagePlans } from "@/components/services/PackagePlans";
import { ProviderAway } from "@/components/services/ProviderAway";
import { openProvider, ProofNumbers, ProviderCard, ServiceHeader, ServiceHero, useHeroHeight } from "@/components/services/ServiceHero";
import { ServiceRail } from "@/components/services/ServiceRail";
import { ReportLink } from "@/components/safety";
import { ServiceReviews } from "@/components/services/ServiceReviews";
import { Steps, type StepWords } from "@/components/services/Steps";
import { WorkGallery } from "@/components/services/WorkGallery";
import { Badge, BottomBar, Button, EmptyState, ErrorState, formatMoney, RowGroup, ScreenHeader, SectionHeader, Skeleton, Txt } from "@/components/ui";
import { useAnimatedValue } from "@/components/ui/motion";
import { useTheme } from "@/context/ThemeContext";
import { useProviderAway } from "@/hooks/useProviderAway";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useService, useServiceList } from "@/hooks/useServices";
import { useResponsive } from "@/styles/responsive";
import type { ServiceDetail } from "@/types/service";
import { CachedFetchError } from "@/utils/fetchCache";
import { isQuoted } from "@/utils/serviceBookings";
import { formatDuration } from "@/utils/serviceDuration";
import { shareService } from "@/utils/shareService";
import { buildGalleryItems } from "@/utils/workGallery";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import { Animated, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function ServiceScreen() {
  const { serviceId = "" } = useLocalSearchParams<{ serviceId: string }>();
  const { colors } = useTheme();
  const { service, problem, refresh } = useService(serviceId);
  const height = useHeroHeight();
  if (service) return <ServicePage key={service.id} service={service} />;

  const gone = problem instanceof CachedFetchError && problem.status === 404;
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {gone ? (
        <>
          <ScreenHeader />
          <EmptyState
            icon="wrench"
            title="This service isn’t listed any more"
            message="The provider has taken it down or is changing it. Others may do the same work."
            action={{ label: "All services", onPress: () => router.replace("/(root)/screens/services") }}
          />
        </>
      ) : problem ? (
        <>
          <ScreenHeader />
          <ErrorState error={problem} title="We couldn’t load this service" onRetry={() => void refresh()} />
        </>
      ) : (
        <View accessibilityLabel="Loading service">
          <Skeleton height={height} />
          <View style={styles.loading}>
            <Skeleton width="45%" height={28} />
            <Skeleton width="85%" height={20} />
            <Skeleton height={70} />
          </View>
        </View>
      )}
    </View>
  );
}

/** What happens for this listing, with where the money sits at each point. */
function stepsFor(service: ServiceDetail, provider: string): StepWords[] {
  const held = service.paymentTiming === "upfront";
  const pay: StepWords = { title: "Pay securely", body: "ODOS holds the money, not the provider." };
  const free: StepWords = { title: "It’s booked", body: "Nothing is charged upfront." };
  const done: StepWords = { title: "Confirm it’s done", body: held ? "Only then is the provider paid." : "Then leave a review." };
  if (isQuoted(service)) {
    return [
      { title: "Describe the job", body: "Photos, the place and when. It’s free to ask." },
      { title: `${provider} sends a quote`, body: "A fixed price for exactly what you asked for." },
      held ? { ...pay, title: "Accept and pay" } : { ...free, title: "Accept the quote" },
      done,
    ];
  }
  const what = service.packages.some((pack) => pack.isActive) ? "a package and" : "a";
  if (service.bookingType === "instant") {
    return [
      { title: `Pick ${what} time`, body: "Free times only, so it’s booked straight away." },
      held ? pay : free,
      { title: "The work gets done", body: "Message them any time in between." },
      done,
    ];
  }
  return [
    { title: "Send a request", body: `Pick ${what} day that suits you.` },
    { title: `${provider} confirms`, body: "You hear back here and by notification." },
    held ? pay : free,
    done,
  ];
}

function ServicePage({ service }: { service: ServiceDetail }) {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { height: screen } = useWindowDimensions();
  const { requireAuth } = useRequireAuth();
  const { top } = useSafeAreaInsets();
  const hero = useHeroHeight();
  const scrollY = useAnimatedValue(0);
  const [packageId, setPackageId] = useState<string | null>(null);
  const [barHeight, setBarHeight] = useState(0);
  const [gallerySeen, setGallerySeen] = useState(false);
  const [galleryAt, setGalleryAt] = useState(Infinity);
  useBottomChrome(barHeight);

  const { provider } = service;
  const providerName = provider?.name ?? service.providerName ?? "The provider";
  const onBreak = useProviderAway(service.storeId);
  const { services: theirs } = useServiceList(provider?.storeId, Boolean(provider));
  const others = theirs.filter((item) => item.id !== service.id).slice(0, 8);
  const gallery = useMemo(
    () => buildGalleryItems(service.projects, [...service.portfolio, ...service.images.map((url) => ({ url, caption: null }))], service.title),
    [service],
  );

  const quoted = isQuoted(service);
  const chosen = service.packages.find((pack) => pack.id === packageId) ?? null;
  const price = servicePriceParts(service);
  const extras = service.addons.filter((addon) => addon.isActive);
  const besidePrice = quoted ? "It’s free to ask" : service.paymentTiming === "upfront" ? "Held by ODOS until it’s done" : "Nothing to pay upfront";

  const goTo = (page: "book" | "quote") =>
    router.push({ pathname: `/(root)/screens/services/${page}`, params: { serviceId: service.id, ...(packageId ? { packageId } : {}) } } as never);
  const message = () => {
    if (!provider || !requireAuth({ title: "Log in to message them", message: "Your conversations stay in your ODOS account." })) return;
    router.push({
      pathname: "/(root)/screens/productDetails/chat/[vendorId]",
      params: { vendorId: provider.storeId, vendorName: provider.name, serviceId: service.id },
    });
  };

  const wide = { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: horizontalPadding } as const;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ServiceHeader
        title={service.title}
        scrollY={scrollY}
        solidAt={hero - top - 76}
        onShare={() => void shareService({ id: service.id, title: service.title, provider: providerName }).catch(() => undefined)}
      />
      <Animated.ScrollView
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
          useNativeDriver: true,
          listener: (event: { nativeEvent: { contentOffset: { y: number } } }) => {
            if (!gallerySeen && event.nativeEvent.contentOffset.y + screen * 0.55 > galleryAt) setGallerySeen(true);
          },
        })}
        contentContainerStyle={styles.content}
      >
        <ServiceHero service={service} />

        <View style={[wide, styles.main]}>
          <View style={styles.intro}>
            <Txt variant="title" accessibilityRole="none" tabular>
              {price.before ? <Txt variant="small" color="muted">{`${price.before} `}</Txt> : null}
              {price.amount}
              {price.after ? <Txt variant="small" color="muted">{` ${price.after}`}</Txt> : null}
            </Txt>
            <Txt variant="subheading" weight="medium" accessibilityRole="header">
              {service.title}
            </Txt>
            <ProofNumbers provider={provider} rating={service.rating} reviews={service.reviewCount} />
            <View style={styles.badges}>
              {service.bookingType === "instant" && !quoted ? <Badge label="Book instantly" tone="accent" icon="zap" /> : <Badge label={quoted ? "Price for your job" : "By request"} />}
              {service.durationMinutes ? <Badge label={formatDuration(service.durationMinutes)} icon="clock" /> : null}
            </View>
          </View>

          <ProviderCard service={service} />
          {onBreak.away ? <ProviderAway name={providerName} message={onBreak.message} /> : null}

          {service.summary || service.description ? (
            <View style={styles.block}>
              {service.summary ? <Txt>{service.summary}</Txt> : null}
              {service.description && service.description !== service.summary ? <Txt color="muted" selectable>{service.description}</Txt> : null}
            </View>
          ) : null}

          <PackagePlans packages={service.packages} chosen={packageId} onChoose={setPackageId} />
        </View>

        {gallery.length ? (
          <View style={styles.gallery} onLayout={(event) => setGalleryAt(event.nativeEvent.layout.y)}>
            <WorkGallery items={gallery} providerName={providerName} inset={horizontalPadding} seen={gallerySeen} />
          </View>
        ) : null}

        <View style={[wide, styles.main, styles.last]}>
          <View>
            <SectionHeader title="Good to know" />
            <AtAGlance service={service} />
          </View>

          <View>
            <SectionHeader title="How it works" description={service.paymentTiming === "upfront" ? "Paid only when the job is done" : "Nothing to pay upfront"} />
            <Steps steps={stepsFor(service, providerName)} />
          </View>

          {extras.length ? (
            <View>
              <SectionHeader title="Extras you can add" />
              <RowGroup>
                {extras.map((addon, index) => (
                  <View key={addon.id} style={[styles.extra, index ? { borderTopWidth: 1, borderTopColor: colors.line } : null]}>
                    <View style={styles.fill}>
                      <Txt variant="label">{addon.name}</Txt>
                      {addon.description ? (
                        <Txt variant="small" color="muted">
                          {addon.description}
                        </Txt>
                      ) : null}
                    </View>
                    <Txt variant="label" weight="bold" tabular>
                      {formatMoney(addon.price)}
                    </Txt>
                  </View>
                ))}
              </RowGroup>
            </View>
          ) : null}

          {service.requirementsNote ? (
            <View>
              <SectionHeader title="What they need from you" style={styles.tight} />
              <Txt color="muted">{service.requirementsNote}</Txt>
            </View>
          ) : null}
          {service.cancellationPolicy ? (
            <View>
              <SectionHeader title="If you cancel" style={styles.tight} />
              <Txt color="muted">{service.cancellationPolicy}</Txt>
            </View>
          ) : null}

          <MeetProvider service={service} />
          <ServiceReviews serviceId={service.id} rating={service.rating} count={service.reviewCount} />
          <View style={styles.block}>
            <SectionHeader title="Have a question?" style={styles.flush} />
            <Button full label="Send a message" icon="message-circle" variant="outline" disabled={!provider} onPress={message} />
            {quoted ? null : <Button full label="Ask for a price for your job" variant="ghost" onPress={() => goTo("quote")} />}
          </View>
          <ReportLink target="service" targetId={service.id} />
        </View>

        {others.length && provider ? (
          <ServiceRail title="More from them" services={others} inset={horizontalPadding} onSeeAll={() => openProvider(provider.storeId)} />
        ) : null}
      </Animated.ScrollView>

      <View onLayout={(event) => setBarHeight(event.nativeEvent.layout.height)}>
        <BottomBar>
          <View style={styles.fill}>
            <Txt variant="small" color="muted" numberOfLines={1}>
              {chosen ? chosen.name : (price.before ?? besidePrice)}
            </Txt>
            <Txt variant="heading" accessibilityRole="none" tabular numberOfLines={2}>
              {chosen ? formatMoney(chosen.price) : price.amount}
              {!chosen && price.after ? <Txt variant="small" color="muted">{` ${price.after}`}</Txt> : null}
            </Txt>
          </View>
          {onBreak.away && !quoted ? (
            <Button variant="outline" label="Unavailable" disabled />
          ) : (
            <Button variant="accent" label={quoted ? "Ask for a price" : "Book"} onPress={() => goTo(quoted ? "quote" : "book")} style={styles.go} />
          )}
        </BottomBar>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  fill: { flex: 1, minWidth: 0 },
  loading: { padding: 20, gap: 14 },
  content: { paddingBottom: 28 },
  main: { gap: 22, paddingTop: 14 },
  last: { paddingTop: 26, paddingBottom: 26, gap: 26 },
  intro: { gap: 6 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 2 },
  tight: { marginBottom: 6 },
  flush: { marginBottom: 0 },
  block: { gap: 8 },
  extra: { flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 14, paddingVertical: 12 },
  gallery: { marginTop: 26, width: "100%", maxWidth: 720, alignSelf: "center" },
  go: { minWidth: 140 },
});
