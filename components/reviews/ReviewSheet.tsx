import { StarPicker } from "@/components/reviews/Stars";
import { Button, haptic, Media, Notice, Sheet, TextField, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { REVIEW_COMMENT } from "@/hooks/useReviews";
import { problemText } from "@/utils/problemText";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

export type ReviewSubject = {
  title: string;
  imageUrl: string | null;
  orderNumber: string;
  /** What was said before, when it is being changed. */
  before?: { rating: number; comment: string };
};

/** Stars and a few words. Mount it with a key, so each product starts afresh. */
export function ReviewSheet({
  subject,
  stars = 0,
  open,
  onClose,
  onSubmit,
}: {
  subject: ReviewSubject;
  /** Already tapped on the way here. */
  stars?: number;
  open: boolean;
  onClose: () => void;
  onSubmit: (rating: number, comment: string) => Promise<void>;
}) {
  const [rating, setRating] = useState(subject.before?.rating ?? stars);
  const [comment, setComment] = useState(subject.before?.comment ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [asked, setAsked] = useState(false);
  const words = comment.trim().length;
  const short = words < REVIEW_COMMENT.min;

  const save = async () => {
    setAsked(true);
    if (!rating || short) return haptic.error();
    setProblem(null);
    setIsSaving(true);
    try {
      await onSubmit(rating, comment.trim());
      haptic.success();
    } catch (error) {
      haptic.error();
      setProblem(problemText(error, "We couldn't save your review. Check your connection and try again."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={subject.before ? "Change your review" : "Rate and review"}
      footer={
        <Button
          full
          size="lg"
          variant="accent"
          label={subject.before ? "Save changes" : "Post review"}
          loading={isSaving}
          onPress={() => void save()}
        />
      }
    >
      <View style={styles.product}>
        <Media source={subject.imageUrl} name={subject.title} width={52} style={styles.photo} />
        <View style={styles.words}>
          <Txt variant="label" numberOfLines={2}>
            {subject.title}
          </Txt>
          <Txt variant="small" color="muted">
            Order {subject.orderNumber}
          </Txt>
        </View>
      </View>
      <StarPicker value={rating} onChange={setRating} missing={asked} />
      <TextField
        label="Your review"
        value={comment}
        onChangeText={setComment}
        placeholder="What did you think of this item?"
        helperText={short ? `At least ${REVIEW_COMMENT.min} characters` : undefined}
        errorMessage={asked && short ? `Write a little more, at least ${REVIEW_COMMENT.min} characters.` : undefined}
        maxLength={REVIEW_COMMENT.max}
        multiline
        numberOfLines={4}
        containerStyle={styles.field}
      />
      {problem ? <Notice tone="danger" message={problem} /> : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  product: { flexDirection: "row", alignItems: "center", gap: 12 },
  photo: { width: 52, height: 52, borderRadius: radius.md },
  words: { flex: 1, gap: 2 },
  field: { marginBottom: 0 },
});
