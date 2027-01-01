import { SignInState } from "@/components/orders/SignInState";
import { ReviewSheet } from "@/components/reviews/ReviewSheet";
import { Stars } from "@/components/reviews/Stars";
import { Card, EmptyState, ErrorState, haptic, Icon, IconButton, Media, Press, RowSkeleton, ScreenHeader, Segmented, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useOrders } from "@/hooks/useOrders";
import { useReviews, type MyReview } from "@/hooks/useReviews";
import { useResponsive } from "@/styles/responsive";
import { onDay } from "@/utils/orderDates";
import { openProductDetail } from "@/utils/productNavigation";
import { reviewableItems, reviewKey, type ReviewableItem } from "@/utils/reviewNavigation";
import { useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Shown = "waiting" | "done";
type Row = ReviewableItem & { review?: MyReview };

/** What this shopper has received, to review or already reviewed. */
export default function ReviewsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();
  const { user, isHydrating } = useAuth();
  const { showSuccessToast } = useToast();
  const linked = useLocalSearchParams<{ orderId?: string; productId?: string; openComposer?: string }>();
  const { orders, isLoadingOrders, ordersError, refreshOrders } = useOrders();
  const { reviews, isLoadingReviews, reviewsError, refreshReviews, submitReview } = useReviews();
  const [picked, setPicked] = useState<Shown | null>(null);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [linkClosed, setLinkClosed] = useState(false);

  const rows = useMemo<Row[]>(() => {
    const mine = new Map(reviews.map((review) => [reviewKey(review.orderId, review.productId), review]));
    return reviewableItems(orders).map((item) => ({ ...item, review: mine.get(item.key) }));
  }, [orders, reviews]);
  const waiting = rows.filter((row) => !row.review);
  const done = rows.filter((row) => row.review);
  const shown = picked ?? (waiting.length > 0 || done.length === 0 ? "waiting" : "done");

  const isLoading = isHydrating || ((isLoadingOrders || isLoadingReviews) && rows.length === 0);
  const failed = ordersError || reviewsError;
  // Arriving from an order or a product opens that item, once both lists are in.
  const fromLink =
    !linkClosed && !isLoadingOrders && !isLoadingReviews && linked.productId
      ? rows.find((row) => row.productId === linked.productId && (!linked.orderId || row.orderId === linked.orderId))
      : undefined;
  // The star tapped in the list is the one the sheet opens with.
  const [tapped, setTapped] = useState(0);
  const subject = rows.find((row) => row.key === openKey) ?? fromLink;
  const notYet = linked.productId && !fromLink && !linkClosed && !isLoading && !failed;

  const refresh = () => Promise.all([refreshOrders(), refreshReviews()]);
  const close = () => {
    setTapped(0);
    setOpenKey(null);
    setLinkClosed(true);
  };

  if (!isHydrating && !user) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <ScreenHeader title="Your reviews" />
        <SignInState icon="star" title="Log in to see your reviews" message="You can review anything you've bought and received." />
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Your reviews" />
      <FlatList
        data={shown === "waiting" ? waiting : done}
        keyExtractor={(row) => row.key}
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 90 }]}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void refresh()} tintColor={colors.muted} />}
        ListHeaderComponent={
          <View style={styles.top}>
            {rows.length > 0 ? (
              <Segmented
                value={shown}
                onChange={setPicked}
                options={[
                  { value: "waiting", label: "To review", count: waiting.length },
                  { value: "done", label: "Reviewed", count: done.length },
                ]}
              />
            ) : null}
            {notYet ? (
              <Txt variant="label" weight="regular" color="muted">
                You can review that product once your order of it has been delivered.
              </Txt>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          isLoading ? (
            <View accessibilityLabel="Loading your reviews" style={styles.loading}>
              <RowSkeleton />
              <RowSkeleton />
              <RowSkeleton />
            </View>
          ) : failed ? (
            <ErrorState title="We couldn't load your reviews" error={failed} onRetry={() => void refresh()} retrying={isLoadingOrders || isLoadingReviews} />
          ) : rows.length === 0 ? (
            <EmptyState icon="star" title="Nothing to review yet" message="Once an order is delivered, you'll be able to rate and review each item here." />
          ) : shown === "waiting" ? (
            <EmptyState compact icon="circle-check" title="All reviewed" message="Thank you. Your reviews help other shoppers choose." />
          ) : (
            <EmptyState compact icon="star" title="No reviews written yet" message="Anything you review shows here, and you can change it later." />
          )
        }
        renderItem={({ item }) => (
          <Card outline style={styles.row}>
            <View style={styles.item}>
              <Press
                accessibilityLabel={item.title}
                accessibilityHint="Opens the product"
                onPress={() => openProductDetail({ id: item.productId, title: item.title, imageUrl: item.imageUrl ?? undefined })}
              >
                <Media source={item.imageUrl} name={item.title} width={64} style={styles.photo} />
              </Press>
              <View style={styles.words}>
                <Txt variant="label" numberOfLines={2}>
                  {item.title}
                </Txt>
                <Txt variant="small" color="muted">
                  Delivered {onDay(item.deliveredAt)}
                </Txt>
                {item.review ? <Stars value={item.review.rating} size={15} /> : null}
              </View>
              {item.review ? <IconButton icon="pencil" label={`Change your review of ${item.title}`} onPress={() => setOpenKey(item.key)} /> : null}
            </View>
            {item.review ? (
              item.review.comment ? <Txt variant="label" weight="regular">{item.review.comment}</Txt> : null
            ) : (
              <View style={[styles.rate, { borderTopColor: colors.line }]}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Press
                    key={star}
                    onPress={() => {
                      haptic.tap();
                      setTapped(star);
                      setOpenKey(item.key);
                    }}
                    accessibilityLabel={`Rate ${item.title} ${star} ${star === 1 ? "star" : "stars"}`}
                    style={styles.star}
                  >
                    <Icon name="star-outline" size={26} color={colors.muted} />
                  </Press>
                ))}
              </View>
            )}
          </Card>
        )}
      />
      {subject ? (
        <ReviewSheet
          key={subject.key}
          open
          onClose={close}
          stars={tapped}
          subject={{ ...subject, before: subject.review }}
          onSubmit={async (rating, comment) => {
            await submitReview({ orderId: subject.orderId, productId: subject.productId, rating, comment });
            showSuccessToast(subject.review ? "Review updated" : "Review posted");
            close();
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, width: "100%", maxWidth: 720, alignSelf: "center" },
  top: { gap: 14, paddingTop: 4, paddingBottom: 14 },
  loading: { gap: 14, paddingTop: 12 },
  row: { gap: 12, marginBottom: 14 },
  item: { flexDirection: "row", alignItems: "center", gap: 12 },
  photo: { width: 64, height: 64, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0, gap: 4 },
  rate: { flexDirection: "row", marginBottom: -8, borderTopWidth: 1 },
  star: { flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center" },
});
