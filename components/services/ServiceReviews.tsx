import { Stars } from "@/components/reviews/Stars";
import { SafetyMenu } from "@/components/safety";
import { Button, SectionHeader, Skeleton, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { fetchServiceReviews } from "@/services/serviceMarketplaceService";
import type { ServiceReview } from "@/types/service";
import { onDay } from "@/utils/orderDates";
import React, { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

/** What customers wrote, a few at a time. Read as the person signed in, so reviewers they blocked are left out. */
export function ServiceReviews({ serviceId, rating, count }: { serviceId: string; rating: number | null; count: number }) {
  const { colors } = useTheme();
  const { accessToken } = useAuth();
  const [reviews, setReviews] = useState<ServiceReview[] | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    async (offset: number) => {
      setBusy(true);
      setFailed(false);
      try {
        const page = await fetchServiceReviews(serviceId, { offset }, accessToken);
        setReviews((now) => (offset && now ? [...now, ...page.items.filter((item) => !now.some((kept) => kept.id === item.id))] : page.items));
        setHasMore(page.hasMore);
      } catch {
        setFailed(true);
      } finally {
        setBusy(false);
      }
    },
    [accessToken, serviceId],
  );
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the first page belongs to the section appearing
    if (count > 0) void load(0);
  }, [count, load]);

  if (!count) return null;
  return (
    <View>
      <SectionHeader title="What customers say" style={styles.head} />
      {rating !== null ? (
        <View style={styles.average}>
          <Txt variant="title" accessibilityRole="text" tabular>
            {rating.toFixed(1)}
          </Txt>
          <View>
            <Stars value={rating} />
            <Txt variant="small" color="muted">
              {`${count} ${count === 1 ? "review" : "reviews"}`}
            </Txt>
          </View>
        </View>
      ) : null}
      {(reviews ?? []).map((review) => (
        <View key={review.id} style={[styles.review, { backgroundColor: colors.surfaceMuted }]}>
          <View style={styles.top}>
            <View style={styles.who}>
              <Txt variant="label" weight="semibold">
                {review.reviewerName}
              </Txt>
              <View style={styles.rated}>
                <Stars value={review.rating} />
                <Txt variant="small" color="muted">
                  {onDay(review.createdAt)}
                </Txt>
              </View>
            </View>
            <SafetyMenu target="service_review" targetId={review.id} name={review.reviewerName} knownAs="reviewer" onBlockChange={() => void load(0)} />
          </View>
          {review.comment ? (
            <Txt variant="label" weight="regular" selectable>
              {review.comment}
            </Txt>
          ) : null}
          {review.providerResponse ? (
            <View style={[styles.reply, { backgroundColor: colors.background }]}>
              <Txt variant="small" weight="semibold">
                Reply from the provider
              </Txt>
              <Txt variant="small" color="muted">
                {review.providerResponse}
              </Txt>
            </View>
          ) : null}
        </View>
      ))}
      {!reviews && !failed ? <Skeleton height={90} /> : null}
      {failed ? (
        <View style={styles.more}>
          <Txt variant="label" weight="regular" color="muted">
            {reviews ? "More reviews couldn’t be loaded." : "Reviews couldn’t be loaded just now. The rating above is still their average."}
          </Txt>
          <Button size="sm" variant="outline" label="Try again" loading={busy} onPress={() => void load(reviews?.length ?? 0)} />
        </View>
      ) : hasMore ? (
        <Button variant="outline" label="Show more reviews" loading={busy} onPress={() => void load(reviews?.length ?? 0)} style={styles.next} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { marginBottom: 8 },
  average: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 },
  review: { borderRadius: radius.lg, borderCurve: "continuous", padding: 16, marginBottom: 10, gap: 8 },
  top: { flexDirection: "row", alignItems: "center", gap: 8 },
  who: { flex: 1, gap: 3 },
  rated: { flexDirection: "row", alignItems: "center", gap: 8 },
  reply: { borderRadius: radius.md, borderCurve: "continuous", padding: 12, gap: 2 },
  more: { gap: 10, alignItems: "flex-start" },
  next: { alignSelf: "flex-start" },
});
