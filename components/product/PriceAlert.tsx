import { formatPrice, ToggleRow } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { apiJson } from "@/services/apiClient";
import { problemText } from "@/utils/problemText";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

type Alert = { active: boolean; price_at_subscription: number | null };

/** Tells the shopper when this gets cheaper. */
export function PriceAlert({ productId, price }: { productId: string; price: number }) {
  const { requireAuth } = useRequireAuth();
  const { user, accessToken } = useAuth();
  const { showErrorToast, showInfoToast } = useToast();
  const [alert, setAlert] = useState<Alert | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const signedIn = Boolean(user && accessToken);
  const path = `/me/price-alerts/${encodeURIComponent(productId)}`;
  const on = signedIn && Boolean(alert?.active);

  useEffect(() => {
    if (!signedIn) return;
    const asked = new AbortController();
    apiJson<Alert>(path, { accessToken: accessToken ?? undefined, signal: asked.signal })
      .then(setAlert)
      .catch(() => undefined);
    return () => asked.abort();
  }, [accessToken, path, signedIn]);

  const change = async (next: boolean) => {
    if (!requireAuth({ title: "Log in to set price alerts", message: "We’ll send you a notification when it gets cheaper." })) return;
    const before = alert;
    setAlert({ active: next, price_at_subscription: next ? price : null });
    setIsSaving(true);
    try {
      const saved = await apiJson<Alert | null>(path, { method: next ? "PUT" : "DELETE", accessToken: accessToken ?? undefined });
      if (next && saved) setAlert(saved);
      showInfoToast(next ? `We'll tell you if it drops below ${formatPrice(saved?.price_at_subscription ?? price)}` : "Price alert turned off");
    } catch (error) {
      setAlert(before);
      showErrorToast(problemText(error, "We couldn't change that alert. Check your connection and try again."));
    } finally {
      setIsSaving(false);
    }
  };

  // The row brings its own side padding; this lines its words up with the rest of the page.
  return (
    <View style={styles.row}>
      <ToggleRow
        title="Tell me if the price drops"
        description={
          !accessToken
            ? "Log in to get a notification when it gets cheaper."
            : on
              ? // It may have dropped since. Only a price below today's is news now.
                `We'll tell you if it drops below ${formatPrice(Math.min(alert?.price_at_subscription ?? price, price))}`
              : undefined
        }
        value={on}
        disabled={isSaving}
        onChange={(next) => void change(next)}
      />
    </View>
  );
}

const styles = StyleSheet.create({ row: { marginHorizontal: -16 } });
