import { Badge, Button, EmptyState, Icon, ErrorState, Media, Notice, Press, Rating, RowSkeleton, Segmented, Sheet, ShowMoreButton, TextField, Txt } from "@/components/ui";
import { SellerScreen, useSellerBottom } from "@/components/vendor/SellerScreen";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useSellerPages } from "@/hooks/useSellerPages";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useVendorSession } from "@/hooks/useVendorSession";
import { getSellerTotals } from "@/services/sellerInsightsService";
import { fetchVendorReviews, replyToVendorReview } from "@/services/vendorService";
import { useResponsive } from "@/styles/responsive";
import type { VendorReview } from "@/types/vendor";
import { longDay, plural } from "@/utils/sellerFigures";
import React, { useEffect, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

type Show = "all" | "unanswered";
const REPLY_MAX = 1000;
/** Somewhere to start, so a reply takes a tap and a few words. */
const STARTS = {
  happy: ["Thank you! We’re glad you like it.", "Thank you for shopping with us. See you again soon."],
  unhappy: ["We’re sorry about this. Send us a message and we’ll put it right.", "Thank you for telling us. We’ll do better next time."],
};

export default function VendorReviewsScreen() {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const bottom = useSellerBottom();
  const [show, setShow] = useState<Show>("all");
  const [replying, setReplying] = useState<VendorReview | null>(null);
  const totals = useSellerQuery("totals", getSellerTotals);
  const reviews = useSellerPages<VendorReview>({ key: "reviews", pageSize: 50, load: fetchVendorReviews, idOf: (review) => review.id });
  const { items, hasMore, isLoadingMore, error, loadMore } = reviews;
  const rows = show === "all" ? items : items.filter((review) => !review.vendorReply);

  // The server has no "unanswered" filter, so keep reading until some show or the list ends.
  const searching = show === "unanswered" && rows.length < 5 && hasMore && !error;
  useEffect(() => {
    if (searching && !isLoadingMore) void loadMore();
  }, [isLoadingMore, loadMore, searching]);

  const refresh = () => {
    void reviews.refresh();
    void totals.refresh();
  };

  return (
    <SellerScreen title="Reviews">
      {error && !items.length ? (
        <ErrorState error={error} onRetry={refresh} />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(review) => review.id}
          contentContainerStyle={{ paddingHorizontal: horizontalPadding, paddingBottom: bottom }}
          refreshControl={<RefreshControl refreshing={reviews.isRefreshing} onRefresh={refresh} tintColor={colors.muted} colors={[colors.accent]} />}
          onEndReachedThreshold={0.6}
          onEndReached={() => void loadMore()}
          ListHeaderComponent={
            <View style={styles.head}>
              {totals.data?.avgRating ? (
                <View accessible accessibilityLabel={`${totals.data.avgRating.toFixed(1)} out of 5, from ${plural(totals.data.reviewCount, "review")}`} style={[styles.score, { borderColor: colors.line }]}>
                  <Txt variant="title" accessibilityRole="none" tabular>
                    {totals.data.avgRating.toFixed(1)}
                  </Txt>
                  <View style={styles.fill}>
                    <View style={styles.stars}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Icon key={star} name="star" size={16} filled={star <= Math.round(totals.data?.avgRating ?? 0)} color={colors.accent} />
                      ))}
                    </View>
                    <Txt variant="small" color="muted">{`From ${plural(totals.data.reviewCount, "review")}`}</Txt>
                  </View>
                </View>
              ) : null}
              {items.length ? (
                <Segmented
                  options={[
                    { value: "all", label: "All" },
                    { value: "unanswered", label: "To answer" },
                  ]}
                  value={show}
                  onChange={setShow}
                />
              ) : null}
            </View>
          }
          ListEmptyComponent={
            reviews.isLoading || searching ? (
              <View>
                <RowSkeleton />
                <RowSkeleton />
                <RowSkeleton />
              </View>
            ) : (
              <EmptyState
                icon="star"
                title={items.length ? "All caught up" : "No reviews yet"}
                message={items.length ? "Every review has a reply." : "Reviews shoppers leave on your products will show up here."}
              />
            )
          }
          ListFooterComponent={
            error && items.length ? (
              <View style={styles.foot}>
                <Notice tone="warning" message="We couldn’t load more reviews." />
                <Button label="Try again" variant="outline" onPress={() => void loadMore()} />
              </View>
            ) : isLoadingMore ? (
              <RowSkeleton />
            ) : hasMore && rows.length ? (
              <ShowMoreButton onPress={() => void loadMore()} />
            ) : undefined
          }
          renderItem={({ item }) => <Review review={item} onReply={() => setReplying(item)} />}
        />
      )}
      <ReplySheet
        key={replying?.id ?? "none"}
        review={replying}
        onClose={() => setReplying(null)}
        onSaved={(saved) => {
          reviews.update((now) => now.map((entry) => (entry.id === saved.id ? saved : entry)));
          setReplying(null);
        }}
      />
    </SellerScreen>
  );
}

