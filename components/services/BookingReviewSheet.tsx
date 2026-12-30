import { StarPicker } from "@/components/reviews/Stars";
import { Button, haptic, Notice, Sheet, TextField, Txt } from "@/components/ui";
import { problemText } from "@/utils/problemText";
import React, { useState } from "react";

/** One review for a finished job. The stars are needed and the words are not. */
export function BookingReviewSheet({
  open,
  onClose,
  serviceName,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  serviceName: string | null;
  onSubmit: (rating: number, comment: string) => Promise<void>;
}) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [asked, setAsked] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const publish = async () => {
    setAsked(true);
    if (!rating) return haptic.error();
    setProblem(null);
    setSaving(true);
    try {
      await onSubmit(rating, comment);
      haptic.success();
    } catch (error) {
      haptic.error();
      setProblem(problemText(error, "We couldn’t save that review. Check your connection and try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="How did it go?"
      footer={<Button full size="lg" variant="accent" label="Post review" loading={saving} onPress={() => void publish()} />}
    >
      <Txt color="muted">
        {`Your review${serviceName ? ` of ${serviceName}` : ""} helps the next person decide. You can leave one for each booking.`}
      </Txt>
      <StarPicker value={rating} onChange={setRating} missing={asked} />
      <TextField
        label="Anything to add?"
        hint="Optional"
        value={comment}
        onChangeText={setComment}
        multiline
        numberOfLines={4}
        maxLength={2000}
        placeholder="What was good, what could have been better?"
        containerStyle={{ marginBottom: 0 }}
      />
      {problem ? <Notice tone="danger" message={problem} /> : null}
    </Sheet>
  );
}