function Review({ review, onReply }: { review: VendorReview; onReply: () => void }) {
  const { colors } = useTheme();
  const who = review.customerName ?? "A shopper";
  return (
    <View style={[styles.review, { borderColor: colors.line }]}>
      <View style={styles.product}>
        <Media source={review.productImageUrl} name={review.productTitle} style={styles.photo} />
        <View style={styles.fill}>
          <Txt variant="label" numberOfLines={2}>
            {review.productTitle}
          </Txt>
          <View style={styles.facts}>
            <Rating value={review.rating} />
            <Txt variant="small" color="muted">{`${who}, ${longDay(review.createdAt)}`}</Txt>
          </View>
        </View>
      </View>
      {review.isHidden ? (
        <View style={styles.facts}>
          <Badge label="Hidden from shoppers" tone="warning" />
        </View>
      ) : null}
      {review.comment ? <Txt>{review.comment}</Txt> : null}
      {review.vendorReply ? (
        <View style={[styles.reply, { backgroundColor: colors.surfaceMuted }]}>
          <Txt variant="small" color="muted">{`Your reply${review.vendorRepliedAt ? `, ${longDay(review.vendorRepliedAt)}` : ""}`}</Txt>
          <Txt variant="label" weight="regular">
            {review.vendorReply}
          </Txt>
        </View>
      ) : null}
      <Button
        label={review.vendorReply ? "Edit your reply" : "Reply"}
        accessibilityLabel={review.vendorReply ? `Edit your reply to ${who}` : `Reply to ${who}`}
        size="sm"
        variant={review.vendorReply ? "ghost" : "outline"}
        onPress={onReply}
        style={[styles.start, review.vendorReply ? styles.flush : null]}
      />
    </View>
  );
}

function ReplySheet({ review, onClose, onSaved }: { review: VendorReview | null; onClose: () => void; onSaved: (review: VendorReview) => void }) {
  const { colors } = useTheme();
  const { session } = useVendorSession();
  const { showSuccessToast, showErrorToast } = useToast();
  const [text, setText] = useState(review?.vendorReply ?? "");
  const [saving, setSaving] = useState(false);
  const send = async () => {
    if (!review) return;
    setSaving(true);
    try {
      const saved = await replyToVendorReview(session.accessToken, review.id, text.trim());
      showSuccessToast("Reply posted");
      onSaved(saved);
    } catch (error) {
      showErrorToast(error instanceof Error ? error.message : "We couldn’t post that reply. Try again.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <Sheet
      open={review !== null}
      onClose={onClose}
      title={review?.vendorReply ? "Edit your reply" : `Reply to ${review?.customerName ?? "this shopper"}`}
      description="Everyone who opens the product sees it."
      footer={<Button label="Post reply" variant="accent" size="lg" loading={saving} disabled={!text.trim() || text.trim() === review?.vendorReply} onPress={() => void send()} />}
    >
      {review ? (
        <Txt color="muted">{[`${plural(review.rating, "star")}.`, review.comment].filter(Boolean).join(" ")}</Txt>
      ) : null}
      {review && !text ? (
        <View style={styles.starts}>
          {STARTS[review.rating >= 4 ? "happy" : "unhappy"].map((start) => (
            <Press key={start} onPress={() => setText(start)} sink={0.98} accessibilityLabel={`Start with: ${start}`} style={[styles.opener, { backgroundColor: colors.surfaceMuted }]}>
              <Txt variant="label" weight="medium">
                {start}
              </Txt>
            </Press>
          ))}
        </View>
      ) : null}
      <TextField
        label="Your reply"
        value={text}
        onChangeText={setText}
        multiline
        numberOfLines={5}
        maxLength={REPLY_MAX}
        placeholder="Thank them, or explain what you’ll do differently."
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  head: { gap: 14, paddingTop: 8, paddingBottom: 4 },
  score: { flexDirection: "row", alignItems: "center", gap: 14, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 14 },
  stars: { flexDirection: "row", gap: 2 },
  starts: { gap: 8 },
  opener: { minHeight: 44, justifyContent: "center", borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10 },
  review: { gap: 10, paddingVertical: 16, borderBottomWidth: 1 },
  product: { flexDirection: "row", alignItems: "center", gap: 12 },
  photo: { width: 48, height: 48, borderRadius: radius.md },
  facts: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 10, rowGap: 4 },
  reply: { borderRadius: radius.md, padding: 12, gap: 2 },
  start: { alignSelf: "flex-start" },
  flush: { marginLeft: -12 },
  foot: { gap: 10, paddingVertical: 16 },
});
